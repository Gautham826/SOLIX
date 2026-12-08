"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CloudSun, LogOut, Sun, Zap } from "lucide-react";
import { fetchSurplus, fetchWeather, logout, type Weather } from "@/lib/api";
import { navItems } from "./nav";

export default function Navbar() {
  const [userName, setUserName] = useState("User");
  const [weather, setWeather] = useState<Weather | null>(null);
  const [generated, setGenerated] = useState<number | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const title = navItems.find((i) => pathname.startsWith(i.href))?.title ?? "SOLIX";

  useEffect(() => {
    try {
      const stored = localStorage.getItem("solix_user");
      if (stored) setUserName(JSON.parse(stored).name || "User");
    } catch {}
    fetchWeather().then(setWeather).catch(() => setWeather({ available: false, city: "Chennai" }));
    fetchSurplus()
      .then((s) => setGenerated(s.solar_generated))
      .catch(() => {});
  }, []);

  function handleLogout() {
    logout();
    router.push("/login");
  }

  const initials = userName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-white/10 bg-[#06122c]/35 px-4 py-4 backdrop-blur-md md:px-10">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight text-white lg:hidden"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fec300]"><Zap className="h-4 w-4 fill-[#3f2e00] text-[#3f2e00]" /></span>SOLIX</span>
        <div className="hidden h-6 w-px bg-outline-variant/30 lg:hidden sm:block" />
        <h2 className="truncate font-display text-xl font-semibold text-on-surface md:text-2xl">{title}</h2>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-white/5 bg-surface-container-high px-4 py-2 md:flex">
          <CloudSun className="h-4 w-4 text-secondary" />
          <span className="text-sm font-medium capitalize">
            {weather === null
              ? "Weather…"
              : weather.available
              ? `${Math.round(weather.temperature ?? 0)}°C • ${weather.description} • ${weather.city}`
              : `${weather.city} • weather offline`}
          </span>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-tertiary/20 bg-tertiary/10 px-4 py-2 xl:flex">
          <Sun className="h-4 w-4 text-tertiary" />
          <span className="text-sm font-medium text-tertiary">
            {generated !== null ? `${generated} kWh Generated` : "— kWh"}
          </span>
        </div>
        <button className="relative p-2 text-on-surface-variant transition-colors hover:text-primary" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-error" />
        </button>
        <div className="flex items-center gap-3 rounded-full border border-outline-variant/30 bg-surface-container py-1.5 pl-1.5 pr-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fec300] text-xs font-semibold text-[#3f2e00]">
            {initials}
          </div>
          <span className="hidden text-sm font-semibold text-on-surface sm:inline">{userName}</span>
          <button
            onClick={handleLogout}
            className="rounded-full p-1.5 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
