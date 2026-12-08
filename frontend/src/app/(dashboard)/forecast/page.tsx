"use client";
import { fetchHourlyForecast, fetchAccuracy, fetchWeather } from "@/lib/api";
import { useApi, fmt } from "@/lib/useApi";
import { PageHero } from "@/components/sx/PageHero";
import ForecastSection from "@/components/sections/ForecastSection";

export default function ForecastPage() {
  const hourly = useApi(fetchHourlyForecast).data ?? [];
  const acc = useApi(fetchAccuracy).data;
  const w = useApi(fetchWeather).data;
  const next24 = hourly.reduce((a, h) => a + h.predicted_solar, 0);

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
      <ForecastSection embedded />
    </>
  );
}
