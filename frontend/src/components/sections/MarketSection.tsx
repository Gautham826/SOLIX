"use client";
import { useEffect, useState } from "react";
import { CandlestickChart, TrendingUp, TrendingDown, Scale, Info, Network } from "lucide-react";
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from "recharts";
import { fetchMarket, fetchOptimization } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, ErrorNote, Empty, chartColors } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const axis = { fontSize: 11, fill: chartColors.axis };
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export default function MarketSection({ embedded = false }: { embedded?: boolean }) {
  const market = useApi(fetchMarket);
  const opt = useApi(fetchOptimization);
  const [day, setDay] = useState<"today" | "tomorrow" | null>(null);
  const m = market.data;
  const planTotal = (opt.data?.schedule ?? []).reduce((a, r) => a + r.export, 0);

  // Open on the day that holds most of the planned sales.
  useEffect(() => {
    if (day || !m || !opt.data) return;
    const today = opt.data.schedule.filter((r) => r.time.slice(0, 10) === m.date).reduce((a, r) => a + r.export, 0);
    setDay(today >= planTotal - today ? "today" : "tomorrow");
  }, [m, opt.data, day, planTotal]);
  const shown = day ?? "today";
  const blocks = m ? m[shown] : [];

  const sells = new Map<string, number>();
  for (const r of opt.data?.schedule ?? []) {
    const isTomorrow = r.time.slice(0, 10) !== m?.date;
    if ((shown === "tomorrow") === isTomorrow) sells.set(r.hour, (sells.get(r.hour) ?? 0) + r.export);
  }
  const chart = blocks.map((b) => ({ hour: hh(b.hour), dam: b.dam, rtm: b.rtm, sell: +(sells.get(hh(b.hour)) ?? 0).toFixed(2) }));
    const best = blocks.length ? blocks.reduce((x, b) => (b.dam > x.dam ? b : x), blocks[0]) : null;
  const low = blocks.length ? blocks.reduce((x, b) => (b.dam < x.dam ? b : x), blocks[0]) : null;

  return (
    <>
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
            <CandlestickChart className="h-3.5 w-3.5" /> Market Integration
          </div>
          {!embedded && (<>
          <h1 className="font-display text-4xl font-bold tracking-tight text-primary md:text-5xl">IEX Market</h1>
          <p className="mt-2 max-w-2xl text-lg text-on-surface-variant">Day-Ahead (DAM) and Real-Time (RTM) prices by hour, and when SOLIX plans to sell your surplus.</p>
          </>)}
        </div>
        <div className="flex rounded-lg bg-surface-container-low p-1">
          {(["today", "tomorrow"] as const).map((d) => (
            <button key={d} onClick={() => setDay(d)}
              className={cn("rounded-md px-4 py-1.5 text-sm font-semibold capitalize", shown === d ? "bg-surface-variant text-primary" : "text-on-surface-variant hover:text-on-surface")}>
              {d}
            </button>
          ))}
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Sample prices, shaped like typical IEX patterns (cheap at midday, expensive in the evening). Live IEX prices need an IEX member or aggregator API, which can be connected later.</span>
      </div>

      {market.error && <ErrorNote message={market.error} />}

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={TrendingUp} tone="tertiary" label="Highest DAM price" value={best ? `₹${best.dam}` : "—"} unit="/kWh" footer={best ? `at ${hh(best.hour)}` : undefined} loading={market.loading} />
        <StatCard icon={TrendingDown} tone="primary" label="Lowest DAM price" value={low ? `₹${low.dam}` : "—"} unit="/kWh" footer={low ? `at ${hh(low.hour)}` : undefined} loading={market.loading} />
        <StatCard icon={Scale} tone="secondary" label="Net-metering credit" value={m ? `₹${m.net_metering_rate}` : "—"} unit="/kWh" footer="After 8% banking loss" loading={market.loading} />
        <StatCard icon={Network} tone="amber" label="Planned sales (24h)" value={fmt(planTotal)} unit="kWh" footer={opt.data ? `${inr(opt.data.totals.export_revenue)} revenue in the next-24h plan` : undefined} loading={opt.loading} />
      </section>

      <GlassCard className="p-6 md:p-8">
        <h2 className="font-display text-2xl font-semibold">Price curve and your sales</h2>
        <p className="mb-4 text-sm text-on-surface-variant">Lines: ₹/kWh (left axis) · bars: kWh SOLIX plans to sell (right axis) · dashed: net-metering credit</p>
        <div className="h-[380px]">
          {chart.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart}>
                <CartesianGrid stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="hour" tick={axis} axisLine={false} tickLine={false} interval={1} />
                <YAxis yAxisId="p" tick={axis} axisLine={false} tickLine={false} width={40} unit="₹" />
                <YAxis yAxisId="k" orientation="right" tick={axis} axisLine={false} tickLine={false} width={36} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="k" dataKey="sell" name="Planned sale (kWh)" fill={chartColors.surplus} radius={[4, 4, 0, 0]} opacity={0.7} />
                <Line yAxisId="p" type="monotone" dataKey="dam" name="DAM ₹/kWh" stroke={chartColors.solar} strokeWidth={3} dot={false} />
                <Line yAxisId="p" type="monotone" dataKey="rtm" name="RTM ₹/kWh" stroke={chartColors.load} strokeWidth={2} strokeDasharray="5 4" dot={false} />
                {m && <ReferenceLine yAxisId="p" y={m.net_metering_rate} stroke="#ffb4ab" strokeDasharray="4 4" />}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <Empty>{market.loading ? "Loading prices…" : "No prices."}</Empty>
          )}
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <h2 className="mb-4 font-display text-2xl font-semibold">Hourly price blocks</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {blocks.map((b) => {
            const hot = best && b.dam >= best.dam - 1.5;
            const cheap = low && b.dam <= low.dam + 0.8;
            return (
              <div key={b.hour} className={cn("rounded-lg border p-2 text-center",
                hot ? "border-tertiary/40 bg-tertiary/10" : cheap ? "border-primary/30 bg-primary/10" : "border-white/5 bg-surface-container-low")}>
                <div className="text-[11px] text-on-surface-variant">{hh(b.hour)}</div>
                <div className="font-display text-base font-medium">₹{b.dam}</div>
                <div className="text-[10px] text-on-surface-variant">RTM ₹{b.rtm}</div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-on-surface-variant">Green: best hours to sell · blue: cheapest hours (better to store or use solar).</p>
      </GlassCard>
    </>
  );
}
