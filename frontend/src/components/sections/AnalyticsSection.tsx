"use client";
import { Sun, Leaf, TreePine, Percent, IndianRupee, Trophy } from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { fetchAnalytics } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, ErrorNote, Empty, chartColors } from "@/components/sx/ui";

const axis = { fontSize: 11, fill: chartColors.axis };

export default function AnalyticsSection({ embedded = false }: { embedded?: boolean }) {
  const a = useApi(fetchAnalytics);
  const d = a.data;
  const t = d?.totals;
  const daily = (d?.daily ?? []).map((r: any) => ({ day: r.date.slice(5), solar: r.solar, load: r.load, share: r.renewable_share, co2: r.co2_kg }));
  const weekly = (d?.weekly ?? []).map((w: any) => ({ week: w.week.split("/")[0].slice(5), value: w.value, co2: w.co2_kg }));

  return (
    <>
      <section>
        {!embedded && (<>
        <h1 className="font-display text-4xl font-bold tracking-tight text-primary md:text-5xl">Analytics</h1>
        <p className="mt-2 text-lg text-on-surface-variant">
          Long-term performance and sustainability{d?.days ? ` across ${d.days} days of your data` : ""}.
        </p>
        </>)}
      </section>

      {a.error && <ErrorNote message={a.error} />}
      {d && !d.days && <ErrorNote message="Not enough meter data yet. Upload a CSV to see analytics." />}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Sun} tone="secondary" label="Solar generated" value={fmt(t?.solar_kwh, 0)} unit="kWh" loading={a.loading} />
        <StatCard icon={Leaf} tone="tertiary" label="CO₂ avoided" value={fmt(t?.co2_kg, 0)} unit="kg" loading={a.loading} footer="0.82 kg per solar kWh" />
        <StatCard icon={TreePine} tone="tertiary" label="Tree equivalent" value={fmt(t?.trees_equivalent, 0)} unit="trees" loading={a.loading} footer="Trees absorbing CO₂ for a year" />
        <StatCard icon={Percent} tone="primary" label="Renewable share" value={fmt(t?.renewable_share, 0)} unit="%" progress={t?.renewable_share} loading={a.loading} footer="Of your usage met by solar" />
        <StatCard icon={IndianRupee} tone="amber" label="Value created" value={inr(t?.value_inr)} loading={a.loading} footer="Savings + export credit" />
      </section>

      <GlassCard className="p-6 md:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">Generation vs consumption</h2>
            <p className="text-sm text-on-surface-variant">Daily totals, full history</p>
          </div>
          {d?.best_day && (
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary/10 px-3 py-1 text-sm font-semibold text-secondary">
              <Trophy className="h-4 w-4" /> Best day {d.best_day.date}: {fmt(d.best_day.solar)} kWh
            </span>
          )}
        </div>
        <div className="h-80">
          {daily.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily}>
                <CartesianGrid stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={axis} axisLine={false} tickLine={false} width={36} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="solar" name="Solar (kWh)" stroke={chartColors.solar} strokeWidth={2} fill="rgba(254,195,0,0.18)" />
                <Area type="monotone" dataKey="load" name="Consumption (kWh)" stroke={chartColors.load} strokeWidth={2} fill="rgba(173,198,255,0.08)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <Empty>{a.loading ? "Loading…" : "No history yet."}</Empty>
          )}
        </div>
      </GlassCard>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard className="p-6">
          <h2 className="font-display text-2xl font-semibold">Weekly value &amp; CO₂</h2>
          <p className="mb-4 text-sm text-on-surface-variant">₹ created per week, and kg CO₂ avoided</p>
          <div className="h-64">
            {weekly.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="week" tick={axis} axisLine={false} tickLine={false} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={40} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="value" name="Value (₹)" fill="#4d8eff" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="co2" name="CO₂ avoided (kg)" fill={chartColors.surplus} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <Empty>—</Empty>}
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <h2 className="font-display text-2xl font-semibold">Average day</h2>
          <p className="mb-4 text-sm text-on-surface-variant">Typical hourly solar and usage at your site</p>
          <div className="h-64">
            {d?.hourly_profile?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={d.hourly_profile}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="hour" tick={axis} axisLine={false} tickLine={false} interval={3} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={32} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="solar" name="Solar (kWh)" stroke={chartColors.solar} strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="load" name="Usage (kWh)" stroke={chartColors.load} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : <Empty>—</Empty>}
          </div>
        </GlassCard>
      </section>

      <GlassCard className="p-6">
        <h2 className="font-display text-2xl font-semibold">Renewable share by day</h2>
        <p className="mb-4 text-sm text-on-surface-variant">% of your consumption covered directly by solar</p>
        <div className="h-56">
          {daily.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily}>
                <CartesianGrid stroke={chartColors.grid} vertical={false} />
                <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={axis} axisLine={false} tickLine={false} width={36} unit="%" domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="share" name="Renewable share (%)" stroke={chartColors.surplus} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : <Empty>—</Empty>}
        </div>
      </GlassCard>
    </>
  );
}
