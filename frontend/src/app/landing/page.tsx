"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Zap, ArrowRight, Sun, BrainCircuit, Settings2, CandlestickChart, ShieldCheck, TrendingUp, Gauge, Activity,
  CloudSun, IndianRupee, Lock, Leaf, Database, Cpu, Sparkles, Home, CheckCircle2, Loader2, Star,
  Users, Repeat, HelpCircle, BatteryWarning, Building2,
} from "lucide-react";
import { sendContact } from "@/lib/api";
import HeroScene from "@/components/landing/HeroScene";

// ---------- Day model for the hero slider ----------
const DAM = [4.1, 3.8, 3.6, 3.5, 3.6, 4.2, 5.4, 6.2, 5.1, 3.9, 3.1, 2.8, 2.7, 2.8, 3.2, 4.0, 5.6, 7.8, 9.4, 10.0, 9.6, 8.2, 6.4, 4.9];
const solarAt = (h: number) => (h >= 6 && h <= 18 ? Math.sin(((h - 6) / 12) * Math.PI) * 8.4 : 0);
const loadAt = (h: number) => 1.8 + 3 * Math.exp(-Math.pow((h - 19) / 2.5, 2)) + 1.2 * Math.exp(-Math.pow((h - 8) / 1.5, 2));

function useDay(hour: number) {
  return useMemo(() => {
    let earned = 0;
    for (let x = 5; x <= hour; x++) earned += Math.max(0, solarAt(x) - loadAt(x)) * 4.5 * (x >= 13 && x <= 16 ? 1.6 : 1);
    const solar = solarAt(hour), load = loadAt(hour), surplus = Math.max(0, solar - load);
    const t = Math.min(1, Math.max(0, (hour - 5) / 14));
    const day = hour >= 7 && hour <= 17, dusk = hour === 6 || hour === 18, night = hour < 6 || hour > 18;
    const sky = night ? "linear-gradient(180deg,#020d27 0%,#06122c 60%,#131f39 100%)"
      : dusk ? "linear-gradient(180deg,#1e2944 0%,#7a4a6b 55%,#f59e4b 100%)"
      : hour <= 9 ? "linear-gradient(180deg,#4d8eff 0%,#9cc0ff 60%,#ffd9a0 100%)"
      : hour >= 16 ? "linear-gradient(180deg,#2f5fb8 0%,#e3955a 75%,#fec300 100%)"
      : "linear-gradient(180deg,#3f8bff 0%,#8fc1ff 65%,#e6f0ff 100%)";
    const action = night ? "Running your home from the battery, using the grid only if needed."
      : hour < 10 ? "Forecasting today's sun and demand with Prophet."
      : hour < 13 ? "Running heavy loads on free solar power."
      : hour <= 16 ? "Storing surplus and scheduling exports for the best price."
      : "Covering the evening peak with stored energy.";
    let generated = 0;
    for (let x = 5; x <= hour; x++) generated += solarAt(x) * 0.8;
    const price = DAM[hour] ?? 4;
    return {
      solar, load, surplus, earned, sky, action, day, generated, price,
      clock: `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`,
      phase: night ? "NIGHT" : hour < 11 ? "MORNING" : hour < 16 ? "PEAK SUN" : "EVENING",
      sunLeft: `${(120 + t * 1200) / 14.4}%`, sunTop: `${640 - Math.sin(t * Math.PI) * 590}px`, sunOn: !night,
      highlight: hour >= 13 && hour <= 16,
    };
  }, [hour]);
}

