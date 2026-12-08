"use client";
/** Shared "Living rooftop" page header: headline, live stats and a small animated illustration per page. */
import { ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Art = "forecast" | "plan" | "sell" | "insights" | "settings";
type Stat = { label: string; value: ReactNode; tone?: string };

export function PageHero({ eyebrow, title, sub, stats = [], art }: {
  eyebrow: string; title: ReactNode; sub?: ReactNode; stats?: Stat[]; art: Art;
}) {
  return (
    <section className="glass-card relative overflow-hidden rounded-3xl p-6 md:p-8">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-secondary/10 blur-3xl" />
      <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-secondary">{eyebrow}</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white md:text-5xl">{title}</h1>
          {sub && <p className="mt-2 max-w-2xl text-on-surface-variant">{sub}</p>}
          {stats.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/10 bg-[#06122c]/50 px-4 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant">{s.label}</p>
                  <p className={cn("font-display text-xl font-medium", s.tone ?? "text-on-surface")}>{s.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="hidden h-[150px] lg:block"><HeroArt art={art} /></div>
      </div>
    </section>
  );
}

function HeroArt({ art }: { art: Art }) {
  const common = "h-full w-full";
  if (art === "forecast")
    return (
      <svg viewBox="0 0 300 150" className={common} aria-hidden>
        <path d="M20 130 Q150 -30 280 130" fill="none" stroke="#fec300" strokeWidth="2" strokeDasharray="3 7" opacity="0.6" />
        <circle r="16" fill="#fec300">
          <animateMotion dur="8s" repeatCount="indefinite" path="M20 130 Q150 -30 280 130" />
        </circle>
        {[60, 120, 180, 240].map((x, i) => <rect key={x} x={x - 6} y={130 - [30, 60, 55, 25][i]} width="12" height={[30, 60, 55, 25][i]} rx="3" fill="#4d8eff" opacity="0.5" />)}
        <path d="M0 130 H300" stroke="#2d3954" />
        <g transform="translate(200 30)" fill="#adc6ff" opacity="0.5"><ellipse cx="20" cy="12" rx="22" ry="10" /><ellipse cx="38" cy="8" rx="16" ry="9" /></g>
      </svg>
    );
  if (art === "plan")
    return (
      <svg viewBox="0 0 300 150" className={common} aria-hidden>
        {Array.from({ length: 24 }, (_, i) => {
          const c = i < 6 || i > 20 ? "#2d3954" : i < 9 ? "#4ae176" : i < 15 ? "#fec300" : i < 18 ? "#4d8eff" : "#f5a623";
          return <rect key={i} x={6 + i * 12} y="90" width="10" height="34" rx="2" fill={c} opacity="0.9" />;
        })}
        <rect x="6" y="84" width="10" height="44" rx="3" fill="none" stroke="#fff" strokeWidth="1.5">
          <animate attributeName="x" values="6;282;6" dur="10s" repeatCount="indefinite" />
        </rect>
        <path d="M20 80 Q150 -10 280 80" fill="none" stroke="#fec300" strokeWidth="3" opacity="0.8" />
      </svg>
    );
  if (art === "sell")
    return (
      <svg viewBox="0 0 300 150" className={common} aria-hidden>
        <path d="M0 110 C 40 105, 70 120, 110 118 S 170 60, 210 40 S 270 70, 300 80" fill="none" stroke="#4ae176" strokeWidth="3" />
        <path d="M0 110 C 40 105, 70 120, 110 118 S 170 60, 210 40 S 270 70, 300 80 V150 H0 Z" fill="#4ae176" opacity="0.08" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle r="11" fill="#fec300" stroke="#f5a623" strokeWidth="2">
              <animate attributeName="cy" values="150;20" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;0" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
              <animate attributeName="cx" values={`${180 + i * 30};${190 + i * 30}`} dur="3s" begin={`${i}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}
        <circle cx="210" cy="40" r="6" fill="#4ae176" />
      </svg>
    );
  if (art === "insights")
    return (
      <svg viewBox="0 0 300 150" className={common} aria-hidden>
        {[40, 70, 55, 95, 80, 110, 100].map((h, i) => (
          <rect key={i} x={20 + i * 36} y={140 - h} width="24" height={h} rx="5" fill={i === 5 ? "#fec300" : "#4d8eff"} opacity={i === 5 ? 1 : 0.55}>
            <animate attributeName="height" values={`0;${h}`} dur="1.2s" fill="freeze" />
            <animate attributeName="y" values={`140;${140 - h}`} dur="1.2s" fill="freeze" />
          </rect>
        ))}
        <path d="M250 30 c 20 0 30 18 22 34 c -18 4 -34 -10 -22 -34 z" fill="#4ae176" opacity="0.85" />
      </svg>
    );
  return (
    <svg viewBox="0 0 300 150" className={common} aria-hidden>
      <g transform="translate(60 30) skewY(-12)">
        {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => (
          <rect key={`${r}${c}`} x={c * 36} y={r * 26} width="32" height="22" rx="3" fill="#1e5bd8" stroke="#adc6ff" strokeOpacity="0.5">
            <animate attributeName="opacity" values="0.5;1;0.5" dur="3s" begin={`${(r + c) * 0.2}s`} repeatCount="indefinite" />
          </rect>
        )))}
      </g>
      <circle cx="40" cy="30" r="14" fill="#fec300" />
    </svg>
  );
}

/** Pill tabs; remembers the choice in the URL (?tab=) so links can open a specific tab. */
export function useTab(keys: string[]) {
  const [tab, setTab] = useState(keys[0]);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && keys.includes(t)) setTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const choose = (k: string) => {
    setTab(k);
    const u = new URL(window.location.href);
    u.searchParams.set("tab", k);
    window.history.replaceState(null, "", u.toString());
  };
  return [tab, choose] as const;
}

export function Tabs({ tabs, value, onChange }: { tabs: { key: string; label: string; icon?: React.ElementType }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div className="no-print flex w-fit gap-1 rounded-2xl border border-white/10 bg-surface-container-low p-1.5">
      {tabs.map(({ key, label, icon: Icon }) => (
        <button key={key} onClick={() => onChange(key)}
          className={cn("flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-all",
            value === key ? "bg-secondary text-on-secondary shadow-[0_0_20px_rgba(254,195,0,0.25)]" : "text-on-surface-variant hover:text-on-surface")}>
          {Icon && <Icon className="h-4 w-4" />}{label}
        </button>
      ))}
    </div>
  );
}
