"use client";
import { useMemo, useState } from "react";
import {
  Zap, IndianRupee, BatteryMedium, Gauge, Sun, BatteryCharging, Network, Cpu, Leaf, Home, PlugZap, RefreshCw,
} from "lucide-react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { fetchOptimization, type ScheduleRow } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { GlassCard, StatCard, LiveDot, ErrorNote, Empty, PrimaryButton, chartColors } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const axis = { fontSize: 11, fill: chartColors.axis };

function blocks(rows: ScheduleRow[]) {
  // Merge consecutive hours with the same kind of action into one timeline block.
  const kind = (a: string) => (a.startsWith("Run home on battery") ? "RunB" : a.split(" ")[0]);
  const out: { start: string; end: string; action: string; kwh: number; peak: boolean; rows: ScheduleRow[] }[] = [];
  for (const r of rows) {
    const last = out[out.length - 1];
    if (last && kind(last.action) === kind(r.action)) {
      last.end = r.hour; last.rows.push(r); last.peak = last.peak || r.peak;
    } else {
      out.push({ start: r.hour, end: r.hour, action: r.action, kwh: 0, peak: r.peak, rows: [r] });
    }
  }
  return out.map((b) => {
    const k = kind(b.action);
    const kwh = b.rows.reduce((a, r) => a + (k === "Sell" ? r.export : k === "Store" ? r.to_battery : k === "RunB" ? r.battery_to_home : k === "Run" ? r.solar_to_home : r.grid_import), 0);
    const endH = (parseInt(b.end) + 1) % 24;
    return { ...b, kwh, end: `${String(endH).padStart(2, "0")}:00` };
  });
}

const tone: Record<string, { icon: typeof Sun; cls: string; label: string }> = {
  Sell: { icon: Network, cls: "text-tertiary bg-tertiary/10", label: "Sell surplus" },
  Store: { icon: BatteryCharging, cls: "text-secondary bg-secondary/10", label: "Charge battery" },
  RunB: { icon: BatteryMedium, cls: "text-primary bg-primary/10", label: "Home on battery" },
  Run: { icon: Sun, cls: "text-secondary bg-secondary/10", label: "Home on solar" },
  Grid: { icon: PlugZap, cls: "text-on-surface-variant bg-surface-container-highest", label: "Grid supply" },
};

