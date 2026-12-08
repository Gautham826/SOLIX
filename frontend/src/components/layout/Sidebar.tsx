"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { navItems } from "./nav";

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-screen w-64 flex-col border-r border-white/10 bg-[#020d27]/85 pb-4 pt-8 shadow-[0_0_20px_rgba(77,142,255,0.15)] backdrop-blur-xl lg:flex">
      <Link href="/dashboard" className="mb-6 px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fec300] shadow-[0_0_18px_rgba(254,195,0,0.45)]">
            <Zap className="h-5 w-5 fill-[#3f2e00] text-[#3f2e00]" />
          </span>
          <span className="font-display text-3xl font-bold tracking-tight text-white">SOLIX</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-tertiary" />
          <span className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant/70">by NexaGrid</span>
        </div>
      </Link>

      <nav className="flex-1 space-y-0.5 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 border-l-4 px-6 py-2.5 text-sm font-semibold tracking-wide transition-all duration-300",
                active
                  ? "border-primary bg-primary/20 text-primary"
                  : "border-transparent text-on-surface-variant opacity-70 hover:bg-white/5 hover:opacity-100"
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-6">
        <Link
          href="/optimize"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#fec300] py-3 text-sm font-semibold text-[#3f2e00] shadow-[0_0_20px_rgba(254,195,0,0.3)] transition-all hover:scale-[1.02] active:scale-95"
        >
          <Zap className="h-4 w-4" /> Optimize Now
        </Link>
      </div>
    </aside>
  );
}
