"use client";
import Link from "next/link";
import {
  Sun, Home, Send, IndianRupee, PiggyBank, BatteryCharging, Network, History, BrainCircuit,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  fetchSurplus, fetchMeterData, fetchRecommendations, fetchHourlyForecast, fetchOptimization, fetchDaily, fetchAccuracy,
} from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, LiveDot, ErrorNote, Empty, chartColors } from "@/components/sx/ui";

const axis = { fontSize: 11, fill: chartColors.axis };

export default function DashboardPage() {
  const surplus = useApi(fetchSurplus);
  const meter = useApi(() => fetchMeterData(48));
  const recs = useApi(fetchRecommendations);
  const hourly = useApi(fetchHourlyForecast);
  const opt = useApi(fetchOptimization);
  const daily = useApi(() => fetchDaily(14));
  const acc = useApi(fetchAccuracy);

  const s = surplus.data;
  const hasData = !!s?.date;
  const selfShare = s && s.solar_generated ? (s.self_consumption / s.solar_generated) * 100 : 0;
  const exportShare = s && s.solar_generated ? (s.exported / s.solar_generated) * 100 : 0;

  const rows = meter.data ?? [];
  const latestDay = rows[0]?.timestamp.slice(0, 10);
  const flow = rows
    .filter((r) => r.timestamp.startsWith(latestDay ?? ""))
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .map((r) => ({ time: r.timestamp.slice(11, 16), solar: r.solar_generation_kwh, load: r.consumption_kwh }));

  const fc = (hourly.data ?? []).map((h) => ({ hour: h.hour, solar: h.predicted_solar, load: h.predicted_load }));
  const plan = opt.data?.plan;
  const revenue = (daily.data ?? []).map((d) => ({ day: d.date.slice(5), savings: d.savings, revenue: d.revenue }));

  return (
    <>
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-primary md:text-5xl">System Performance</h1>
          <p className="mt-1 text-lg text-on-surface-variant">
            {hasData ? `Latest meter day: ${s!.date}` : "Real-time solar harvesting and distribution intelligence."}
          </p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-lg border border-white/5 bg-surface-container-high px-4 py-2">
          <LiveDot />
          <span className="text-sm font-semibold tracking-wider text-tertiary">LIVE GRID CONNECTED</span>
        </div>
      </section>

      {surplus.error && <ErrorNote message={surplus.error} />}
      {!surplus.loading && !surplus.error && !hasData && (
        <ErrorNote message="Not enough meter data yet. Upload a CSV to light up this dashboard." />
      )}

      {/* PPT dashboard cards + Today's Savings */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Sun} tone="secondary" label="Solar Generation" value={fmt(s?.solar_generated)} unit="kWh" badge="Today" loading={surplus.loading} />
        <StatCard icon={Home} tone="primary" label="Self Consumption" value={fmt(s?.self_consumption)} unit="kWh"
          badge={`${fmt(selfShare, 0)}%`} progress={selfShare} loading={surplus.loading} />
        <StatCard icon={Send} tone="tertiary" label="Exported Energy" value={fmt(s?.exported)} unit="kWh"
          badge={`${fmt(exportShare, 0)}%`} progress={exportShare} loading={surplus.loading} />
        <StatCard icon={IndianRupee} tone="amber" label="Estimated Revenue" value={inr(s?.export_revenue_estimate)}
          footer={s ? `Best of net metering ${inr(s.net_metering_value)} / IEX ${inr(s.iex_value)}` : undefined} loading={surplus.loading} />
        <StatCard icon={PiggyBank} tone="tertiary" label="Today's Savings" value={inr(s?.savings)}
          footer="Grid power you didn't have to buy" loading={surplus.loading} />
      </section>

      {/* Forecast + Optimization plan (PPT slide 2) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold">Generation Forecast (Next 24h)</h2>
              <p className="text-sm text-on-surface-variant">
                {acc.data ? `${acc.data.model}${acc.data.accuracy !== null ? ` · ${acc.data.accuracy}% measured accuracy` : ""}` : "AI forecast"}
              </p>
            </div>
            <Link href="/forecast" className="text-sm font-semibold text-primary hover:underline">Details →</Link>
          </div>
          <div className="h-64">
            {fc.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fc}>
                  <defs>
                    <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColors.solar} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={chartColors.solar} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="hour" tick={axis} axisLine={false} tickLine={false} interval={3} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={32} unit="" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="solar" name="Solar (kWh)" stroke={chartColors.solar} strokeWidth={3} fill="url(#gS)" />
                  <Area type="monotone" dataKey="load" name="Demand (kWh)" stroke={chartColors.load} strokeWidth={2} strokeDasharray="6 4" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{hourly.loading ? "Training the forecast…" : hourly.error ?? "No forecast yet."}</Empty>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col p-6">
          <h2 className="font-display text-2xl font-semibold">Optimization Plan</h2>
          <p className="text-sm text-on-surface-variant">Next 24 hours · {opt.data?.solver ?? "OR-Tools"}</p>
          <div className="mt-5 flex-1 space-y-3">
            <PlanRow icon={<Home className="h-5 w-5 text-primary" />} label="Use for self-consumption" kwh={plan?.use_kwh} loading={opt.loading} />
            <PlanRow icon={<BatteryCharging className="h-5 w-5 text-secondary" />} label="Store in battery" kwh={plan?.store_kwh} loading={opt.loading} />
            <PlanRow icon={<Network className="h-5 w-5 text-tertiary" />} label="Sell (IEX / net metering)" kwh={plan?.sell_kwh} loading={opt.loading} />
          </div>
          {opt.data && (
            <div className="mt-4 rounded-xl bg-tertiary/10 px-4 py-3 text-sm text-tertiary">
              Saves {inr(opt.data.totals.savings)} vs. no optimisation
            </div>
          )}
          <Link href="/optimize" className="mt-4 rounded-lg border border-primary/20 py-2 text-center text-sm font-semibold text-primary hover:bg-primary/10">
            View full schedule
          </Link>
        </GlassCard>
      </section>

      {/* Revenue trend + action queue */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Revenue Trend</h2>
          <p className="mb-4 text-sm text-on-surface-variant">Daily savings and export value, last 14 days</p>
          <div className="h-60">
            {revenue.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenue}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={40} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v: number) => `₹${Math.round(v)}`} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="savings" stackId="a" name="Savings (₹)" fill="#4d8eff" />
                  <Bar dataKey="revenue" stackId="a" name="Export value (₹)" fill={chartColors.surplus} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{daily.loading ? "Loading…" : "Upload meter data to see your revenue trend."}</Empty>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col p-6">
          <div className="mb-4 flex items-center gap-3">
            <History className="h-5 w-5 text-secondary" />
            <h2 className="font-display text-2xl font-semibold">Smart Actions</h2>
          </div>
          <div className="flex-1 space-y-4">
            {(recs.data ?? []).slice(0, 4).map((r, i) => (
              <div key={r.id} className="flex items-start gap-3">
                <div className={`h-8 w-1 shrink-0 rounded-full ${["bg-secondary", "bg-primary", "bg-tertiary", "bg-primary-container"][i % 4]}`} />
                <div>
                  <p className="text-sm font-semibold text-on-surface">{r.recommendation}</p>
                  <p className="text-xs text-on-surface-variant">saves {inr(r.saving_amount)}</p>
                </div>
              </div>
            ))}
            {recs.loading && <p className="text-sm text-on-surface-variant">Loading…</p>}
          </div>
          <Link href="/recommendations" className="mt-6 rounded-lg border border-primary/20 py-2 text-center text-sm font-semibold text-primary hover:bg-primary/10">
            All recommendations
          </Link>
        </GlassCard>
      </section>

      {/* Actual flow + pipeline */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Today&apos;s Energy Flow</h2>
          <p className="mb-4 text-sm text-on-surface-variant">{latestDay ? `Metered hourly readings · ${latestDay}` : "Metered hourly readings"}</p>
          <div className="h-60">
            {flow.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={flow}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="time" tick={axis} axisLine={false} tickLine={false} interval={3} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={32} />
                  <Tooltip />
                  <Area type="monotone" dataKey="solar" name="Solar (kWh)" stroke={chartColors.solar} strokeWidth={3} fill="rgba(254,195,0,0.15)" />
                  <Area type="monotone" dataKey="load" name="Usage (kWh)" stroke={chartColors.load} strokeWidth={2} fill="rgba(173,198,255,0.1)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{meter.loading ? "Loading meter data…" : "No meter readings yet."}</Empty>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between p-6">
          <div>
            <h2 className="font-display text-2xl font-semibold">AI Pipeline</h2>
            <p className="text-sm text-on-surface-variant">How SOLIX decides</p>
          </div>
          <ol className="mt-4 space-y-3">
            {[
              ["Meter data", `${acc.data?.trained_on_hours ?? "—"} hourly readings`, "text-primary"],
              ["Weather", "Open-Meteo cloud cover", "text-secondary"],
              ["Forecast", acc.data?.model ?? "Prophet", "text-primary"],
              ["Optimise", opt.data?.solver ?? "OR-Tools LP", "text-secondary"],
              ["Act", "Use · Store · Sell", "text-tertiary"],
            ].map(([a, b, c], i) => (
              <li key={a} className="flex items-center gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-xs font-semibold ${c}`}>{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold">{a}</p>
                  <p className="text-xs text-on-surface-variant">{b}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex items-center gap-2 text-xs text-on-surface-variant"><BrainCircuit className="h-4 w-4 text-primary" /> Re-trains whenever you upload new data.</div>
        </GlassCard>
      </section>
    </>
  );
}

function PlanRow({ icon, label, kwh, loading }: { icon: React.ReactNode; label: string; kwh?: number; loading: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-surface-container-low p-3">
      <div className="rounded-lg bg-surface-container-highest p-2">{icon}</div>
      <span className="flex-1 text-sm">{label}</span>
      <span className="font-display text-lg font-medium">{loading ? "…" : `${fmt(kwh)} kWh`}</span>
    </div>
  );
}
