"use client";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import HeroScene from "@/components/landing/HeroScene";
import { Zap, Sun, BatteryCharging, BadgeCheck } from "lucide-react";

function skyFor(h: number) {
  if (h < 6 || h > 18) return "linear-gradient(180deg,#020d27 0%,#06122c 60%,#131f39 100%)";
  if (h === 6 || h === 18) return "linear-gradient(180deg,#1e2944 0%,#7a4a6b 55%,#f59e4b 100%)";
  if (h <= 9) return "linear-gradient(180deg,#2b5fae 0%,#5f8fd6 60%,#d9a76a 100%)";
  if (h >= 16) return "linear-gradient(180deg,#1f3a7a 0%,#a8653f 75%,#d99a2b 100%)";
  return "linear-gradient(180deg,#1d55b8 0%,#3f7fd8 65%,#7aa7e8 100%)";
}

export default function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: ReactNode; footer: ReactNode;
}) {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);
  const h = hour ?? 14;
  const night = h < 6 || h > 18;
  return (
    <div className="theme-app grid-bg relative grid min-h-screen grid-cols-1 bg-background text-on-surface lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 p-12 lg:flex" style={{ background: skyFor(h) }}>
        {hour !== null && <HeroScene hour={h} surplus={h >= 10 && h <= 15 ? 2 : 0} softClouds />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" />
        <Link href="/landing" className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fec300] shadow-[0_0_18px_rgba(254,195,0,0.45)]">
            <Zap className="h-6 w-6 fill-[#3f2e00] text-[#3f2e00]" />
          </span>
          <div>
            <div className="font-display text-3xl font-bold tracking-tight text-white">SOLIX</div>
            <div className="text-xs font-semibold uppercase tracking-widest text-white/75">by Team NexaGrid</div>
          </div>
        </Link>

        <div className="relative z-10 mb-40 space-y-5">
          <h2 className="font-display text-5xl font-bold leading-tight tracking-tight text-white drop-shadow-lg">
            Transforming rooftop solar into <span className="text-sun-gradient">intelligent energy revenue.</span>
          </h2>
          <p className={`max-w-md text-lg drop-shadow ${night ? "text-[#c2c6d6]" : "text-white/90"}`}>
            Forecast solar output, optimise loads and export surplus at the best market price, all from one dashboard.
          </p>
          <div className="grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: Sun, v: "AI", l: "Prophet forecasting", t: "text-[#fec300]" },
              { icon: BatteryCharging, v: "LP", l: "OR-Tools optimiser", t: "text-[#4ae176]" },
              { icon: BadgeCheck, v: "0", l: "Hardware changes", t: "text-[#adc6ff]" },
            ].map(({ icon: Icon, v, l, t }) => (
              <div key={l} className="rounded-xl border border-white/15 bg-[#06122c]/60 p-4 backdrop-blur-md">
                <Icon className={`mb-2 h-5 w-5 ${t}`} />
                <p className="font-display text-xl font-medium text-white">{v}</p>
                <p className="text-[11px] text-[#c2c6d6]">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <Link href="/landing" className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fec300]">
              <Zap className="h-5 w-5 fill-[#3f2e00] text-[#3f2e00]" />
            </div>
            <span className="font-display text-2xl font-bold text-white">SOLIX</span>
          </Link>
          <div className="glass-card rounded-3xl p-8 md:p-10">
            <h1 className="font-display text-3xl font-semibold text-on-surface">{title}</h1>
            <p className="mb-8 mt-1 text-on-surface-variant">{subtitle}</p>
            {children}
          </div>
          <div className="mt-6 text-center text-sm text-on-surface-variant">{footer}</div>
        </div>
      </div>
    </div>
  );
}

export function AuthField({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-2">
      <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</span>
      <input {...props}
        className="rounded-xl border border-white/10 bg-surface-container-lowest/60 px-4 py-3 text-on-surface placeholder:text-on-surface-variant/40 transition-all focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20" />
    </label>
  );
}

export function apiError(detail: unknown, fallback: string) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d: any) => d?.msg ?? String(d)).join(", ");
  return fallback;
}
