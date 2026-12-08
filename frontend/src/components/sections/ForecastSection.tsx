"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Sparkles, BadgeCheck, Sun, Zap, BarChart3, BrainCircuit, ArrowUpRight, Download, CloudSun, Thermometer, Cloud,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from "recharts";
import {
  fetchForecasts, fetchHourlyForecast, fetchAccuracy, fetchRecommendations, fetchWeather, type DailyForecast,
} from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, ErrorNote, GhostButton, Empty, chartColors } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const ranges = [
  { key: "24h", label: "24H" },
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
] as const;
type Range = (typeof ranges)[number]["key"];
const axis = { fontSize: 11, fill: chartColors.axis };

export default function ForecastSection({ embedded = false }: { embedded?: boolean }) {
  const monthly = useApi(() => fetchForecasts(30));
  const hourly = useApi(fetchHourlyForecast);
  const accuracy = useApi(fetchAccuracy);
  const recs = useApi(fetchRecommendations);
  const weather = useApi(fetchWeather);
  const [range, setRange] = useState<Range>("24h");

  const m = monthly.data ?? [];
  const w = m.slice(0, 7);
  const totalSolar = w.reduce((a, r) => a + r.predicted_solar, 0);
  const peak = w.length ? w.reduce((x, r) => (r.peak_load_kw > x.peak_load_kw ? r : x), w[0]) : null;
  const avgConf = w.length ? (w.reduce((a, r) => a + r.confidence, 0) / w.length) * 100 : 0;
  const h = hourly.data ?? [];
  const peakSolarHour = h.length ? h.reduce((x, r) => (r.predicted_solar > x.predicted_solar ? r : x), h[0]) : null;
  const peakLoadHour = h.length ? h.reduce((x, r) => (r.predicted_load > x.predicted_load ? r : x), h[0]) : null;
  const a = accuracy.data;
  const loading = monthly.loading || hourly.loading;
  const err = monthly.error || hourly.error;

  const chartData =
    range === "24h"
      ? h.map((r) => ({ x: r.hour, solar: r.predicted_solar, load: r.predicted_load, band: [r.solar_lo, r.solar_hi] }))
      : (range === "7d" ? w : m).map((r) => ({ x: r.forecast_date.slice(5), solar: r.predicted_solar, load: r.predicted_load }));

  return (
    <>
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Neural Predictive Core
          </div>
          {!embedded && (<>
          <h1 className="font-display text-4xl font-bold tracking-tight text-on-surface md:text-5xl">Forecasting Engine</h1>
          <p className="mt-3 max-w-2xl text-lg text-on-surface-variant">
            <span className="font-semibold text-primary">{a?.model ?? "Prophet"}</span> trained on your own hourly meter data,
            adjusted with live cloud-cover forecasts, predicting solar generation and demand for the next 30 days.
          </p>
          </>)}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/plan" className="glow-indigo inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary hover:opacity-90">
              Optimize with forecast <ArrowUpRight className="h-4 w-4" />
            </Link>
            <GhostButton onClick={() => downloadCsv(m)} disabled={!m.length}><Download className="h-4 w-4" /> Export 30-day CSV</GhostButton>
          </div>
        </div>
        <GlassCard className="flex flex-col gap-3 p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold uppercase tracking-widest text-on-surface-variant">Model Health</span>
            <span className={cn("rounded-md px-2 py-1 text-xs font-semibold", a?.prophet_installed ? "bg-tertiary/10 text-tertiary" : "bg-secondary/10 text-secondary")}>
              {a ? (a.prophet_installed ? "PROPHET" : "BASELINE") : "…"}
            </span>
          </div>
          <Row label="Trained on" value={a ? `${a.trained_on_hours.toLocaleString()} hours` : "—"} />
          <Row label="Data range" value={a ? `${a.data_from} → ${a.data_to}` : "—"} />
          <Row label="Solar accuracy" value={a?.accuracy_solar != null ? `${a.accuracy_solar}%` : "needs 7 days"} />
          <Row label="Demand accuracy" value={a?.accuracy_load != null ? `${a.accuracy_load}%` : "needs 7 days"} />
          <Row label="Weather adjusted" value={a ? (a.weather_adjusted ? "Yes (Open-Meteo)" : "Offline") : "—"} />
          <p className="text-[11px] text-on-surface-variant">{a?.method}</p>
        </GlassCard>
      </section>

      {err && <ErrorNote message={err} />}

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BadgeCheck} tone="primary" label="Forecast Accuracy" value={a?.accuracy != null ? `${a.accuracy}%` : "—"}
          footer="Measured on held-back data" loading={accuracy.loading} />
        <StatCard icon={Sun} tone="secondary" label="7-Day Solar Forecast" value={fmt(totalSolar)} unit="kWh"
          badge={peakSolarHour ? `Peak ${peakSolarHour.hour}` : undefined} loading={monthly.loading} />
        <StatCard icon={Zap} tone="amber" label="Peak Load Hour" value={peakLoadHour?.hour ?? "—"}
          footer={peakLoadHour ? `${fmt(peakLoadHour.predicted_load, 2)} kWh expected in the next 24h` : undefined} loading={hourly.loading} />
        <StatCard icon={BarChart3} tone="tertiary" label="Confidence Score" value={avgConf >= 85 ? "High" : avgConf >= 70 ? "Medium" : "Low"}
          badge={`${fmt(avgConf, 0)}%`} progress={avgConf} loading={monthly.loading} />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 md:p-8 lg:col-span-2">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Energy Forecast Spectrum</h2>
              <p className="text-sm text-on-surface-variant">
                {range === "24h" ? "Hourly · shaded band = 80% confidence interval" : range === "7d" ? "Daily totals, next 7 days" : "Daily totals, next 30 days"}
              </p>
            </div>
            <div className="flex rounded-lg bg-surface-container-low p-1">
              {ranges.map((r) => (
                <button key={r.key} onClick={() => setRange(r.key)}
                  className={cn("rounded-md px-4 py-1.5 text-sm font-semibold transition-all",
                    range === r.key ? "bg-surface-variant text-primary" : "text-on-surface-variant hover:text-on-surface")}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[360px]">
            {loading ? (
              <Empty>Training the forecast on your data…</Empty>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="fSolar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartColors.solar} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={chartColors.solar} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="x" tick={axis} axisLine={false} tickLine={false} interval={range === "24h" ? 2 : range === "7d" ? 0 : 3} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={36} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {range === "24h" && (
                    <Area type="monotone" dataKey="band" name="Solar range" stroke="none" fill={chartColors.solar} fillOpacity={0.12} legendType="none" />
                  )}
                  <Area type="monotone" dataKey="solar" name="Solar generation (kWh)" stroke={chartColors.solar} strokeWidth={3} fill="url(#fSolar)" />
                  <Area type="monotone" dataKey="load" name="Demand (kWh)" stroke={chartColors.load} strokeWidth={2} fill="none" />
                  {range === "24h" && peakLoadHour && (
                    <ReferenceLine x={peakLoadHour.hour} stroke="#ffb4ab" strokeDasharray="4 4" label={{ value: "Peak load", fill: "#ffb4ab", fontSize: 11, position: "top" }} />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        <div className="flex flex-col gap-6">
          <GlassCard className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <CloudSun className="h-5 w-5 text-secondary" />
              <h2 className="font-display text-xl font-semibold">Weather Inputs</h2>
            </div>
            {weather.data?.available ? (
              <>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <Mini icon={<Thermometer className="h-4 w-4" />} v={`${Math.round(weather.data.temperature ?? 0)}°C`} l="Temp" />
                  <Mini icon={<Cloud className="h-4 w-4" />} v={`${weather.data.cloud_cover}%`} l="Cloud" />
                  <Mini icon={<Sun className="h-4 w-4" />} v={`×${weather.data.solar_factor_now}`} l="Solar factor" />
                </div>
                <p className="mt-3 text-xs text-on-surface-variant">{weather.data.description} in {weather.data.city}. Cloudier hours lower the solar forecast; clearer hours raise it.</p>
              </>
            ) : (
              <p className="text-sm text-on-surface-variant">
                {weather.loading ? "Loading weather…" : "Live weather is unavailable right now, so the forecast uses your site's typical conditions."}
              </p>
            )}
          </GlassCard>
          <GlassCard className="flex flex-1 flex-col p-6">
            <div className="mb-4 flex items-center gap-3">
              <BrainCircuit className="h-5 w-5 text-primary" />
              <h2 className="font-display text-xl font-semibold">AI Insights</h2>
            </div>
            <div className="flex-1 space-y-3">
              {peakSolarHour && (
                <Insight tag="SOLAR PEAK" tone="text-secondary bg-secondary/10" title={`Most sun at ${peakSolarHour.hour}`}
                  body={`About ${fmt(peakSolarHour.predicted_solar, 2)} kWh in that hour. Run heavy loads around it.`} />
              )}
              {peakLoadHour && (
                <Insight tag="PEAK LOAD" tone="text-error bg-error/10" title={`Demand peaks at ${peakLoadHour.hour}`}
                  body="Keep battery charge for this window to avoid the peak tariff." />
              )}
              {(recs.data ?? []).slice(0, 1).map((r) => (
                <Insight key={r.id} tag="ACTION" tone="text-primary bg-primary/10" title={r.recommendation} body={`Potential saving ${inr(r.saving_amount)}`} />
              ))}
            </div>
          </GlassCard>
        </div>
      </section>

      <GlassCard className="p-6">
        <h2 className="mb-4 font-display text-2xl font-semibold">7-Day Outlook</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {w.map((d) => (
            <div key={d.forecast_date} className="rounded-xl border border-white/5 bg-surface-container-low p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                {new Date(d.forecast_date).toLocaleDateString("en-IN", { weekday: "short" })} {d.forecast_date.slice(8)}
              </p>
              <p className="mt-2 font-display text-2xl font-medium text-secondary">{fmt(d.predicted_solar)}</p>
              <p className="text-xs text-on-surface-variant">kWh solar</p>
              <p className="mt-1 text-xs text-on-surface-variant">peak load {d.peak_load_hour}</p>
              <p className="mt-1 text-xs font-semibold text-tertiary">
                {Math.round(d.confidence * 100)}% conf.{d.avg_cloud != null ? ` · ${d.avg_cloud}% cloud` : ""}
              </p>
            </div>
          ))}
          {!w.length && !loading && <p className="text-sm text-on-surface-variant">No forecast yet.</p>}
        </div>
      </GlassCard>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-on-surface-variant">{label}</span>
      <span className="text-right font-semibold text-on-surface">{value}</span>
    </div>
  );
}

function Mini({ icon, v, l }: { icon: React.ReactNode; v: string; l: string }) {
  return (
    <div className="rounded-xl bg-surface-container-low p-3">
      <div className="mb-1 flex justify-center text-on-surface-variant">{icon}</div>
      <div className="font-display text-lg font-medium">{v}</div>
      <div className="text-[11px] text-on-surface-variant">{l}</div>
    </div>
  );
}

function Insight({ tag, tone, title, body }: { tag: string; tone: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-surface-variant/30 p-4">
      <span className={cn("rounded px-2 py-0.5 text-[10px] font-semibold tracking-widest", tone)}>{tag}</span>
      <p className="mt-2 font-semibold text-on-surface">{title}</p>
      <p className="mt-1 text-sm text-on-surface-variant">{body}</p>
    </div>
  );
}

function downloadCsv(rows: DailyForecast[]) {
  const csv = ["date,predicted_solar_kwh,predicted_load_kwh,confidence,peak_load_hour"]
    .concat(rows.map((r) => `${r.forecast_date},${r.predicted_solar},${r.predicted_load},${r.confidence},${r.peak_load_hour}`))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const el = document.createElement("a");
  el.href = url;
  el.download = "solix-forecast-30d.csv";
  el.click();
  URL.revokeObjectURL(url);
}
