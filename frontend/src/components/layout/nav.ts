import {
  LayoutDashboard, TrendingUp, SlidersHorizontal, CandlestickChart, BarChart3, BatteryCharging,
  Sparkles, FileText, Database, Settings,
} from "lucide-react";

// Order follows the SOLIX PPT sidebar (Dashboard, Forecast, Optimization, Market, Analytics, …, Settings).
export const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, title: "System Performance" },
  { label: "Forecast", href: "/forecast", icon: TrendingUp, title: "Forecasting Engine" },
  { label: "Optimization", href: "/optimize", icon: SlidersHorizontal, title: "Optimization Engine" },
  { label: "Market", href: "/market", icon: CandlestickChart, title: "IEX Market" },
  { label: "Analytics", href: "/analytics", icon: BarChart3, title: "Analytics & Sustainability" },
  { label: "Surplus Analysis", href: "/surplus", icon: BatteryCharging, title: "Surplus Monetization" },
  { label: "Recommendations", href: "/recommendations", icon: Sparkles, title: "AI Recommendations" },
  { label: "Reports", href: "/reports", icon: FileText, title: "Reports" },
  { label: "Data Ingestion", href: "/ingestion", icon: Database, title: "Data Ingestion" },
  { label: "Settings", href: "/settings", icon: Settings, title: "Settings & Profile" },
];
