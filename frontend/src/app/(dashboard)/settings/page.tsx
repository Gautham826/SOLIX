"use client";
import { fetchSettings, fetchMeterSummary } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { PageHero } from "@/components/sx/PageHero";
import SettingsSection from "@/components/sections/SettingsSection";

export default function SettingsPage() {
  const st = useApi(fetchSettings).data;
  const sum = useApi(fetchMeterSummary).data;
  const cfg = st?.settings;

  return (
    <>
      <PageHero
        art="settings"
        eyebrow="Settings"
        title={cfg ? <>Your <span className="text-sun-gradient">{cfg.capacity_kw} kW</span> rooftop</> : "Your system"}
        sub="Your location, tariff and battery shape every forecast and plan."
        stats={[
          ...(cfg ? [{ label: "Location", value: cfg.city, tone: "text-secondary" }, { label: "Board", value: cfg.electricity_board, tone: "text-primary" }] : []),
          ...(sum ? [{ label: "Meter data", value: `${sum.records.toLocaleString("en-IN")} hours · ${sum.days} days`, tone: "text-tertiary" }] : []),
        ]}
      />
      <SettingsSection embedded />
    </>
  );
}
