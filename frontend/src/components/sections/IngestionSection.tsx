"use client";
import { useState } from "react";
import {
  CloudUpload, Paperclip, FileText, Copy, BadgeCheck, CheckCircle2, AlertCircle, Loader2,
  Database, RefreshCw, Check,
} from "lucide-react";
import { uploadCsv, fetchMeterSummary, fetchMeterData } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { GlassCard } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const columns = ["timestamp", "consumption_kwh", "solar_generation_kwh"] as const;
const sample = `timestamp,consumption_kwh,solar_generation_kwh
2026-06-15 09:00:00,4.8,9.4
2026-06-15 10:00:00,5.1,11.2
2026-06-15 11:00:00,5.3,12.6`;

type Row = Record<string, string> & { _valid: boolean };
type Upload = { name: string; message: string; ok: boolean; at: string };

function validRow(r: Record<string, string>) {
  return (
    !!r.timestamp && !Number.isNaN(Date.parse(r.timestamp.replace(" ", "T"))) &&
    r.consumption_kwh !== undefined && !Number.isNaN(parseFloat(r.consumption_kwh)) &&
    (r.solar_generation_kwh === undefined || r.solar_generation_kwh === "" || !Number.isNaN(parseFloat(r.solar_generation_kwh)))
  );
}

