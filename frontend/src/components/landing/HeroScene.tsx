"use client";
/**
 * Illustrated hero scene for the landing page: sky, sun/moon, clouds, stars, city skyline with
 * rooftop solar panels, wind turbines and energy particles flowing to the grid.
 * Everything is driven by the hour from the day slider. Positions are deterministic (no Math.random
 * during render) so server and client HTML match.
 */

// Deterministic pseudo-random numbers (same on server and client).
function seeded(n: number, seed = 7) {
  const out: number[] = [];
  let x = seed;
  for (let i = 0; i < n; i++) {
    x = (x * 9301 + 49297) % 233280;
    out.push(x / 233280);
  }
  return out;
}
const R = seeded(240);
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: R[i] * 100, y: R[i + 70] * 55, s: 1 + R[i + 140] * 2, d: R[i + 210 - 70] * 4 }));

// Near skyline: [x, width, height, hasPanels]
const BUILDINGS: [number, number, number, boolean][] = [
  [0, 90, 120, false], [95, 70, 165, true], [170, 110, 95, true], [285, 60, 200, false], [350, 120, 130, true],
  [475, 80, 175, false], [560, 140, 110, true], [705, 70, 150, false], [780, 120, 100, true], [905, 90, 185, false],
  [1000, 130, 120, true], [1135, 75, 160, false], [1215, 110, 105, true], [1330, 110, 140, false],
];
const FAR: [number, number, number][] = [
  [20, 70, 150], [100, 50, 210], [160, 90, 170], [260, 60, 240], [330, 100, 180], [440, 70, 220], [520, 90, 160],
  [620, 60, 230], [690, 110, 190], [810, 70, 250], [890, 90, 175], [990, 60, 215], [1060, 100, 185], [1170, 70, 235],
  [1250, 90, 170], [1350, 90, 205],
];