// ---------- Content from the SOLIX PPT ----------
const offers = [
  { icon: BrainCircuit, title: "AI-Powered Forecasting", body: "Accurate solar generation and energy demand forecasting using Prophet, trained on your own meter data and adjusted for live weather." },
  { icon: Settings2, title: "Intelligent Optimization", body: "AI-driven decisions for self-consumption, battery usage and energy export to reduce costs." },
  { icon: CandlestickChart, title: "Market Integration", body: "Enables participation in IEX DAM/RTM markets through optimized bidding strategies." },
  { icon: ShieldCheck, title: "Policy Automation", body: "Automates net-metering calculations and ensures compliance with TNEB policies." },
  { icon: TrendingUp, title: "Maximized Value", body: "Helps prosumers save more, earn more and contribute to a sustainable energy future." },
];
const challenges = [
  { icon: Repeat, title: "Net Metering", body: "Excess energy sent to grid; credits adjusted in the monthly bill." },
  { icon: Activity, title: "Manual Monitoring", body: "Users manually check generation and usage through basic dashboards." },
  { icon: HelpCircle, title: "Limited Forecasting", body: "No accurate AI-based prediction of future energy generation." },
  { icon: BatteryWarning, title: "No Local Utilization", body: "Surplus energy not used locally; limited storage options." },
  { icon: Users, title: "No Direct Trading", body: "No direct peer-to-peer energy trading mechanism." },
  { icon: Building2, title: "Centralized Control", body: "Grid is controlled by centralized utilities; limited consumer control." },
];
const features = [
  { icon: BrainCircuit, title: "AI Energy Forecasting", body: "Predicts future solar generation using historical data and AI models with weather forecasts." },
  { icon: Zap, title: "Surplus Energy Detection", body: "Detects excess energy by comparing predicted generation with consumption in real time." },
  { icon: Gauge, title: "Real-Time Monitoring", body: "Live insights on generation, consumption, transactions, savings and performance." },
  { icon: CloudSun, title: "Weather Intelligence", body: "Integrates real-time weather updates and patterns to improve forecasting accuracy." },
  { icon: IndianRupee, title: "Revenue Optimization", body: "Recommends optimal selling prices and the best trading windows to maximise earnings." },
  { icon: Lock, title: "Secure Transactions", body: "Safe, reliable and transparent transactions with encryption and tamper-proof records." },
  { icon: Leaf, title: "Sustainability Tracking", body: "Tracks carbon footprint reduction and renewable energy contribution." },
];
const stack = [
  ["Time-Series Optimized", "Prophet models trained per user, accuracy measured on held-out data"],
  ["Right Optimisation Fit", "LP (PuLP / OR-Tools) for cost & scheduling decisions"],
  ["Scalable Stack", "FastAPI + Docker + PostgreSQL, cloud-ready"],
  ["Retrofit Ready", "Works on existing data, no hardware needed"],
];
const team = [
  { name: "Dharini G", role: "UI/UX Designer", body: "Crafted user-centric designs and interactive experiences for the SOLIX platform.", c: "#fec300", t: "#3f2e00" },
  { name: "Gautham S", role: "Full Stack Developer", body: "Led end-to-end application development, integrating frontend and backend components.", c: "#adc6ff", t: "#002e6a" },
  { name: "Vishwa R K", role: "Backend Developer", body: "Engineered scalable backend services and optimized data management workflows.", c: "#4ae176", t: "#003915" },
  { name: "Yashawini M", role: "ML Engineer", body: "Designed and trained machine learning models for predictive energy intelligence.", c: "#ffe5b1", t: "#3f2e00" },
];

const H = "font-display";

