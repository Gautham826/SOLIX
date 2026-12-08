"use client";
import { CandlestickChart, Coins } from "lucide-react";
import { fetchSurplus, fetchMarket } from "@/lib/api";
import { useApi, fmt, inr } from "@/lib/useApi";
import { PageHero, Tabs, useTab } from "@/components/sx/PageHero";
import SurplusSection from "@/components/sections/SurplusSection";
import MarketSection from "@/components/sections/MarketSection";

export default function SellPage() {
  const s = useApi(fetchSurplus).data;
  const m = useApi(fetchMarket).data;
  const [tab, setTab] = useTab(["surplus", "market"]);

  return (
    <>
      <PageHero
        art="sell"
        eyebrow="Sell & earn"
        title={s?.date ? <>Your surplus is worth <span className="text-sun-gradient">{inr(s.export_revenue_estimate)}</span></> : "Sell your surplus"}
        sub="Compare net metering with the IEX exchange and sell each unit through whichever pays more."
        stats={[
          ...(s?.date ? [{ label: "Surplus", value: `${fmt(s.surplus)} kWh`, tone: "text-tertiary" },
            { label: "Net metering", value: inr(s.net_metering_value), tone: "text-primary" },
            { label: "IEX", value: inr(s.iex_value), tone: "text-secondary" }] : []),
          ...(m ? [{ label: "Peak IEX price", value: `${String(m.best_hour.hour).padStart(2, "0")}:00 · ₹${m.best_hour.dam}`, tone: "text-secondary" }] : []),
        ]}
      />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "surplus", label: "Surplus", icon: Coins },
        { key: "market", label: "IEX market", icon: CandlestickChart },
      ]} />
      {tab === "surplus" ? <SurplusSection embedded /> : <MarketSection embedded />}
    </>
  );
}
