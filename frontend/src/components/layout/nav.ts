import { LayoutDashboard, TrendingUp, CalendarClock, Coins, BarChart3, Database, Settings } from "lucide-react";

// Seven pages: related features are grouped (merged pages have tabs).
export const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, title: "Dashboard" },
  { label: "Forecast", href: "/forecast", icon: TrendingUp, title: "Solar Forecast" },
  { label: "Energy Plan", href: "/plan", icon: CalendarClock, title: "Energy Plan" },
  { label: "Sell & Earn", href: "/sell", icon: Coins, title: "Sell & Earn" },
  { label: "Insights", href: "/insights", icon: BarChart3, title: "Insights" },
  { label: "Data Ingestion", href: "/ingestion", icon: Database, title: "Data Ingestion" },
  { label: "Settings", href: "/settings", icon: Settings, title: "Settings" },
];