export default function LandingPage() {
  const [hour, setHour] = useState(14);
  const d = useDay(hour);
  const ink = d.day ? "#06122c" : "#ffffff";

  return (
    <div className="theme-landing min-h-screen overflow-x-hidden bg-background font-body text-on-surface">
      {/* ---------- Hero: a day on your rooftop ---------- */}
      <section className="relative h-[820px] overflow-hidden transition-[background] duration-700" style={{ background: d.sky }}>
        <nav className="relative z-20 mx-auto flex max-w-[1240px] items-center justify-between px-5 py-6 md:px-10">
          <Link href="/landing" className="flex items-center gap-2.5" style={{ color: ink }}>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary-container"><Zap className="h-5 w-5 fill-on-secondary-container text-on-secondary-container" /></span>
            <span className={`${H} text-2xl font-semibold`}>SOLIX</span>
            <span className="hidden text-[11px] font-semibold tracking-[0.15em] opacity-70 sm:inline">BY NEXAGRID</span>
          </Link>
          <div className="flex items-center gap-5 text-sm font-semibold md:gap-7" style={{ color: ink }}>
            <a href="#problem" className="hidden opacity-85 hover:opacity-100 md:inline">Problem</a>
            <a href="#solution" className="hidden opacity-85 hover:opacity-100 md:inline">Solution</a>
            <a href="#features" className="hidden opacity-85 hover:opacity-100 lg:inline">Features</a>
            <a href="#team" className="hidden opacity-85 hover:opacity-100 lg:inline">Team</a>
            <Link href="/login" className="opacity-85 hover:opacity-100">Login</Link>
            <Link href="/register" className="rounded-xl bg-secondary-container px-4 py-2.5 font-medium text-on-secondary-container">Get started</Link>
          </div>
        </nav>

        <HeroScene hour={hour} surplus={d.surplus} />

        <div className="relative z-10 mx-auto flex max-w-[1240px] flex-col items-center gap-5 px-5 pt-10 text-center md:px-10 md:pt-16">
          <div className={`${H} text-sm tracking-[0.2em] opacity-80`} style={{ color: ink }}>{d.clock} · {d.phase} · AI FOR SOCIAL IMPACT</div>
          <h1 className={`${H} max-w-[960px] text-5xl font-bold leading-[1.03] tracking-tight md:text-[72px]`} style={{ color: ink }}>
            Transforming Rooftop Solar into <span className="text-sun-gradient">Intelligent Energy Revenue.</span>
          </h1>
          <p className="max-w-[640px] text-lg leading-relaxed opacity-85" style={{ color: ink }}>
            Drag through a day on a Tamil Nadu rooftop and watch SOLIX forecast the sun, run your home, and sell the surplus at the right time.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={`inline-flex items-center gap-2 rounded-xl px-6 py-3.5 font-medium shadow-xl transition-transform hover:scale-105 ${d.day ? "bg-[#06122c] text-[#fec300]" : "bg-[#fec300] text-[#3f2e00]"}`}>
              Start optimizing <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#solution" className="rounded-xl border border-white/40 bg-white/15 px-6 py-3.5 font-medium backdrop-blur" style={{ color: ink }}>
              How it works
            </a>
          </div>
        </div>

        {/* Floating live cards */}
        <div className="hero-float absolute left-[4%] top-[300px] z-10 hidden w-56 rounded-2xl border border-white/20 bg-[#06122c]/70 p-4 text-white shadow-2xl backdrop-blur-md xl:block">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.1em] text-[#4ae176]"><span>SOLAR SO FAR</span><Sun className="h-4 w-4" /></div>
          <div className={`${H} mt-1 text-3xl font-medium`}>{d.generated.toFixed(1)} <span className="text-sm text-[#c2c6d6]">kWh</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#fec300] transition-all duration-700" style={{ width: `${Math.min(100, (d.generated / 54) * 100)}%` }} /></div>
          <div className="mt-1 text-[11px] text-[#c2c6d6]">of ~54 kWh forecast today</div>
        </div>
        <div className="hero-float absolute right-[4%] top-[340px] z-10 hidden w-56 rounded-2xl border border-white/20 bg-[#06122c]/70 p-4 text-white shadow-2xl backdrop-blur-md xl:block" style={{ animationDelay: "1.5s" }}>
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.1em] text-[#adc6ff]"><span>IEX PRICE NOW</span><CandlestickChart className="h-4 w-4" /></div>
          <div className={`${H} mt-1 text-3xl font-medium`}>₹{d.price.toFixed(2)} <span className="text-sm text-[#c2c6d6]">/kWh</span></div>
          <div className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${d.price >= 7 ? "bg-[#4ae176]/20 text-[#4ae176]" : d.price <= 3.5 ? "bg-[#adc6ff]/20 text-[#adc6ff]" : "bg-white/10 text-[#c2c6d6]"}`}>
            {d.price >= 7 ? "Good time to sell" : d.price <= 3.5 ? "Cheap: store or use" : "Average price"}
          </div>
          <div className="mt-1 text-[11px] text-[#c2c6d6]">Sample DAM price curve</div>
        </div>
      </section>

      {/* Day scrubber + meters */}
      <section className="relative z-20 mx-auto -mt-[90px] max-w-[1240px] px-5 md:px-10">
        <div className="glass-panel rounded-[28px] !bg-surface-container/90 p-6 md:p-8">
          <label className="flex justify-between text-xs font-semibold uppercase tracking-[0.08em] text-on-surface-variant" htmlFor="hour">
            <span>Drag through the day</span><span className="text-secondary-container">{d.clock}</span>
          </label>
          <input suppressHydrationWarning id="hour" type="range" min={5} max={22} value={hour} onChange={(e) => setHour(Number(e.target.value))}
            className="mt-2 h-7 w-full cursor-pointer accent-[#fec300]" aria-label="Hour of the day" />
          <div className="flex justify-between text-xs text-outline"><span>5 AM</span><span>Noon</span><span>10 PM</span></div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <Meter label="SOLAR NOW" value={d.solar.toFixed(1)} unit="kW" cls="text-secondary-container" />
            <Meter label="HOME USING" value={d.load.toFixed(1)} unit="kW" cls="text-primary" />
            <Meter label="SURPLUS" value={d.surplus.toFixed(1)} unit="kW" cls="text-tertiary" />
            <Meter label="EARNED TODAY" value={`₹${Math.round(d.earned)}`} cls="text-white" />
          </div>
          <div className={`mt-5 flex items-center gap-3 rounded-2xl border border-white/10 px-5 py-4 ${d.highlight ? "bg-tertiary/10" : "bg-white/[0.04]"}`}>
            <Sparkles className="h-5 w-5 shrink-0 text-secondary-container" />
            <div>
              <div className="text-xs font-semibold tracking-[0.08em] text-secondary-container">SOLIX IS DOING</div>
              <div className="text-white">{d.action}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-10 flex max-w-[1240px] flex-wrap items-center justify-center gap-x-8 gap-y-3 px-5 text-sm text-on-surface-variant md:px-10">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-outline">Built on</span>
        {["TNEB / TANGEDCO meter data", "IEX DAM · RTM", "Prophet forecasting", "OR-Tools LP", "Open-Meteo weather", "FastAPI · PostgreSQL"].map((x) => (
          <span key={x} className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-secondary-container" />{x}</span>
        ))}
      </div>

      {/* ---------- What SOLIX offers ---------- */}
      <Section id="offers" eyebrow="OVERVIEW" title="What SOLIX offers"
        sub="An AI-powered platform that helps rooftop solar prosumers in Tamil Nadu forecast, optimize and monetize their solar energy, integrating with existing TNEB systems.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {offers.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="glass-panel glass-panel-hover group relative overflow-hidden rounded-3xl p-6">
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10 blur-2xl transition-all duration-500 group-hover:bg-secondary-container/25" />
              <span className={`${H} absolute right-5 top-4 text-4xl font-semibold text-white/5`}>0{i + 1}</span>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-container/40 to-primary-container/10 ring-1 ring-primary/20"><Icon className="h-6 w-6 text-primary" /></div>
              <h3 className={`${H} text-lg font-semibold text-white`}>{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ---------- Problem ---------- */}
      <section id="problem" className="bg-[#fff8e8] px-5 py-24 text-[#06122c] md:px-10">
        <div className="mx-auto max-w-[1240px]">
          <div className={`${H} text-sm tracking-[0.24em] text-[#b26a00]`}>09:00 · PROBLEM STATEMENT</div>
          <h2 className={`${H} mt-3 max-w-[880px] text-4xl font-semibold tracking-tight md:text-5xl`}>The sun is up. Most rooftops are already wasting it.</h2>
          <p className="mt-4 max-w-[760px] text-lg leading-relaxed text-[#4a4a5a]">
            India&apos;s growing adoption of rooftop solar has led to a significant amount of unused surplus energy. Existing solutions give limited visibility into future generation and inefficient ways to use excess power.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {challenges.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-2xl border border-[#f0e2c0] bg-white p-6">
                <Icon className="h-6 w-6 text-[#b26a00]" />
                <h3 className={`${H} mt-3 text-xl font-semibold`}>{title}</h3>
                <p className="mt-1.5 leading-relaxed text-[#4a4a5a]">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-[#ffe9c7] px-6 py-4 font-semibold text-[#7a4a00]">Result: higher costs, wasted solar energy and missed revenue opportunities.</div>
        </div>
      </section>

      {/* ---------- Solution ---------- */}
      <section id="solution" className="bg-gradient-to-b from-[#8fc1ff] to-[#e6f0ff] px-5 py-24 text-[#06122c] md:px-10">
        <div className="mx-auto max-w-[1240px]">
          <div className={`${H} text-sm tracking-[0.24em] text-[#00285d]`}>12:00 · SOLUTION</div>
          <h2 className={`${H} mt-3 max-w-[900px] text-4xl font-semibold tracking-tight md:text-5xl`}>A retrofit AI energy intelligence layer for TNEB/TANGEDCO.</h2>
          <p className="mt-4 max-w-[760px] text-lg text-[#3a4660]">Retrofit: no infrastructure change, it works on your existing meter data.</p>
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl bg-white/70 p-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#b3261e]">TODAY · CURRENT SYSTEM</p>
              {[["Meter data", "Monthly TNEB bills and smart meter logs; basic consumption tracking only"],
                ["Net-metering system", "Monthly settlement cycle, 8% banking loss, no real-time optimisation"],
                ["Manual decision making", "Usage based on guesswork, no predictive insights or scheduling"]].map(([a, b]) => (
                <div key={a} className="mt-4 rounded-2xl border border-[#e3e7f1] bg-white p-4"><b>{a}</b><p className="mt-1 text-sm text-[#4a5a7a]">{b}</p></div>
              ))}
            </div>
            <div className="rounded-3xl bg-[#06122c] p-6 text-white">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#4ae176]">WITH SOLIX</p>
              {[[Database, "Same meter data", "TNEB bills and smart meter logs, uploaded as CSV"],
                [BrainCircuit, "AI forecasting (Prophet)", "Hourly demand and solar generation prediction"],
                [Cpu, "Optimisation engine (IEX + net metering)", "Suggests DAM/RTM bids and smart net-metering actions"],
                [Home, "Smart actions: sell, store, use", "Calculates credits, losses and the best usage strategy"]].map(([I, a, b]: any) => (
                <div key={a} className="mt-4 flex gap-4 rounded-2xl bg-white/[0.06] p-4">
                  <I className="mt-0.5 h-5 w-5 shrink-0 text-[#fec300]" /><div><b>{a}</b><p className="mt-1 text-sm text-[#c2c6d6]">{b}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="bg-gradient-to-b from-[#fec300] to-[#f59e4b] px-5 py-24 text-[#2a1a00] md:px-10">
        <div className="mx-auto max-w-[1240px]">
          <div className={`${H} text-sm tracking-[0.24em] text-[#5a3500]`}>15:00 · PEAK PRICE · FEATURES</div>
          <h2 className={`${H} mt-3 text-4xl font-semibold tracking-tight md:text-5xl`}>Seven things SOLIX does for you.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }, i) => (
              <div key={title} className="rounded-2xl bg-white/55 p-5">
                <div className="flex items-center gap-3"><span className={`${H} flex h-8 w-8 items-center justify-center rounded-full bg-[#06122c] text-sm font-semibold text-[#fec300]`}>{i + 1}</span><Icon className="h-5 w-5" /></div>
                <h3 className={`${H} mt-3 text-lg font-semibold`}>{title}</h3>
                <p className="mt-1 text-sm leading-relaxed">{body}</p>
              </div>
            ))}
            <Link href="/register" className={`${H} flex items-center justify-center gap-2 rounded-2xl bg-[#06122c] p-5 text-xl font-semibold text-[#fec300] transition-transform hover:scale-[1.02]`}>
              Try SOLIX free <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Tech stack ---------- */}
      <section className="bg-gradient-to-b from-[#7a4a6b] to-[#3a2d55] px-5 py-20 text-white md:px-10">
        <div className="mx-auto max-w-[1240px]">
          <div className={`${H} text-sm tracking-[0.24em] text-[#ffd9a0]`}>17:00 · TECH STACK &amp; ARCHITECTURE</div>
          <h2 className={`${H} mt-3 text-4xl font-semibold tracking-tight md:text-5xl`}>Cloud-hosted, no grid changes required.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stack.map(([a, b]) => (
              <div key={a} className="rounded-2xl border border-white/15 bg-white/[0.07] p-5"><b className={`${H} text-lg`}>{a}</b><p className="mt-1.5 text-sm text-[#e8dcf0]">{b}</p></div>
            ))}
          </div>
          <p className="mt-6 text-sm text-[#e8dcf0]">Ingestion (CSV) → PostgreSQL → ML / optimiser (FastAPI) → LP solver → Next.js dashboard and recommendations.</p>
        </div>
      </section>

      {/* ---------- Team ---------- */}
      <section id="team" className="bg-gradient-to-b from-[#3a2d55] to-[#1e2944] px-5 py-24 text-white md:px-10">
        <div className="mx-auto max-w-[1240px]">
          <div className={`${H} text-sm tracking-[0.24em] text-[#ffd9a0]`}>18:00 · SUNSET · TEAM NEXAGRID</div>
          <h2 className={`${H} mt-3 text-4xl font-semibold tracking-tight md:text-5xl`}>The people behind SOLIX.</h2>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((m) => (
              <div key={m.name} className="rounded-3xl bg-white/[0.08] p-6 text-center">
                <div className={`${H} mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full text-2xl font-semibold`} style={{ background: m.c, color: m.t }}>
                  {m.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                </div>
                <b className="text-lg">{m.name}</b>
                <div className="mt-1 text-sm text-[#ffd9a0]">{m.role}</div>
                <p className="mt-3 text-sm leading-relaxed text-[#c2c6d6]">{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Contact ---------- */}
      <ContactSection />

      <footer className="border-t border-white/5 bg-surface-container-lowest px-5 py-10 md:px-10">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-4 text-sm text-on-surface-variant md:flex-row">
          <div className="flex items-center gap-2"><Zap className="h-4 w-4 text-secondary-container" /><span className={`${H} font-bold text-primary`}>SOLIX</span> · Team NexaGrid · AI for Social Impact</div>
          <div className="flex gap-6">
            <Link href="/login" className="hover:text-primary">Login</Link>
            <Link href="/register" className="hover:text-primary">Create account</Link>
            <a href="https://github.com/Gautham826/SOLIX" className="hover:text-primary">GitHub</a>
          </div>
          <span className="font-mono text-[11px]">© 2026 SOLIX</span>
        </div>
      </footer>
    </div>
  );
}

function Meter({ label, value, unit, cls }: { label: string; value: string; unit?: string; cls: string }) {
  return (
    <div className="rounded-2xl bg-surface-container-low p-4 md:p-5">
      <div className="text-[11px] font-semibold tracking-[0.08em] text-on-surface-variant">{label}</div>
      <div className={`${H} mt-1 text-3xl font-medium md:text-4xl ${cls}`}>{value} {unit && <span className="text-sm text-on-surface-variant">{unit}</span>}</div>
    </div>
  );
}

function Section({ id, eyebrow, title, sub, children }: { id: string; eyebrow: string; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section id={id} className="px-5 py-24 md:px-10">
      <div className="mx-auto max-w-[1240px]">
        <div className={`${H} text-sm tracking-[0.24em] text-tertiary`}>{eyebrow}</div>
        <h2 className={`${H} mt-3 text-4xl font-semibold tracking-tight text-white md:text-5xl`}>{title}</h2>
        <p className="mt-4 max-w-[780px] text-lg leading-relaxed text-on-surface-variant">{sub}</p>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function ContactSection() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await sendContact(form);
      setMsg(r.message);
      setState("done");
      setForm({ name: "", email: "", message: "" });
    } catch (err: any) {
      setMsg(err.message === "Failed to fetch" ? "Could not reach the server. Please try again later." : err.message);
      setState("error");
    }
  }

  const input = "rounded-xl border border-white/10 bg-[#020d27] px-4 py-3.5 text-white placeholder:text-outline focus:border-primary/60 focus:outline-none";
  return (
    <section id="contact" className="bg-[#020d27] px-5 py-24 text-white md:px-10">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-12">
        <div className="min-w-0 flex-[1_1_420px]">
          <div className={`${H} text-sm tracking-[0.24em] text-primary`}>21:00 · NIGHT · CONTACT</div>
          <h2 className={`${H} mt-3 text-4xl font-semibold tracking-tight md:text-5xl`}>The sun&apos;s down. Your earnings aren&apos;t.</h2>
          <p className="mt-4 text-lg leading-relaxed text-on-surface-variant">Questions, pilots, or partnerships with aggregators and IEX partners: write to Team NexaGrid.</p>
          <ul className="mt-8 space-y-3 text-on-surface-variant">
            {["Works with your existing meter", "Built for households, MSMEs and factories", "Made in Tamil Nadu"].map((t) => (
              <li key={t} className="flex items-center gap-3"><Star className="h-4 w-4 text-secondary-container" />{t}</li>
            ))}
          </ul>
        </div>
        <form onSubmit={submit} className="flex min-w-0 flex-[1_1_440px] flex-col gap-4 rounded-3xl border border-white/10 bg-surface-container-low p-7">
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-on-surface-variant">Name
            <input suppressHydrationWarning required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-on-surface-variant">Email
            <input suppressHydrationWarning required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-on-surface-variant">Message
            <textarea suppressHydrationWarning required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your rooftop" className={`${input} resize-y`} />
          </label>
          <button suppressHydrationWarning disabled={state === "sending"} className="flex items-center justify-center gap-2 rounded-2xl bg-secondary-container py-4 font-medium text-on-secondary-container transition-opacity hover:opacity-90 disabled:opacity-60">
            {state === "sending" ? <><Loader2 className="h-4 w-4 animate-spin" /> Sending…</> : "Send message"}
          </button>
          {state === "done" && <p className="flex items-center gap-2 text-sm text-tertiary"><CheckCircle2 className="h-4 w-4" />{msg}</p>}
          {state === "error" && <p className="text-sm text-error">{msg}</p>}
        </form>
      </div>
    </section>
  );
}

