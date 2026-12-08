"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./nav";

const mobileItems = navItems.filter((i) =>
  ["/dashboard", "/forecast", "/plan", "/sell", "/ingestion", "/settings"].includes(i.href)
);

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-around border-t border-white/10 bg-[#020d27]/90 px-2 py-2 backdrop-blur-xl lg:hidden">
      {mobileItems.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-medium",
              active ? "bg-primary/20 text-primary" : "text-on-surface-variant"
            )}
          >
            <Icon className="h-5 w-5" />
            {label.split(" ")[0]}
          </Link>
        );
      })}
    </nav>
  );
}
