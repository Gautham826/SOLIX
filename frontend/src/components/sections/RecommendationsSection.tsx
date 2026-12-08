"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Sparkles, PlayCircle, IndianRupee, Zap, BarChart3, AlertTriangle, Clock, Leaf, Check,
} from "lucide-react";
import { fetchRecommendations, type Recommendation } from "@/lib/api";
import { useApi, inr } from "@/lib/useApi";
import { GlassCard, StatCard, ErrorNote } from "@/components/sx/ui";
import { cn } from "@/lib/utils";

const priorityStyle: Record<string, { label: string; icon: typeof AlertTriangle; chip: string; ring: string; strategy: string }> = {
  high: { label: "High Priority", icon: AlertTriangle, chip: "bg-error/10 text-error", ring: "border-l-error", strategy: "Peak Shaving" },
  medium: { label: "Medium Priority", icon: Clock, chip: "bg-secondary/10 text-secondary", ring: "border-l-secondary", strategy: "Storage Optimization" },
  low: { label: "Low Priority", icon: Leaf, chip: "bg-tertiary/10 text-tertiary", ring: "border-l-tertiary", strategy: "Carbon Offset" },
};

export default function RecommendationsSection({ embedded = false }: { embedded?: boolean }) {
  const recs = useApi(fetchRecommendations);
  const [applied, setApplied] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [name, setName] = useState("there");

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("solix_user") || "{}");
      if (u.name) setName(u.name.split(" ")[0]);
    } catch {}
  }, []);

  const all = recs.data ?? [];
  const list = useMemo(
    () => [...all].filter((r) => filter === "all" || r.priority === filter).sort((a, b) => b.saving_amount - a.saving_amount),
    [all, filter]
  );
  const totalSavings = all.reduce((a, r) => a + (r.saving_amount || 0), 0);
  const highCount = all.filter((r) => r.priority === "high").length;
  const progress = all.length ? (applied.size / all.length) * 100 : 0;

  const apply = (ids: number[]) => setApplied((prev) => new Set([...prev, ...ids]));

  return (
    <>
      {/* Hero */}
      <GlassCard className="relative overflow-hidden rounded-3xl p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
              <Sparkles className="h-3.5 w-3.5" /> SOLIX AI
            </div>
            {!embedded && (<>
            <h1 className="font-display text-4xl font-bold tracking-tight text-on-surface">Good day, {name}</h1>
            </>)}
            <p className="mt-2 max-w-2xl text-lg text-on-surface-variant">
              From tomorrow&apos;s forecast and the optimiser, SOLIX found <span className="font-semibold text-primary">{all.length} actions</span> for your
              system. Applying them could save up to <span className="font-semibold text-tertiary">{inr(totalSavings)}</span> today.
            </p>
          </div>
          <button
            onClick={() => apply(all.map((r) => r.id))}
            disabled={!all.length || applied.size === all.length}
            className="glow-indigo inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-6 py-4 font-semibold text-on-primary transition-all hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            <PlayCircle className="h-5 w-5" /> {applied.size === all.length && all.length ? "All Applied" : "Execute Best Sequence"}
          </button>
        </div>
      </GlassCard>

      {recs.error && <ErrorNote message={recs.error} />}

      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <StatCard icon={IndianRupee} tone="tertiary" label="Potential Savings" value={inr(totalSavings)} badge="Today" loading={recs.loading} />
        <StatCard icon={Zap} tone="secondary" label="Actions Available" value={all.length} unit="pathways" badge={`${highCount} critical`} loading={recs.loading} />
        <StatCard icon={BarChart3} tone="primary" label="Progress" value={Math.round(progress)} unit="%" progress={progress}
          footer={`${applied.size} of ${all.length} applied`} loading={recs.loading} />
      </section>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold">Smart Recommendations</h2>
            <p className="text-on-surface-variant">Generated from your forecast and optimised schedule, sorted by savings.</p>
          </div>
          <div className="flex rounded-lg bg-surface-container-low p-1">
            {(["all", "high", "medium", "low"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={cn("rounded-md px-3 py-1.5 text-sm font-semibold capitalize transition-all",
                  filter === f ? "bg-surface-variant text-primary" : "text-on-surface-variant hover:text-on-surface")}>
                {f}
              </button>
            ))}
          </div>
        </div>

        {recs.loading && <p className="text-sm text-on-surface-variant">Loading recommendations…</p>}
        {list.map((r) => (
          <RecCard key={r.id} rec={r} done={applied.has(r.id)} onApply={() => apply([r.id])} />
        ))}
        {!recs.loading && !list.length && <p className="text-sm text-on-surface-variant">No recommendations in this category.</p>}
      </section>
    </>
  );
}

function RecCard({ rec, done, onApply }: { rec: Recommendation; done: boolean; onApply: () => void }) {
  const p = priorityStyle[rec.priority] ?? priorityStyle.medium;
  const Icon = p.icon;
  return (
    <GlassCard hover className={cn("border-l-4 p-6", p.ring, done && "opacity-60")}>
      <div className="flex flex-col gap-5 md:flex-row md:items-center">
        <div className="flex flex-1 items-start gap-4">
          <div className={cn("rounded-xl p-3", p.chip)}><Icon className="h-6 w-6" /></div>
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className={cn("rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest", p.chip)}>{p.label}</span>
              <span className="text-xs text-on-surface-variant">Strategy: {rec.strategy ?? p.strategy}</span>
            </div>
            <h3 className="font-display text-xl font-semibold text-on-surface">{rec.recommendation}</h3>
            <p className="mt-1 flex items-center gap-1 text-sm text-on-surface-variant"><Clock className="h-3.5 w-3.5" /> Best window: {rec.action_time}</p>
            {rec.detail && <p className="mt-1 text-sm text-on-surface-variant">{rec.detail}</p>}
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-on-surface-variant">Savings</p>
            <p className="font-display text-2xl font-medium text-tertiary">{inr(rec.saving_amount)}</p>
          </div>
          <button onClick={onApply} disabled={done}
            className={cn("inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-all active:scale-95",
              done ? "bg-tertiary/15 text-tertiary" : "bg-primary text-on-primary hover:opacity-90")}>
            {done ? <><Check className="h-4 w-4" /> Applied</> : "Apply"}
          </button>
        </div>
      </div>
    </GlassCard>
  );
}
