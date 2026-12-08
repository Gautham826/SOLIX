"use client";
import {
  BatteryCharging, IndianRupee, Gauge, Sun, Lightbulb, LineChart, Timer, BrainCircuit, Network, ArrowUp, RefreshCw, Scale,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { fetchSurplus, fetchDaily, fetchForecasts, fetchOptimization, fetchRecommendations } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, LiveDot, ErrorNote, Empty, chartColors } from "@/components/sx/ui";

export default function SurplusSection({ embedded = false }: { embedded?: boolean }) {
  const surplus = useApi(fetchSurplus);
  const daily = useApi(() => fetchDaily(6));
  const weekly = useApi(() => fetchForecasts(2));
  const opt = useApi(fetchOptimization);
  const recs = useApi(fetchRecommendations);

  const s = surplus.data;
  const solar = s?.solar_generated ?? 0;
  const consumed = s?.consumed ?? 0;
  const exportPct = solar ? ((s?.exported ?? 0) / solar) * 100 : 0;

  const tomorrow = weekly.data?.[1];
  const trend = [
    ...(daily.data ?? []).map((d) => ({
      label: new Date(d.date).toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase(),
      surplus: d.export, projected: false,
    })),
    ...(tomorrow ? [{ label: "AI PROJ", surplus: +Math.max(0, tomorrow.predicted_solar - tomorrow.predicted_load).toFixed(1), projected: true }] : []),
  ];

  const sched = opt.data?.schedule ?? [];
  const bestSell = sched.length ? sched.reduce((x, r) => (r.export * r.export_price > x.export * x.export_price ? r : x), sched[0]) : null;
  const topRec = recs.data?.[0];
  const total = Math.max(solar, 1e-9);
  const nm = s?.net_metering_value ?? 0;
  const iex = s?.iex_value ?? 0;
  const better = iex > nm ? "IEX" : "Net metering";

  return (
    <>
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          {!embedded && (<>
          <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
            <span className="text-on-surface">Surplus </span><span className="text-primary">Analysis</span>
          </h1>
          <p className="mt-2 text-lg text-on-surface-variant">Track and monetise your excess solar energy{s?.date ? ` · ${s.date}` : ""}.</p>
          </>)}
        </div>
        <div className="flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-2 rounded-lg border border-tertiary/20 bg-tertiary/10 px-4 py-2 text-sm font-semibold text-tertiary"><LiveDot /> Grid Connected</span>
          <span className="inline-flex items-center gap-2 rounded-lg border border-white/5 bg-surface-container-high px-4 py-2 text-sm text-on-surface-variant"><RefreshCw className="h-4 w-4" /> Live from database</span>
        </div>
      </section>

      {surplus.error && <ErrorNote message={surplus.error} />}

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BatteryCharging} tone="tertiary" label="Net Surplus" value={fmt(s?.surplus)} unit="kWh" loading={surplus.loading}
          footer={<span className="inline-flex items-center gap-1 text-tertiary"><ArrowUp className="h-3.5 w-3.5" />Solar minus consumption</span>} />
        <StatCard icon={IndianRupee} tone="secondary" label="Revenue Potential" value={inr(s?.export_revenue_estimate)} loading={surplus.loading}
          footer={`Projected monthly: ${inr((s?.export_revenue_estimate ?? 0) * 30)}`} />
        <StatCard icon={Gauge} tone="primary" label="Exported Share" value={fmt(exportPct, 0)} unit="%" progress={exportPct}
          loading={surplus.loading} footer={`${fmt(s?.exported)} kWh sent to the grid`} />
        <StatCard icon={Sun} tone="amber" label="Best Sell Hour" value={bestSell?.hour ?? "—"} loading={opt.loading}
          footer={bestSell ? `₹${bestSell.export_price}/kWh via ${bestSell.channel}` : "From the optimiser"} />
      </section>

      {s?.date && (
        <div className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl border border-tertiary/20 bg-tertiary/5 p-4 md:flex-row md:items-center">
          <div className="energy-flow-bg pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className="font-semibold tracking-tight text-tertiary">AI REAL-TIME FORMULA:</span>
            <span className="font-mono text-sm"><span className="text-on-surface">Surplus</span> = <span className="text-primary">Solar Generated</span> − Consumption</span>
            <span className="font-mono text-sm">
              <span className="font-semibold text-secondary">{fmt(solar)} kWh</span> − {fmt(consumed)} kWh = <span className="font-semibold text-tertiary">{fmt(s.surplus)} kWh</span>
            </span>
          </div>
          <span className="relative w-fit rounded-md bg-tertiary px-3 py-1 text-[11px] font-semibold tracking-widest text-on-tertiary">LIVE FROM DB</span>
        </div>
      )}

      {/* Net metering vs IEX (PPT: Policy Automation) */}
      <GlassCard className="p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary"><Scale className="h-5 w-5" /></div>
            <div>
              <h2 className="font-display text-2xl font-semibold">Net Metering vs IEX</h2>
              <p className="text-sm text-on-surface-variant">What the {fmt(s?.exported)} kWh you exported is worth under each option</p>
            </div>
          </div>
          {s?.date && <span className="rounded-full bg-tertiary/10 px-3 py-1 text-sm font-semibold text-tertiary">Better today: {better}</span>}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/5 bg-surface-container-low p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">TNEB net metering</p>
            <p className="mt-2 font-display text-3xl font-medium">{inr(nm)}</p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Credit at ₹{fmt(s?.export_rate, 2)}/kWh after the 8% banking loss ({fmt(s?.banking_loss_kwh, 2)} kWh lost). Settled on the monthly bill.
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-surface-container-low p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">IEX Day-Ahead Market</p>
            <p className="mt-2 font-display text-3xl font-medium">{inr(iex)}</p>
            <p className="mt-2 text-sm text-on-surface-variant">Each hour's export valued at that hour's DAM price (sample prices). Paid as market revenue.</p>
          </div>
          <div className="rounded-2xl border border-tertiary/20 bg-tertiary/5 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-tertiary">SOLIX plan · next 24h</p>
            <p className="mt-2 font-display text-3xl font-medium text-tertiary">{opt.data ? `+${inr(opt.data.totals.savings)}` : "—"}</p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Gain vs. no plan. SOLIX exports less ({opt.data ? fmt(opt.data.plan.sell_kwh) : "—"} kWh) because midday solar stored for your evening use is worth more than exporting it.
            </p>
          </div>
        </div>
      </GlassCard>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="rounded-3xl p-6 md:p-8 lg:col-span-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">7-Day Export Trend</h2>
              <p className="text-sm text-on-surface-variant">kWh exported per day, plus tomorrow&apos;s AI projection</p>
            </div>
          </div>
          <div className="h-72">
            {trend.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend} barCategoryGap="25%">
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartColors.axis }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: chartColors.axis }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="surplus" name="Exported (kWh)" radius={[8, 8, 0, 0]}>
                    {trend.map((t, i) => (
                      <Cell key={i} fill={t.projected ? "rgba(74,225,118,0.08)" : i === trend.length - (tomorrow ? 2 : 1) ? "#4ae176" : "rgba(74,225,118,0.45)"}
                        stroke={t.projected ? "#4ae176" : undefined} strokeDasharray={t.projected ? "4 4" : undefined} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{daily.loading ? "Loading…" : "Upload meter data to see your export trend."}</Empty>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col rounded-3xl p-6 md:p-8 lg:col-span-4">
          <h2 className="font-display text-2xl font-semibold">Energy Distribution</h2>
          <p className="mb-8 text-sm text-on-surface-variant">Where today&apos;s solar went</p>
          <div className="flex-1 space-y-5">
            <Dist label="Used at home" kwh={s?.self_consumption ?? 0} pct={((s?.self_consumption ?? 0) / total) * 100} bar="bg-primary" text="text-on-surface" />
            <Dist label="Exported (market-ready)" kwh={s?.exported ?? 0} pct={((s?.exported ?? 0) / total) * 100} bar="bg-tertiary" text="text-tertiary" />
            <Dist label="Bought from grid" kwh={s?.grid_import ?? 0} pct={Math.min(100, ((s?.grid_import ?? 0) / Math.max(consumed, 1e-9)) * 100)} bar="bg-error" text="text-error" />
          </div>
          <div className="mt-8 rounded-2xl border border-white/5 bg-surface-container-high p-4">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-secondary/10 p-3"><Lightbulb className="h-5 w-5 text-secondary" /></div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary">AI Recommendation</p>
                <p className="text-sm text-on-surface">{topRec ? topRec.recommendation : "Loading…"}</p>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="rounded-3xl p-6 md:p-8 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2 text-primary"><LineChart className="h-5 w-5" /><span className="text-sm font-semibold uppercase tracking-widest">Market Arbitrage</span></div>
          <h2 className="font-display text-3xl font-semibold">Active Strategy</h2>
          <p className="mt-2 max-w-xl text-on-surface-variant">Solar is cheapest at midday and the market pays most in the evening, so SOLIX stores midday surplus and sells into the higher-priced hours.</p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-surface-container-highest p-4">
              <p className="text-xs text-on-surface-variant">TOMORROW&apos;S SAVINGS</p>
              <p className="font-display text-2xl font-medium">{opt.data ? `+${inr(opt.data.totals.savings)}` : "—"}<span className="text-sm font-normal text-on-surface-variant"> vs. no plan</span></p>
            </div>
            <div className="rounded-2xl bg-surface-container-highest p-4">
              <p className="text-xs text-on-surface-variant">FORECAST CONFIDENCE</p>
              <p className="font-display text-2xl font-medium">{weekly.data?.[0] ? `${Math.round(weekly.data[0].confidence * 100)}%` : "—"}</p>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-between gap-2">
            <FlowNode icon={<Sun className="h-6 w-6 text-secondary" />} label="SOLAR ARRAY" />
            <div className="energy-flow-bg h-0.5 flex-1 bg-tertiary/30" />
            <FlowNode icon={<BrainCircuit className="h-6 w-6 text-primary" />} label="AI CONTROLLER" ring />
            <div className="energy-flow-bg h-0.5 flex-1 bg-tertiary/30" />
            <FlowNode icon={<Network className="h-6 w-6 text-tertiary" />} label="UTILITY GRID" />
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col items-center justify-center rounded-3xl p-8 text-center">
          <Timer className="mb-3 h-8 w-8 text-secondary" />
          <p className="text-sm font-semibold uppercase tracking-widest text-on-surface-variant">Best Market Sell Time</p>
          <p className="my-2 font-display text-6xl font-medium text-secondary">{bestSell?.hour ?? "—"}</p>
          <p className="text-sm text-on-surface-variant">{bestSell ? `${bestSell.action} at ₹${bestSell.export_price}/kWh` : "Run the optimiser to find it"}</p>
        </GlassCard>
      </section>
    </>
  );
}

function Dist({ label, kwh, pct, bar, text }: { label: string; kwh: number; pct: number; bar: string; text: string }) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-on-surface-variant">{label}</span>
        <span className={`font-semibold ${text}`}>{fmt(kwh)} kWh ({fmt(pct, 0)}%)</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-variant">
        <div className={`h-full ${bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

function FlowNode({ icon, label, ring }: { icon: React.ReactNode; label: string; ring?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`glass-card flex h-14 w-14 items-center justify-center rounded-full ${ring ? "ai-pulse border-primary/40" : ""}`}>{icon}</div>
      <span className="text-[10px] font-semibold tracking-widest text-on-surface-variant">{label}</span>
    </div>
  );
}
