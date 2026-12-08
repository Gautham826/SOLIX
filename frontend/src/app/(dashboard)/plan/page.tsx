"use client";
import { CalendarClock, Sparkles } from "lucide-react";
import { fetchOptimization } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { PageHero, Tabs, useTab } from "@/components/sx/PageHero";
import OptimizeSection from "@/components/sections/OptimizeSection";
import RecommendationsSection from "@/components/sections/RecommendationsSection";

export default function PlanPage() {
  const opt = useApi(fetchOptimization);
  const t = opt.data?.totals;
  const [tab, setTab] = useTab(["schedule", "actions"]);

  return (
    <>
      <PageHero
        art="plan"
        eyebrow="Energy plan · next 24 hours"
        title={t ? <>This plan saves <span className="text-sun-gradient">{inr(t.savings)}</span></> : "Your energy plan"}
        sub="SOLIX decides, hour by hour, when to use your solar, charge the battery, sell to the grid or buy — then turns it into simple actions."
        stats={t ? [
          { label: "Self-sufficiency", value: `${fmt(t.self_sufficiency_pct, 0)}%`, tone: "text-primary" },
          { label: "Peak use shifted", value: `${fmt(t.peak_shifted_kwh)} kWh`, tone: "text-secondary" },
          { label: "Export income", value: inr(t.export_revenue), tone: "text-tertiary" },
        ] : []}
      />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "schedule", label: "Hourly plan", icon: CalendarClock },
        { key: "actions", label: "Actions", icon: Sparkles },
      ]} />
      {tab === "schedule" ? <OptimizeSection embedded /> : <RecommendationsSection embedded />}
    </>
  );
}