export default function IngestionSection({ embedded = false, onUploaded }: { embedded?: boolean; onUploaded?: () => void }) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<Row[]>([]);
  const [stats, setStats] = useState<{ total: number; valid: number } | null>(null);
  const [fileName, setFileName] = useState("");
  const [history, setHistory] = useState<Upload[]>([]);
  const [copied, setCopied] = useState(false);
  const summary = useApi(fetchMeterSummary);
  const records = useApi(() => fetchMeterData(24));

  async function handleFile(file: File) {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file only.");
      return;
    }
    setFileName(file.name);
    setError("");
    setResult(null);

    const text = await file.text();
    const lines = text.trim().split(/\r?\n/);
    const headers = lines[0].replace(/^﻿/, "").split(",").map((h) => h.trim());
    const parsed = lines.slice(1).filter(Boolean).map((line) => {
      const values = line.split(",");
      const obj = headers.reduce((o: Record<string, string>, h, i) => ((o[h] = values[i]?.trim() ?? ""), o), {});
      return { ...obj, _valid: validRow(obj) } as Row;
    });
    setPreview(parsed.slice(0, 6));
    setStats({ total: parsed.length, valid: parsed.filter((r) => r._valid).length });

    const missing = columns.slice(0, 2).filter((c) => !headers.includes(c));
    if (missing.length) {
      setError(`Missing column(s): ${missing.join(", ")}`);
      return;
    }

    setUploading(true);
    try {
      const data = await uploadCsv(file);
      const ok = !data.message.startsWith("Error");
      ok ? setResult(data.message) : setError(data.message);
      if (ok) onUploaded?.();
      summary.reload();
      records.reload();
      setHistory((h) => [{ name: file.name, message: data.message, ok, at: new Date().toLocaleTimeString() }, ...h].slice(0, 5));
    } catch (e: any) {
      setError(e?.message === "Failed to fetch" ? "Could not connect to the backend server" : e?.message || "Upload failed");
    }
    setUploading(false);
  }

  const quality = stats && stats.total ? Math.round((stats.valid / stats.total) * 100) : null;

  return (
    <>
      <section>
        {!embedded && (<>
        <h1 className="font-display text-4xl font-bold tracking-tight text-primary md:text-5xl">Feed the Intelligence</h1>
        <p className="mt-2 max-w-2xl text-lg text-on-surface-variant">
          Upload meter data CSVs to power SOLIX forecasting, surplus analysis and recommendations.
          The AI needs at least 3 days of hourly data, and works best with 60–90 days.
        </p>
        </>)}
        <div className="mt-4 flex flex-wrap gap-3">
          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
            {summary.data ? `${summary.data.records.toLocaleString()} hourly records stored` : "…"}
          </span>
          {summary.data?.from && (
            <span className="rounded-full bg-surface-container-high px-3 py-1.5 text-sm text-on-surface-variant">
              {summary.data.from.slice(0, 10)} → {summary.data.to?.slice(0, 10)} · {summary.data.days} days
            </span>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Drop zone */}
        <GlassCard className="flex flex-col rounded-3xl p-4 md:p-6 lg:col-span-2">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            className={cn(
              "flex min-h-[340px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-all",
              dragging ? "border-primary bg-primary/10" : "border-outline-variant hover:border-primary/50 hover:bg-white/[0.02]"
            )}
          >
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-14 w-14 animate-spin text-primary" />
                <p className="font-display text-2xl font-semibold">Uploading {fileName}…</p>
                <p className="text-on-surface-variant">Validating and storing in the database</p>
              </div>
            ) : result ? (
              <div className="flex flex-col items-center gap-3">
                <CheckCircle2 className="h-14 w-14 text-tertiary" />
                <p className="font-display text-2xl font-semibold text-tertiary">{fileName} uploaded</p>
                <p className="text-on-surface-variant">{result}</p>
                <button onClick={() => { setResult(null); setPreview([]); setStats(null); setFileName(""); }}
                  className="mt-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:opacity-90">
                  Upload Another
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center gap-4">
                <div className="glow-indigo flex h-20 w-20 items-center justify-center rounded-full bg-primary/15">
                  <CloudUpload className="h-10 w-10 text-primary" />
                </div>
                <p className="font-display text-3xl font-medium">Drop your CSV file here</p>
                <p className="text-on-surface-variant">or click to browse local storage</p>
                <div className="mt-2 flex gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-highest px-3 py-1 text-xs font-semibold text-on-surface-variant"><Paperclip className="h-3.5 w-3.5" />Hourly readings</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-highest px-3 py-1 text-xs font-semibold text-on-surface-variant"><FileText className="h-3.5 w-3.5" />.CSV ONLY</span>
                </div>
                <input type="file" accept=".csv" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
              </label>
            )}
          </div>
          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-error/30 bg-error-container/20 px-4 py-3 text-sm text-error">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
        </GlassCard>

        {/* Side column */}
        <div className="flex flex-col gap-6">
          <GlassCard className="p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Expected CSV Protocol</h2>
              <button onClick={() => { navigator.clipboard?.writeText(sample); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                className="rounded-md p-1.5 text-on-surface-variant hover:bg-white/5 hover:text-primary" title="Copy sample">
                {copied ? <Check className="h-4 w-4 text-tertiary" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="mb-3 flex flex-wrap gap-1 font-mono text-xs">
              {columns.map((c, i) => (
                <span key={c}><span className="text-primary">{c}</span>{i < columns.length - 1 && <span className="text-on-surface-variant">,</span>}</span>
              ))}
            </div>
            <pre className="overflow-x-auto rounded-lg bg-surface-container-lowest p-3 font-mono text-[11px] leading-relaxed text-on-surface-variant">
              {sample.split("\n").slice(1).join("\n")}
            </pre>
          </GlassCard>

          <GlassCard className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold">Quality Score</h2>
                <p className="text-xs text-on-surface-variant">Data integrity of the last file</p>
              </div>
              <BadgeCheck className={cn("h-6 w-6", quality === null ? "text-on-surface-variant" : quality >= 90 ? "text-tertiary" : "text-secondary")} />
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-5xl font-medium">{quality ?? "—"}</span>
              {quality !== null && <span className="text-xl text-on-surface-variant">%</span>}
              {quality !== null && (
                <span className={cn("ml-auto rounded-md px-2 py-1 text-xs font-semibold", quality >= 90 ? "bg-tertiary/10 text-tertiary" : "bg-secondary/10 text-secondary")}>
                  {quality >= 90 ? "OPTIMAL" : "CHECK ROWS"}
                </span>
              )}
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
              <div className="glow-green h-full rounded-full bg-tertiary" style={{ width: `${quality ?? 0}%` }} />
            </div>
            <p className="mt-3 text-xs text-on-surface-variant">
              {stats ? `${stats.valid} of ${stats.total} rows passed schema validation.` : "Upload a file to score it."}
            </p>
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="mb-4 font-display text-xl font-semibold">Recent Uploads</h2>
            {history.length ? (
              <ul className="space-y-3">
                {history.map((h, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className={cn("rounded-lg p-2", h.ok ? "bg-tertiary/10 text-tertiary" : "bg-error/10 text-error")}>
                      {h.ok ? <Database className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{h.name}</p>
                      <p className="truncate text-xs text-on-surface-variant">{h.message}</p>
                    </div>
                    <span className="text-[10px] text-on-surface-variant">{h.at}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-on-surface-variant"><RefreshCw className="h-4 w-4" /> No uploads this session yet.</p>
            )}
          </GlassCard>
        </div>
      </section>

      {preview.length > 0 && (
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-3">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl font-semibold">Data Preview</h2>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">First {preview.length} rows</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-on-surface-variant">
                  {columns.map((c) => <th key={c} className="px-4 py-3 font-semibold">{c}</th>)}
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">{row.timestamp}</td>
                    <td className="px-4 py-3">{row.consumption_kwh}</td>
                    <td className="px-4 py-3">{row.solar_generation_kwh}</td>
                    <td className="px-4 py-3">
                      {row._valid ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-tertiary/10 px-2.5 py-1 text-xs font-semibold text-tertiary"><CheckCircle2 className="h-3 w-3" />Valid</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2.5 py-1 text-xs font-semibold text-error"><AlertCircle className="h-3 w-3" />Invalid</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
      <GlassCard className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <Database className="h-5 w-5 text-tertiary" />
          <h2 className="font-display text-2xl font-semibold">Uploaded Records</h2>
          <span className="rounded-full bg-tertiary/10 px-2.5 py-0.5 text-xs font-semibold text-tertiary">Latest 24 in your account</span>
        </div>
        {records.data && records.data.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-on-surface-variant">
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Consumption (kWh)</th>
                  <th className="px-4 py-3 font-semibold">Solar (kWh)</th>
                  <th className="px-4 py-3 font-semibold">Net</th>
                </tr>
              </thead>
              <tbody>
                {records.data.map((r) => {
                  const net = r.solar_generation_kwh - r.consumption_kwh;
                  return (
                    <tr key={r.id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="px-4 py-2 font-mono text-xs text-on-surface-variant">{r.timestamp.replace("T", " ").slice(0, 16)}</td>
                      <td className="px-4 py-2">{r.consumption_kwh}</td>
                      <td className="px-4 py-2">{r.solar_generation_kwh}</td>
                      <td className={cn("px-4 py-2 font-semibold", net > 0 ? "text-tertiary" : "text-on-surface-variant")}>{net > 0 ? "+" : ""}{net.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">{records.loading ? "Loading…" : "Nothing stored yet. Upload a CSV above."}</p>
        )}
      </GlassCard>
    </>
  );
}
