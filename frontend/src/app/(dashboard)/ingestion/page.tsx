"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Database, Download, Loader2, BrainCircuit, Coins, ArrowRight, Trash2, FileDown } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchMeterSummary, fetchAccuracy, fetchSurplus, fetchDaily, downloadForecastCsv, clearMeterData } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, Empty, chartColors } from "@/components/sx/ui";
import { PageHero } from "@/components/sx/PageHero";
import IngestionSection from "@/components/sections/IngestionSection";

const axis = { fontSize: 11, fill: chartColors.axis };
const tip = { background: "#0b1a3a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 };

export default function IngestionPage() {
  // Bumped after every successful upload, so everything below re-reads the database.
  const [version, setVersion] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"" | "csv" | "clear">("");
  const [note, setNote] = useState<string | null>(null);
  const getForecastCsv = async () => {
    setBusy("csv"); setNote(null);
    try { await downloadForecastCsv(30); } catch (e: any) { setNote(e?.message ?? "Download failed"); }
    setBusy("");
  };
  const clearAll = async () => {
    if (!window.confirm("Delete all meter data stored for your account? You can upload a CSV again afterwards.")) return;
    setBusy("clear"); setNote(null);
    try { const r = await clearMeterData(); setNote(r.message); setVersion((v) => v + 1); } catch (e: any) { setNote(e?.message ?? "Could not clear"); }
    setBusy("");
  };
  const onUploaded = () => {
    setVersion((v) => v + 1);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 600);
  };
  const sum = useApi(fetchMeterSummary, [version]);
  const acc = useApi(fetchAccuracy, [version]);
  const sur = useApi(fetchSurplus, [version]);
  const daily = useApi(() => fetchDaily(30), [version]);

  const hasData = (sum.data?.records ?? 0) >= 24;
  const rows = (daily.data ?? []).map((d) => ({ day: d.date.slice(5), solar: d.solar, load: d.load, surplus: d.surplus }));
  const totalSurplus = rows.reduce((a, r) => a + Math.max(0, r.surplus), 0);
  const avgSolar = rows.length ? rows.reduce((a, r) => a + r.solar, 0) / rows.length : 0;

  return (
    <>
      <PageHero
        art="settings"
        eyebrow="Data ingestion"
        title={sum.data?.records ? <><span className="text-sun-gradient">{sum.data.records.toLocaleString("en-IN")}</span> hours of meter data</> : "Feed the AI"}
        sub="Upload an hourly meter CSV. SOLIX stores it, trains the forecast in the background, and works out your surplus straight away."
        stats={sum.data?.from ? [
          { label: "From", value: sum.data.from.slice(0, 10), tone: "text-primary" },
          { label: "To", value: sum.data.to?.slice(0, 10) ?? "—", tone: "text-primary" },
          { label: "Days", value: sum.data.days, tone: "text-secondary" },
        ] : []}
      />

      <div className="flex flex-wrap items-center gap-3">
        <a href="/sample_meter_data_90days.csv" download
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-container-high px-4 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-variant">
          <Download className="h-4 w-4 text-secondary" /> Download sample CSV (90 days, 5 kW home)
        </a>
        <span className="text-sm text-on-surface-variant">Columns: timestamp, consumption_kwh, solar_generation_kwh</span>
        {(sum.data?.records ?? 0) > 0 && (
          <button onClick={clearAll} disabled={busy !== ""}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border border-error/30 px-4 py-2.5 text-sm font-medium text-error hover:bg-error/10 disabled:opacity-50">
            {busy === "clear" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Clear my data
          </button>
        )}
      </div>
      {note && <p className="text-sm text-on-surface-variant">{note}</p>}

      <IngestionSection embedded onUploaded={onUploaded} />

      {/* What happened to the data */}
      <div ref={resultsRef} className="scroll-mt-24">
      <GlassCard className="p-6">
        <h2 className="font-display text-2xl font-semibold">Your data, processed</h2>
        <p className="text-sm text-on-surface-variant">Live from the database · updates after every upload</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <Step icon={Database} title="Stored in database" loading={sum.loading}
            done={!!sum.data?.records} detail={sum.data?.records ? `${sum.data.records.toLocaleString("en-IN")} hourly records` : "Waiting for an upload"} />
          <Step icon={BrainCircuit} title="AI forecast trained" loading={acc.loading && hasData}
            done={!!acc.data && hasData}
            detail={!hasData ? "Needs at least 24 hours of data" : acc.data ? `${acc.data.model}${acc.data.accuracy != null ? ` · ${acc.data.accuracy}% accurate` : ""}` : acc.error ?? "Training…"} />
          <Step icon={Coins} title="Surplus calculated" loading={sur.loading && hasData}
            done={!!sur.data?.date}
            detail={sur.data?.date ? `${fmt(sur.data.surplus)} kWh on ${sur.data.date} · worth ${inr(sur.data.export_revenue_estimate)}` : "Waiting for data"} />
        </div>

        {hasData && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              <Tile label="Days shown" value={String(rows.length)} />
              <Tile label="Avg solar / day" value={`${fmt(avgSolar)} kWh`} tone="text-secondary" />
              <Tile label="Total surplus" value={`${fmt(totalSurplus, 0)} kWh`} tone="text-tertiary" />
              <Tile label="Latest day saved" value={inr(sur.data?.savings)} tone="text-primary" />
            </div>
            <div className="mt-6 h-72">
              {rows.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={rows}>
                    <CartesianGrid stroke={chartColors.grid} vertical={false} />
                    <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} interval={2} />
                    <YAxis tick={axis} axisLine={false} tickLine={false} width={36} />
                    <Tooltip contentStyle={tip} formatter={(v: number) => `${fmt(v)} kWh`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="solar" name="Solar" fill={chartColors.solar} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="load" name="Consumption" fill={chartColors.load} radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="surplus" name="Surplus" stroke={chartColors.surplus} strokeWidth={3} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <Empty>{daily.loading ? "Reading your data…" : "No daily totals yet."}</Empty>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={getForecastCsv} disabled={busy !== "" || !acc.data}
                className="inline-flex items-center gap-2 rounded-xl bg-tertiary px-4 py-2.5 text-sm font-medium text-on-tertiary disabled:opacity-50">
                {busy === "csv" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Download 30-day forecast (CSV)
              </button>
              <Link href="/dashboard" className="inline-flex items-center gap-1 rounded-xl bg-secondary px-4 py-2.5 text-sm font-medium text-on-secondary">Open dashboard <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/sell" className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-on-surface">Sell your surplus <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </>
        )}
      </GlassCard>
      </div>
    </>
  );
}

function Step({ icon: Icon, title, detail, done, loading }: { icon: React.ElementType; title: string; detail: string; done: boolean; loading: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${done ? "border-tertiary/30 bg-tertiary/5" : "border-white/10 bg-surface-container-low"}`}>
      <div className="flex items-center gap-2">
        <Icon className={`h-5 w-5 ${done ? "text-tertiary" : "text-on-surface-variant"}`} />
        <p className="font-medium">{title}</p>
        <span className="ml-auto">
          {loading ? <Loader2 className="h-5 w-5 animate-spin text-secondary" /> : done ? <CheckCircle2 className="h-5 w-5 text-tertiary" /> : null}
        </span>
      </div>
      <p className="mt-2 text-sm text-on-surface-variant">{loading ? "Working…" : detail}</p>
    </div>
  );
}

function Tile({ label, value, tone = "text-on-surface" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#06122c]/50 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant">{label}</p>
      <p className={`mt-1 font-display text-2xl font-medium ${tone}`}>{value}</p>
    </div>
  );
}
