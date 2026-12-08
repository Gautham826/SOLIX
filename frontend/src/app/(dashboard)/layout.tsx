import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import MobileNav from "@/components/layout/MobileNav";
import SkyBand from "@/components/layout/SkyBand";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-app grid-bg min-h-screen bg-background text-on-surface">
      <Sidebar />
      <div className="relative flex min-h-screen flex-col lg:ml-64">
        <SkyBand />
        <Navbar />
        <main className="relative z-10 mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 pb-28 pt-8 md:px-10 lg:pb-12">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
