"use client";
import { useEffect, useState } from "react";

/** Small helper: runs an API call once on mount and tracks loading/error. */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fn()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e?.message || "Could not reach the server"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  return { data, error, loading, reload: () => setTick((t) => t + 1) };
}

/** Groups hourly meter rows into per-day totals, oldest first. */
export function dailyTotals(rows: { timestamp: string; consumption_kwh: number; solar_generation_kwh: number }[]) {
  const map = new Map<string, { date: string; solar: number; consumed: number }>();
  for (const r of rows) {
    const d = r.timestamp.slice(0, 10);
    const cur = map.get(d) || { date: d, solar: 0, consumed: 0 };
    cur.solar += r.solar_generation_kwh;
    cur.consumed += r.consumption_kwh;
    map.set(d, cur);
  }
  return [...map.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d) => ({
      ...d,
      solar: +d.solar.toFixed(1),
      consumed: +d.consumed.toFixed(1),
      surplus: +Math.max(0, d.solar - d.consumed).toFixed(1),
    }));
}

export const fmt = (n: number | undefined | null, digits = 1) =>
  n === undefined || n === null || Number.isNaN(n) ? "—" : Number(n).toFixed(digits);

export const inr = (n: number | undefined | null) =>
  n === undefined || n === null
    ? "—"
    : `${Math.round(n) < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
