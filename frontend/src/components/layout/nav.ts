import { LayoutDashboard, TrendingUp, CalendarClock, Coins, BarChart3, Settings } from "lucide-react";

// Six pages: related features are grouped (each merged page has tabs).
export const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, title: "Dashboard" },
  { label: "Forecast", href: "/forecast", icon: TrendingUp, title: "Solar Forecast" },
  { label: "Energy Plan", href: "/plan", icon: CalendarClock, title: "Energy Plan" },
  { label: "Sell & Earn", href: "/sell", icon: Coins, title: "Sell & Earn" },
  { label: "Insights", href: "/insights", icon: BarChart3, title: "Insights" },
  { label: "Settings", href: "/settings", icon: Settings, title: "Settings" },
];
