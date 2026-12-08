import type { Metadata } from "next";
import { ReactNode } from "react";
import "@fontsource-variable/hanken-grotesk";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOLIX – AI Energy Intelligence",
  description: "AI-powered energy forecasting and optimization platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
