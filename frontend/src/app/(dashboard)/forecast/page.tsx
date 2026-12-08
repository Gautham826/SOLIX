"use client";
import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { fetchHourlyForecast, fetchAccuracy, fetchWeather, downloadForecastCsv } from "@/lib/api";
import { useApi, fmt } from "@/lib/useApi";
import { PageHero } from "@/components/sx/PageHero";
import ForecastSection from "@/components/sections/ForecastSection";

export default function ForecastPage() {
  const hourly = useApi(fetchHourlyForecast).data ?? [];
  const acc = useApi(fetchAccuracy).data;
  const w = useApi(fetchWeather).data;
  const next24 = hourly.reduce((a, h) => a + h.predicted_solar, 0);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <PageHero
        art="forecast"
        eyebrow="Forecast · next 24 hours"
        title={hourly.length ? <>Expect <span className="text-sun-gradient">{fmt(next24)} kWh</span> of sun</> : "Solar forecast"}
        sub="Prophet learns your roof's pattern from your own meter data, then live cloud cover adjusts it for the coming hours."
        stats={[
          ...(acc?.accuracy != null ? [{ label: "Measured accuracy", value: `${acc.accuracy}%`, tone: "text-tertiary" }] : []),
          ...(w?.available ? [{ label: `Weather · ${w.city}`, value: `${Math.round(w.temperature ?? 0)}°C · ${w.description}`, tone: "text-secondary" },
            { label: "Cloud cover", value: `${Math.round(w.cloud_cover ?? 0)}%`, tone: "text-primary" }] : []),
          ...(acc ? [{ label: "Trained on", value: `${acc.trained_on_hours.toLocaleString("en-IN")} hours`, tone: "text-on-surface" }] : []),
        ]}
      />
      {hourly.length > 0 && (
        <button onClick={async () => { setBusy(true); try { await downloadForecastCsv(30); } finally { setBusy(false); } }} disabled={busy}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-tertiary px-4 py-2.5 text-sm font-medium text-on-tertiary disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Download 30-day forecast (CSV)
        </button>
      )}
      <ForecastSection embedded />
    </>
  );
}