export default function OptimizeSection({ embedded = false }: { embedded?: boolean }) {
  const opt = useApi(fetchOptimization);
  const [view, setView] = useState<"timeline" | "table">("timeline");
  const d = opt.data;
  const t = d?.totals;
  const sched = d?.schedule ?? [];
  const tl = useMemo(() => blocks(sched), [sched]);
  const chart = sched.map((r) => ({
    hour: r.hour, solar: r.solar_to_home, battery: r.battery_to_home, grid: r.grid_import, soc: r.battery_soc, export: r.export,
  }));
  const co2 = (t?.solar_kwh ?? 0) * 0.82;

  return (
    <>
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="mb-3 flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-tertiary/20 bg-tertiary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-tertiary">
              <LiveDot /> {opt.loading ? "Solving…" : "Optimised"}
            </span>
            <span className="text-xs text-on-surface-variant">{d ? `${d.solver} · forecast: ${d.model}` : ""}</span>
          </div>
          {!embedded && (<>
          <h1 className="font-display text-4xl font-bold tracking-tight text-primary md:text-5xl">Optimization Engine</h1>
          <p className="mt-2 text-lg text-on-surface-variant">Linear programming plans the next 24 hours: what to use, store and sell to cut your cost.</p>
          </>)}
        </div>
        <PrimaryButton onClick={opt.reload} disabled={opt.loading}><RefreshCw className={cn("h-4 w-4", opt.loading && "animate-spin")} /> Re-run optimiser</PrimaryButton>
      </section>

      {opt.error && <ErrorNote message={opt.error} />}

      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={IndianRupee} tone="tertiary" label="Savings vs. no plan" value={inr(t?.savings)} loading={opt.loading}
          footer={t ? `${t.net_cost < 0 ? `You earn ${inr(-t.net_cost)} net` : `Net cost ${inr(t.net_cost)}`} vs ${t.baseline_net_cost < 0 ? `earning ${inr(-t.baseline_net_cost)}` : inr(t.baseline_net_cost)} without SOLIX` : undefined} />
        <StatCard icon={Zap} tone="primary" label="Solar self-use" value={fmt(t?.self_consumption_pct, 0)} unit="%" progress={t?.self_consumption_pct} loading={opt.loading}
          footer="Share of solar used or stored on site" />
        <StatCard icon={BatteryMedium} tone="secondary" label="Battery" value={d ? fmt(d.battery.capacity_kwh, 0) : "—"} unit="kWh" loading={opt.loading}
          footer={d ? (d.battery.capacity_kwh ? `${d.battery.power_kw} kW · starts at ${d.battery.start_soc_kwh} kWh` : "No battery set in Settings") : undefined} />
        <StatCard icon={Gauge} tone="amber" label="Peak-hour grid cut" value={fmt(t?.peak_shifted_kwh)} unit="kWh" loading={opt.loading}
          footer={t ? `${fmt(t.peak_import_baseline_kwh)} → ${fmt(t.peak_import_kwh)} kWh in peak hours` : undefined} />
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GlassCard className="p-6 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">How your demand is met, hour by hour</h2>
          <p className="mb-4 text-sm text-on-surface-variant">Bars: solar, battery and grid supplying your home · line: battery charge (kWh)</p>
          <div className="h-80">
            {chart.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chart}>
                  <CartesianGrid stroke={chartColors.grid} vertical={false} />
                  <XAxis dataKey="hour" tick={axis} axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={32} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="solar" stackId="a" name="Solar → home" fill={chartColors.solar} />
                  <Bar dataKey="battery" stackId="a" name="Battery → home" fill="#4d8eff" />
                  <Bar dataKey="grid" stackId="a" name="Grid → home" fill="#464554" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="soc" name="Battery charge" stroke={chartColors.surplus} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="export" name="Sold" stroke="#ffb4ab" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <Empty>{opt.loading ? "Running the optimiser…" : "No plan yet."}</Empty>
            )}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col p-6">
          <div className="mb-4 flex items-center gap-3"><Cpu className="h-5 w-5 text-primary" /><h2 className="font-display text-2xl font-semibold">Result Summary</h2></div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[["Use", d?.plan.use_kwh, "text-primary", Home], ["Store", d?.plan.store_kwh, "text-secondary", BatteryCharging], ["Sell", d?.plan.sell_kwh, "text-tertiary", Network]].map(([l, v, c, I]: any) => (
              <div key={l} className="rounded-xl bg-surface-container-low p-3">
                <I className={cn("mx-auto mb-1 h-4 w-4", c)} />
                <div className={cn("font-display text-xl font-medium", c)}>{fmt(v)}</div>
                <div className="text-[11px] text-on-surface-variant">{l} kWh</div>
              </div>
            ))}
          </div>
          <dl className="mt-5 space-y-2.5 text-sm">
            {[
              ["Grid import cost", t ? `${inr(t.import_cost)} (was ${inr(t.baseline_import_cost)})` : "—"],
              ["Export revenue", t ? `${inr(t.export_revenue)} (was ${inr(t.baseline_export_revenue)})` : "—"],
              ["Self-sufficiency", t ? `${t.self_sufficiency_pct}%` : "—"],
              ["Grid energy needed", d ? `${d.plan.grid_kwh} kWh` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-on-surface-variant">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-xs font-semibold text-on-surface-variant"><span>Grid import cost</span><span className="text-tertiary">{t && t.baseline_import_cost > 0 ? `−${Math.round((1 - t.import_cost / t.baseline_import_cost) * 100)}%` : ""}</span></div>
            <CostBar label="With SOLIX" value={t?.import_cost ?? 0} max={Math.max(t?.baseline_import_cost ?? 1, t?.import_cost ?? 1, 1)} cls="bg-tertiary glow-green" />
            <CostBar label="Baseline" value={t?.baseline_import_cost ?? 0} max={Math.max(t?.baseline_import_cost ?? 1, t?.import_cost ?? 1, 1)} cls="bg-outline-variant" />
          </div>
          <div className="mt-auto flex items-center gap-2 pt-5 text-xs text-on-surface-variant"><Leaf className="h-4 w-4 text-tertiary" /> {fmt(co2)} kg CO₂ avoided by tomorrow&apos;s solar.</div>
        </GlassCard>
      </section>

      <GlassCard className="p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">Optimized Daily Schedule</h2>
            <p className="text-sm text-on-surface-variant">Peak-tariff hours are marked. Export goes to IEX or net metering, whichever pays more.</p>
          </div>
          <div className="flex rounded-lg bg-surface-container-low p-1">
            {(["timeline", "table"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={cn("rounded-md px-4 py-1.5 text-sm font-semibold capitalize transition-all", view === v ? "bg-surface-variant text-primary" : "text-on-surface-variant hover:text-on-surface")}>
                {v === "table" ? "Hourly table" : "Timeline"}
              </button>
            ))}
          </div>
        </div>
        {view === "timeline" ? (
          <ol className="relative space-y-3 border-l border-white/10 pl-6">
            {tl.map((b) => {
              const k = b.action.startsWith("Run home on battery") ? "RunB" : b.action.split(" ")[0];
              const tn = tone[k] ?? tone.Grid;
              const Icon = tn.icon;
              return (
                <li key={b.start} className="relative">
                  <span className="absolute -left-[33px] top-5 h-4 w-4 rounded-full border-2 border-primary bg-background" />
                  <div className="glass-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
                    <span className="w-28 shrink-0 font-mono text-sm text-primary">{b.start}–{b.end}</span>
                    <div className="flex flex-1 items-center gap-3">
                      <div className={cn("rounded-lg p-2", tn.cls)}><Icon className="h-5 w-5" /></div>
                      <div>
                        <p className="font-semibold">{tn.label}</p>
                        <p className="text-sm text-on-surface-variant">{fmt(b.kwh)} kWh over {b.rows.length} h{b.rows[0].channel && k === "Sell" ? ` · ${b.rows[0].channel}` : ""}</p>
                      </div>
                    </div>
                    {b.peak && <span className="w-fit rounded-full bg-error/10 px-2.5 py-1 text-xs font-semibold text-error">Includes peak tariff hours</span>}
                  </div>
                </li>
              );
            })}
            {!tl.length && <li className="text-sm text-on-surface-variant">{opt.loading ? "Solving…" : "No schedule."}</li>}
          </ol>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-on-surface-variant">
                  {["Hour", "Solar", "Load", "Solar→home", "→Battery", "Battery→home", "Sold", "Grid", "Battery", "Sell ₹/kWh", "Action"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-3 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sched.map((r) => (
                  <tr key={r.time} className={cn("border-b border-white/5 hover:bg-white/5", r.peak && "bg-error/5")}>
                    <td className="px-3 py-2 font-mono text-xs">{r.hour}</td>
                    <td className="px-3 py-2">{r.solar}</td><td className="px-3 py-2">{r.load}</td>
                    <td className="px-3 py-2">{r.solar_to_home}</td><td className="px-3 py-2">{r.to_battery}</td>
                    <td className="px-3 py-2">{r.battery_to_home}</td><td className="px-3 py-2 text-tertiary">{r.export}</td>
                    <td className="px-3 py-2">{r.grid_import}</td><td className="px-3 py-2">{r.battery_soc}</td>
                    <td className="px-3 py-2">{r.export_price}</td><td className="whitespace-nowrap px-3 py-2">{r.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </>
  );
}

function CostBar({ label, value, max, cls }: { label: string; value: number; max: number; cls: string }) {
  return (
    <div className="mb-2 flex items-center gap-3">
      <span className="w-20 text-xs text-on-surface-variant">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container">
        <div className={cn("h-full rounded-full", cls)} style={{ width: `${Math.max(2, (Math.max(value, 0) / max) * 100)}%` }} />
      </div>
      <span className="w-14 text-right text-xs font-semibold">{inr(value)}</span>
    </div>
  );
}
