"use client";
import Link from "next/link";
import { ArrowRight, BrainCircuit, Clock, Leaf, PiggyBank, IndianRupee, Gauge, PlugZap } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  fetchSurplus, fetchRecommendations, fetchHourlyForecast, fetchOptimization, fetchDaily, fetchAccuracy, fetchSettings,
  type ScheduleRow,
} from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, ErrorNote, Empty, chartColors } from "@/components/sx/ui";
import EnergyFlowScene from "@/components/dashboard/EnergyFlowScene";

const axis = { fontSize: 11, fill: chartColors.axis };
const tip = { background: "#0b1a3a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 };

// One colour per optimiser decision, used by the day ribbon.
const ACTIONS: { key: string; label: string; color: string; test: (a: string) => boolean }[] = [
  { key: "sell", label: "Sell", color: "#4ae176", test: (a) => a.startsWith("Sell") },
  { key: "store", label: "Charge battery", color: "#fec300", test: (a) => a.startsWith("Store") },
  { key: "battery", label: "Home on battery", color: "#f5a623", test: (a) => a.startsWith("Run home on battery") },
  { key: "solar", label: "Home on solar", color: "#4d8eff", test: (a) => a === "Run home on solar" },
  { key: "grid", label: "Grid supply", color: "#2d3954", test: () => true },
];
const actionOf = (r: ScheduleRow) => ACTIONS.find((x) => x.test(r.action))!;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const surplus = useApi(fetchSurplus);
  const recs = useApi(fetchRecommendations);
  const hourly = useApi(fetchHourlyForecast);
  const opt = useApi(fetchOptimization);
  const daily = useApi(() => fetchDaily(14));
  const acc = useApi(fetchAccuracy);
  const settings = useApi(fetchSettings);

  const s = surplus.data;
  const hasData = !!s?.date;
  const name = settings.data?.profile.name?.split(" ")[0];
  const o = opt.data;
  const soc = o ? (o.battery.start_soc_kwh / Math.max(o.battery.capacity_kwh, 0.01)) * 100 : 0;
  const selfSuff = s && s.consumed ? Math.min(100, (s.self_consumption / s.consumed) * 100) : 0;
  const co2 = s ? s.solar_generated * 0.82 : 0;

  const fc = (hourly.data ?? []).map((h) => ({ hour: h.hour, solar: h.predicted_solar, load: h.predicted_load }));
  const schedule = o?.schedule ?? [];
  const revenue = (daily.data ?? []).map((d) => ({ day: d.date.slice(8), value: Math.round(d.savings + d.revenue) }));
  const usedActions = ACTIONS.filter((a) => schedule.some((r) => actionOf(r).key === a.key));

  return (
    <>
      {/* Greeting */}
      <section className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-secondary" suppressHydrationWarning>{greeting()}{name ? `, ${name}` : ""}</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white md:text-5xl">
            {hasData ? <>Your roof made <span className="text-sun-gradient">{fmt(s!.solar_generated)} kWh</span></> : "Your rooftop, live"}
          </h1>
          <p className="mt-2 text-on-surface-variant">
            {hasData ? `Latest meter day ${s!.date} · you kept ${inr(s!.savings)} and earned ${inr(s!.export_revenue_estimate)}` : "Upload meter data to bring the scene to life."}
          </p>
        </div>
        {acc.data?.accuracy != null && (
          <div className="flex w-fit items-center gap-2 rounded-full border border-tertiary/30 bg-tertiary/10 px-4 py-2 text-sm font-medium text-tertiary">
            <BrainCircuit className="h-4 w-4" /> {acc.data.model} · {acc.data.accuracy}% accurate
          </div>
        )}
      </section>

      {surplus.error && <ErrorNote message={surplus.error} />}
      {!surplus.loading && !surplus.error && !hasData && <ErrorNote message="Not enough meter data yet. Upload a CSV to light up this dashboard." />}

      {/* Living rooftop scene */}
      <section className="glass-card overflow-hidden rounded-3xl p-2">
        <div className="aspect-[1000/380] w-full">
          <EnergyFlowScene
            solar={s?.solar_generated ?? 0}
            home={s?.self_consumption ?? 0}
            battery={o?.plan.store_kwh ?? 0}
            exported={s?.exported ?? 0}
            imported={s?.grid_import ?? 0}
            socPct={soc}
          />
        </div>
      </section>

      {/* Money + impact strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric icon={PiggyBank} color="text-tertiary" label="Saved today" value={inr(s?.savings)} note="Grid power you didn't buy" loading={surplus.loading} />
        <Metric icon={IndianRupee} color="text-secondary" label="Earned today" value={inr(s?.export_revenue_estimate)}
          note={s ? `Net metering ${inr(s.net_metering_value)} · IEX ${inr(s.iex_value)}` : ""} loading={surplus.loading} />
        <Metric icon={Gauge} color="text-primary" label="Self-sufficiency" value={`${fmt(selfSuff, 0)}%`} note="Of your usage came from your roof" loading={surplus.loading} />
        <Metric icon={Leaf} color="text-tertiary" label="CO₂ avoided" value={`${fmt(co2, 1)} kg`} note="vs. buying from the grid" loading={surplus.loading} />
      </section>

      {/* Next 24h: forecast + day ribbon, and actions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <div className="mb-2 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Next 24 hours</h2>
              <p className="text-sm text-on-surface-variant">What the sun will give, and what SOLIX will do with it</p>
            </div>
            <Link href="/forecast" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">Forecast <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="h-48">
            {fc.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fc} margin={{ left: 0, right: 0, top: 8 }}>
                  <defs>
                    <linearGradient id="dSun" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColors.solar} stopOpacity={0.55} />
                      <stop offset="100%" stopColor={chartColors.solar} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour" hide />
                  <YAxis hide />
                  <Tooltip contentStyle={tip} />
                  <Area type="monotone" dataKey="solar" name="Solar kWh" stroke={chartColors.solar} strokeWidth={3} fill="url(#dSun)" />
                  <Area type="monotone" dataKey="load" name="Demand kWh" stroke={chartColors.load} strokeWidth={2} strokeDasharray="6 4" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{hourly.loading ? "Training the forecast…" : hourly.error ?? "No forecast yet."}</Empty>
            )}
          </div>

          {/* Day ribbon: one block per hour, coloured by the optimiser's decision */}
          {schedule.length > 0 && (
            <>
              <div className="mt-3 flex h-10 overflow-hidden rounded-xl border border-white/10">
                {schedule.map((r) => (
                  <div key={r.time} title={`${r.hour} · ${r.action}`} className="relative flex-1 border-r border-[#06122c]/60 transition-all hover:brightness-125"
                    style={{ background: actionOf(r).color }}>
                    {r.peak && <span className="absolute inset-x-0 top-0 h-1 bg-[#ff6b6b]" />}
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-on-surface-variant">
                {schedule.filter((_, i) => i % 4 === 0).map((r) => <span key={r.time}>{r.hour}</span>)}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                {usedActions.map((a) => (
                  <span key={a.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: a.color }} />{a.label}</span>
                ))}
                <span className="flex items-center gap-1.5"><span className="h-1 w-3 rounded bg-[#ff6b6b]" />Peak tariff</span>
              </div>
            </>
          )}
          {o && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tertiary/10 px-4 py-3">
              <span className="text-sm text-tertiary">This plan saves <b className="font-semibold">{inr(o.totals.savings)}</b> vs. doing nothing · {o.solver}</span>
              <Link href="/optimize" className="text-sm font-medium text-tertiary hover:underline">See the hourly plan →</Link>
            </div>
          )}
        </GlassCard>

        <GlassCard className="flex flex-col p-6">
          <h2 className="font-display text-2xl font-semibold">Do this next</h2>
          <p className="text-sm text-on-surface-variant">Ranked by how much they save</p>
          <div className="mt-4 flex-1 space-y-3">
            {(recs.data ?? []).slice(0, 3).map((r, i) => (
              <div key={r.id ?? i} className="rounded-2xl border border-white/10 bg-surface-container-low p-4">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-semibold uppercase tracking-widest ${i === 0 ? "text-secondary" : "text-on-surface-variant"}`}>
                    {i === 0 ? "Top pick" : `#${i + 1}`}
                  </span>
                  <span className="font-display text-lg font-medium text-tertiary">{inr(r.saving_amount)}</span>
                </div>
                <p className="mt-1 text-sm text-on-surface">{r.recommendation}</p>
                {r.action_time && <p className="mt-2 flex items-center gap-1 text-xs text-on-surface-variant"><Clock className="h-3.5 w-3.5" />{r.action_time}</p>}
              </div>
            ))}
            {recs.loading && <p className="text-sm text-on-surface-variant">Working out your best moves…</p>}
          </div>
          <Link href="/recommendations" className="mt-4 rounded-xl border border-primary/20 py-2.5 text-center text-sm font-medium text-primary hover:bg-primary/10">All actions</Link>
        </GlassCard>
      </section>

      {/* Two-week earnings */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">Last 14 days</h2>
            <p className="text-sm text-on-surface-variant">Savings + export value per day</p>
          </div>
          {revenue.length > 0 && (
            <p className="flex items-center gap-2 text-sm text-on-surface-variant"><PlugZap className="h-4 w-4 text-secondary" />
              Total <span className="font-display text-xl font-medium text-secondary">₹{revenue.reduce((a, b) => a + b.value, 0).toLocaleString("en-IN")}</span>
            </p>
          )}
        </div>
        <div className="mt-4 h-40">
          {revenue.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenue}>
                <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v: number) => `₹${v}`} contentStyle={tip} />
                <Bar dataKey="value" name="₹ / day" fill={chartColors.solar} radius={[8, 8, 2, 2]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty>{daily.loading ? "Loading…" : "Upload meter data to see your earnings."}</Empty>
          )}
        </div>
      </GlassCard>
    </>
  );
}

function Metric({ icon: Icon, color, label, value, note, loading }: {
  icon: React.ElementType; color: string; label: string; value: string; note: string; loading: boolean;
}) {
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
        <Icon className={`h-4 w-4 ${color}`} />{label}
      </div>
      {loading ? <div className="mt-3 h-9 w-24 animate-pulse rounded-lg bg-white/10" /> : <p className={`mt-2 font-display text-3xl font-medium ${color}`}>{value}</p>}
      <p className="mt-1 text-xs text-on-surface-variant">{note}</p>
    </div>
  );
}