export default function HeroScene({ hour, surplus, softClouds = false }: { hour: number; surplus: number; softClouds?: boolean }) {
  const night = hour < 6 || hour > 18;
  const dusk = hour === 6 || hour === 18 || hour === 17;
  const day = !night;
  const t = Math.min(1, Math.max(0, (hour - 5) / 14));
  const sunX = 120 + t * 1200;
  const sunY = 600 - Math.sin(t * Math.PI) * 520;
  const cloudOpacity = (night ? 0.18 : hour <= 9 || hour >= 16 ? 0.85 : 0.55) * (softClouds ? 0.3 : 1);
  const flowing = day && surplus > 0.4;
  const windowsLit = night || dusk ? 1 : 0;
  const panelShine = day && !dusk ? 1 : 0.15;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Stars + moon */}
      <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: night ? 1 : 0 }}>
        {STARS.map((s, i) => (
          <span key={i} className="hero-twinkle absolute rounded-full bg-white"
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
        ))}
        <div className="absolute right-[14%] top-[90px] h-16 w-16 rounded-full bg-[#f4f1e6] shadow-[0_0_60px_20px_rgba(244,241,230,0.25)]">
          <span className="absolute left-3 top-4 h-3 w-3 rounded-full bg-[#dcd6c3]" />
          <span className="absolute bottom-4 right-4 h-2 w-2 rounded-full bg-[#dcd6c3]" />
        </div>
      </div>

      {/* Sun path */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1440 760" preserveAspectRatio="none">
        <path d="M 120 600 Q 720 -440 1320 600" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeDasharray="6 10" />
      </svg>

      {/* Sun: halo + rotating rays + core */}
      <div className="absolute transition-all duration-700" style={{ left: `${(sunX / 1440) * 100}%`, top: sunY, opacity: day ? 1 : 0 }}>
        <div className="absolute -left-[160px] -top-[160px] h-[320px] w-[320px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(255,220,120,0.45) 0%, rgba(255,200,80,0.12) 45%, rgba(255,200,80,0) 70%)" }} />
        <div className="hero-spin absolute -left-[95px] -top-[95px] h-[190px] w-[190px] rounded-full opacity-60"
          style={{ background: "repeating-conic-gradient(rgba(255,236,170,0.55) 0deg 6deg, transparent 6deg 22deg)", WebkitMaskImage: "radial-gradient(circle, transparent 38%, #000 40%, transparent 70%)", maskImage: "radial-gradient(circle, transparent 38%, #000 40%, transparent 70%)" }} />
        <div className="absolute -left-[42px] -top-[42px] h-[84px] w-[84px] rounded-full shadow-[0_0_80px_30px_rgba(254,195,0,0.45)]"
          style={{ background: "radial-gradient(circle at 40% 40%, #fffbe6 0%, #ffe066 45%, #fec300 100%)" }} />
      </div>

      {/* Clouds */}
      {[
        { top: 120, scale: 1.2, dur: 95, delay: -10 },
        { top: 200, scale: 0.8, dur: 70, delay: -40 },
        { top: 80, scale: 0.9, dur: 120, delay: -75 },
        { top: 260, scale: 1.4, dur: 110, delay: -20 },
      ].map((c, i) => (
        <div key={i} className="hero-drift absolute left-0 transition-opacity duration-1000"
          style={{ top: c.top, opacity: cloudOpacity, animationDuration: `${c.dur}s`, animationDelay: `${c.delay}s` }}>
          <div style={{ transform: `scale(${c.scale})` }} className="relative h-16 w-48">
            <span className="absolute bottom-0 left-0 h-10 w-48 rounded-full bg-white/90" />
            <span className="absolute bottom-4 left-8 h-14 w-20 rounded-full bg-white/90" />
            <span className="absolute bottom-3 left-24 h-16 w-16 rounded-full bg-white/90" />
          </div>
        </div>
      ))}

      {/* Far skyline */}
      <svg className="absolute bottom-0 left-0 h-[300px] w-full" viewBox="0 0 1440 300" preserveAspectRatio="none">
        {FAR.map(([x, w, h], i) => (
          <rect key={i} x={x} y={300 - h} width={w} height={h} fill={night ? "#0e1b35" : "#2f5fb8"} opacity={night ? 0.9 : 0.35} />
        ))}
      </svg>

      {/* Wind turbines (from the SOLIX deck cover) */}
      {[{ x: "86%", h: 210, s: 1 }, { x: "93%", h: 170, s: 0.8 }].map((w, i) => (
        <div key={i} className="absolute bottom-[110px]" style={{ left: w.x, transform: `scale(${w.s})`, transformOrigin: "bottom center" }}>
          <div className="mx-auto w-[5px] rounded-t bg-white/85" style={{ height: w.h }} />
          <div className="hero-spin-fast absolute left-1/2 h-[120px] w-[120px] -translate-x-1/2 -translate-y-1/2" style={{ top: 0, animationDuration: `${3 + i}s` }}>
            {[0, 120, 240].map((r) => (
              <span key={r} className="absolute left-1/2 top-1/2 h-[58px] w-[6px] origin-top -translate-x-1/2 rounded-full bg-white/90" style={{ transform: `rotate(${r}deg)` }} />
            ))}
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
          </div>
        </div>
      ))}

      {/* Near skyline with lit windows and rooftop solar panels */}
      <svg className="absolute bottom-0 left-0 h-[230px] w-full" viewBox="0 0 1440 230" preserveAspectRatio="none">
        <defs>
          <linearGradient id="panel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4d8eff" />
            <stop offset="55%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0b1f4d" />
          </linearGradient>
        </defs>
        {BUILDINGS.map(([x, w, h, panels], i) => {
          const top = 230 - h;
          const cols = Math.max(2, Math.floor(w / 22));
          const rows = Math.max(2, Math.floor((h - 30) / 26));
          return (
            <g key={i}>
              <rect x={x} y={top} width={w} height={h} fill="#020d27" />
              {Array.from({ length: rows * cols }).map((_, k) => {
                const cx = x + 10 + (k % cols) * ((w - 20) / cols);
                const cy = top + 18 + Math.floor(k / cols) * 26;
                const on = R[(i * 13 + k) % R.length] > 0.45;
                return <rect key={k} x={cx} y={cy} width={8} height={11} rx={1} fill="#fec300" opacity={on ? windowsLit * 0.85 : 0} style={{ transition: "opacity 0.8s" }} />;
              })}
              {panels && (
                <g>
                  {Array.from({ length: Math.floor((w - 16) / 26) }).map((_, k) => (
                    <g key={k} transform={`translate(${x + 8 + k * 26}, ${top - 14}) skewX(-18)`}>
                      <rect width={22} height={12} fill="url(#panel)" stroke="#7fb0ff" strokeWidth={0.6} />
                      <rect width={22} height={12} fill="#ffffff" opacity={panelShine * 0.25} className="hero-shine" style={{ animationDelay: `${k * 0.3}s` }} />
                    </g>
                  ))}
                </g>
              )}
            </g>
          );
        })}
        {/* Grid pylon */}
        <g transform="translate(1385, 60)" stroke="#7fb0ff" strokeWidth={2} fill="none" opacity={0.85}>
          <path d="M0 170 L18 0 L36 170 M5 120 L31 120 M9 80 L27 80 M-14 30 L50 30" />
        </g>
        {/* Energy particles: rooftops → grid, only while there is surplus */}
        {flowing &&
          [[150, 50], [400, 85], [630, 105], [1060, 95]].map(([sx, sy], i) => (
            <g key={i}>
              <path id={`flow${i}`} d={`M ${sx} ${sy} Q ${(sx + 1400) / 2} ${-20 + i * 10} 1403 90`} fill="none" stroke="rgba(74,225,118,0.18)" strokeWidth={1.5} strokeDasharray="4 6" />
              {[0, 1, 2].map((k) => (
                <circle key={k} r={3} fill="#4ae176">
                  <animateMotion dur={`${3 + i * 0.4}s`} begin={`${k * 1.1}s`} repeatCount="indefinite" path={`M ${sx} ${sy} Q ${(sx + 1400) / 2} ${-20 + i * 10} 1403 90`} />
                </circle>
              ))}
            </g>
          ))}
      </svg>
    </div>
  );
}
