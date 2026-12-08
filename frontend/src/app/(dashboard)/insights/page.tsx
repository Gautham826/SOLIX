"use client";
import { BarChart3, FileText } from "lucide-react";
import { fetchAnalytics } from "@/lib/api";
import { useApi, fmt } from "@/lib/useApi";
import { PageHero, Tabs, useTab } from "@/components/sx/PageHero";
import AnalyticsSection from "@/components/sections/AnalyticsSection";
import ReportsSection from "@/components/sections/ReportsSection";

export default function InsightsPage() {
  const a = useApi(fetchAnalytics).data;
  const t = a?.totals;
  const [tab, setTab] = useTab(["analytics", "reports"]);

  return (
    <>
      <div className="no-print">
        <PageHero
          art="insights"
          eyebrow={a?.days ? `Insights · last ${a.days} days` : "Insights"}
          title={t ? <><span className="text-sun-gradient">{Math.round(Number(t.solar_kwh)).toLocaleString("en-IN")} kWh</span> of sunshine</> : "Your solar story"}
          sub="Long-term trends, sustainability impact and downloadable reports."
          stats={t ? [
            { label: "CO₂ avoided", value: `${fmt(t.co2_kg, 0)} kg`, tone: "text-tertiary" },
            { label: "Trees equivalent", value: fmt(t.trees_equivalent, 0), tone: "text-tertiary" },
            { label: "Renewable share", value: `${fmt(t.renewable_share, 0)}%`, tone: "text-primary" },
            { label: "Exported", value: `${fmt(t.exported_kwh, 0)} kWh`, tone: "text-secondary" },
          ] : []}
        />
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "analytics", label: "Analytics", icon: BarChart3 },
        { key: "reports", label: "Reports", icon: FileText },
      ]} />
      {tab === "analytics" ? <AnalyticsSection embedded /> : <ReportsSection embedded />}
    </>
  );
}
