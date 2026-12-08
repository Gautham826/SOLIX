"use client";
import { useEffect, useState } from "react";

/**
 * Decorative sky behind the top of every app page, matching the landing page.
 * Follows the real local time: dawn, day, sunset or night, with a sun or moon,
 * clouds or stars, and a faint skyline that fades into the page background.
 * Rendered only after mount so server and client HTML always match.
 */

const STARS = Array.from({ length: 40 }, (_, i) => {
  const a = (i * 9301 + 49297) % 233280;
  const b = (a * 9301 + 49297) % 233280;
  return { x: (a / 233280) * 100, y: (b / 233280) * 60, s: 1 + (i % 3) * 0.6, d: (i % 7) * 0.5 };
});
const SKYLINE: [number, number, number][] = [
  [0, 80, 60], [85, 55, 95], [145, 90, 70], [240, 50, 110], [295, 100, 75], [400, 60, 100], [465, 85, 65], [555, 55, 115],
  [615, 110, 80], [730, 60, 105], [795, 90, 70], [890, 50, 120], [945, 100, 85], [1050, 70, 100], [1125, 85, 70],
  [1215, 60, 110], [1280, 95, 80], [1380, 60, 95],
];

function skyFor(h: number) {
  if (h < 5 || h >= 20) return { top: "#020d27", mid: "#06122c", label: "Night", sun: false };
  if (h < 7) return { top: "#2a2350", mid: "#6b3f5e", label: "Sunrise", sun: true };
  if (h < 10) return { top: "#16407f", mid: "#2b5fae", label: "Morning", sun: true };
  if (h < 16) return { top: "#123f93", mid: "#1d55b8", label: "Peak sun", sun: true };
  if (h < 18) return { top: "#1f3a7a", mid: "#8a5236", label: "Evening", sun: true };
  return { top: "#2b2550", mid: "#6b3f5e", label: "Sunset", sun: false };
}

export default function SkyBand() {
  const [hour, setHour] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setHour(new Date().getHours() + new Date().getMinutes() / 60);
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (hour === null) return null;
  const h = Math.floor(hour);
  const sky = skyFor(h);
  const t = Math.min(1, Math.max(0, (hour - 6) / 12));
  const night = !sky.sun;

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[380px] overflow-hidden" aria-hidden>
      <div className="absolute inset-0 transition-[background] duration-1000"
        style={{ background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.mid} 45%, var(--sx-background) 100%)` }} />

      {night ? (
        <>
          {STARS.map((s, i) => (
            <span key={i} className="hero-twinkle absolute rounded-full bg-white"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
          ))}
          <div className="absolute right-[10%] top-[70px] h-12 w-12 rounded-full bg-[#f4f1e6] opacity-90 shadow-[0_0_50px_16px_rgba(244,241,230,0.18)]" />
        </>
      ) : (
        <>
          <div className="absolute transition-all duration-1000" style={{ left: `${10 + t * 80}%`, top: `${150 - Math.sin(t * Math.PI) * 110}px` }}>
            <div className="absolute -left-[110px] -top-[110px] h-[220px] w-[220px] rounded-full"
              style={{ background: "radial-gradient(circle, rgba(255,214,102,0.35) 0%, rgba(255,200,80,0.08) 50%, transparent 70%)" }} />
            <div className="hero-spin absolute -left-[60px] -top-[60px] h-[120px] w-[120px] rounded-full opacity-40"
              style={{ background: "repeating-conic-gradient(rgba(255,236,170,0.6) 0deg 6deg, transparent 6deg 22deg)", WebkitMaskImage: "radial-gradient(circle, transparent 38%, #000 40%, transparent 70%)", maskImage: "radial-gradient(circle, transparent 38%, #000 40%, transparent 70%)" }} />
            <div className="absolute -left-7 -top-7 h-14 w-14 rounded-full shadow-[0_0_60px_20px_rgba(254,195,0,0.35)]"
              style={{ background: "radial-gradient(circle at 40% 40%, #fffbe6, #ffe066 45%, #fec300)" }} />
          </div>
          {[{ top: 40, dur: 120, delay: -30, sc: 0.9 }, { top: 110, dur: 90, delay: -70, sc: 0.7 }].map((c, i) => (
            <div key={i} className="hero-drift absolute left-0 opacity-25" style={{ top: c.top, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
              <div className="relative h-14 w-44" style={{ transform: `scale(${c.sc})` }}>
                <span className="absolute bottom-0 left-0 h-9 w-44 rounded-full bg-white" />
                <span className="absolute bottom-4 left-8 h-12 w-16 rounded-full bg-white" />
                <span className="absolute bottom-3 left-20 h-14 w-14 rounded-full bg-white" />
              </div>
            </div>
          ))}
        </>
      )}

      <svg className="absolute bottom-[60px] left-0 h-[120px] w-full opacity-30" viewBox="0 0 1440 120" preserveAspectRatio="none">
        {SKYLINE.map(([x, w, hh], i) => (
          <rect key={i} x={x} y={120 - hh} width={w} height={hh} fill="#020d27" />
        ))}
      </svg>

      <div className="absolute right-6 top-[84px] hidden items-center gap-2 rounded-full border border-white/15 bg-black/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur md:flex">
        <span className={`h-2 w-2 rounded-full ${night ? "bg-[#adc6ff]" : "bg-[#fec300]"}`} />
        {sky.label}
      </div>
    </div>
  );
}
