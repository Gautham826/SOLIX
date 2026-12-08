"use client";
/**
 * "Living rooftop" scene for the dashboard: sun -> rooftop panels -> home / battery / grid.
 * Particle counts follow the real kWh values, the sky follows the local hour.
 */
import { useEffect, useState } from "react";

type Props = {
  solar: number;      // kWh generated
  home: number;       // kWh used directly from solar
  battery: number;    // kWh planned into the battery (next 24h)
  exported: number;   // kWh sold
  imported: number;   // kWh bought from the grid
  socPct: number;     // battery state of charge, 0-100
};

const PATHS = {
  sun: "M150 92 C 260 110, 330 150, 410 196",
  battery: "M560 226 C 650 232, 720 252, 770 284",
  grid: "M600 206 C 720 170, 820 150, 905 168",
  import: "M905 200 C 820 250, 700 300, 600 300",
};

function Particles({ path, n, color, dur }: { path: string; n: number; color: string; dur: number }) {
  if (n <= 0) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} r="4" fill={color} opacity="0.95">
          <animateMotion dur={`${dur}s`} repeatCount="indefinite" begin={`${(i * dur) / n}s`} path={path} />
        </circle>
      ))}
    </>
  );
}

function Pill({ x, y, label, value, color }: { x: number; y: number; label: string; value: string; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" rx="14" width="150" height="50" fill="rgba(6,18,44,0.78)" stroke={color} strokeOpacity="0.5" />
      <text x="14" y="20" fontSize="11" fill="#c2c6d6" letterSpacing="1">{label.toUpperCase()}</text>
      <text x="14" y="40" fontSize="17" fontWeight="600" fill={color}>{value}</text>
    </g>
  );
}

const dots = (kwh: number) => (kwh > 0 ? Math.min(7, Math.max(2, Math.round(kwh / 3))) : 0);

export default function EnergyFlowScene({ solar, home, battery, exported, imported, socPct }: Props) {
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => setHour(new Date().getHours()), []);
  const h = hour ?? 12;
  const night = h < 6 || h >= 19;
  const sky = night ? ["#020818", "#0b1d45"] : h < 9 || h >= 17 ? ["#1d3a7a", "#f5a623"] : ["#1e5bd8", "#9cc4ff"];
  const soc = Math.max(0, Math.min(100, socPct));

  return (
    <svg viewBox="0 0 1000 380" className="h-full w-full" role="img" aria-label="Energy flow from solar panels to home, battery and grid">
      <defs>
        <linearGradient id="efSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky[0]} />
          <stop offset="100%" stopColor={sky[1]} stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id="efSun">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="60%" stopColor="#fec300" />
          <stop offset="100%" stopColor="#fec300" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="efPanel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4d8eff" />
          <stop offset="100%" stopColor="#0b2a6b" />
        </linearGradient>
      </defs>

      <rect width="1000" height="380" rx="24" fill="url(#efSky)" />
      {night && Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 97) % 1000} cy={(i * 53) % 200} r={i % 3 ? 1 : 1.6} fill="#fff" opacity={0.3 + (i % 5) / 8}>
          <animate attributeName="opacity" values="0.2;0.9;0.2" dur={`${2 + (i % 4)}s`} repeatCount="indefinite" />
        </circle>
      ))}

      {/* Sun or moon */}
      {night ? (
        <g><circle cx="120" cy="80" r="30" fill="#e8e6dc" /><circle cx="110" cy="72" r="5" fill="#cfccbf" /><circle cx="130" cy="90" r="3" fill="#cfccbf" /></g>
      ) : (
        <g>
          <circle cx="120" cy="80" r="70" fill="url(#efSun)">
            <animate attributeName="r" values="64;74;64" dur="5s" repeatCount="indefinite" />
          </circle>
          <circle cx="120" cy="80" r="30" fill="#fec300" />
        </g>
      )}

      {/* Ground */}
      <path d="M0 330 Q 500 300 1000 330 L1000 380 L0 380 Z" fill="#06122c" opacity="0.9" />

      {/* Flow lines */}
      <g fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10" opacity="0.55">
        <path d={PATHS.sun} stroke="#fec300" />
        <path d={PATHS.battery} stroke="#4ae176" />
        <path d={PATHS.grid} stroke="#4ae176" />
        <path d={PATHS.import} stroke="#adc6ff" />
      </g>
      <Particles path={PATHS.sun} n={night ? 0 : dots(solar)} color="#fec300" dur={2.2} />
      <Particles path={PATHS.battery} n={dots(battery)} color="#4ae176" dur={2.6} />
      <Particles path={PATHS.grid} n={dots(exported)} color="#4ae176" dur={3} />
      <Particles path={PATHS.import} n={dots(imported)} color="#adc6ff" dur={3.2} />

      {/* House with rooftop panels */}
      <g>
        <rect x="430" y="230" width="170" height="100" rx="6" fill="#13254d" stroke="#2d3954" />
        <path d="M410 236 L515 168 L620 236 Z" fill="#1b3163" stroke="#2d3954" />
        <g transform="translate(442 182) skewY(-33)">
          {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => (
            <rect key={`${r}-${c}`} x={c * 17} y={r * 11 + 40} width="15" height="9" rx="1.5" fill="url(#efPanel)" stroke="#adc6ff" strokeOpacity="0.4" strokeWidth="0.6" />
          )))}
        </g>
        <rect x="470" y="262" width="34" height="34" rx="3" fill={night ? "#fec300" : "#adc6ff"} opacity={night ? 0.9 : 0.35} />
        <rect x="528" y="270" width="30" height="60" rx="3" fill="#0b1a3a" />
      </g>

      {/* Battery */}
      <g transform="translate(770 250)">
        <rect x="0" y="0" width="48" height="74" rx="8" fill="#0b1a3a" stroke="#4ae176" strokeOpacity="0.7" strokeWidth="2" />
        <rect x="16" y="-7" width="16" height="8" rx="2" fill="#4ae176" opacity="0.7" />
        <rect x="5" y={5 + 64 * (1 - soc / 100)} width="38" height={64 * (soc / 100)} rx="4" fill="#4ae176" opacity="0.85" />
        <text x="24" y="40" textAnchor="middle" fontSize="13" fontWeight="600" fill={soc > 55 ? "#06122c" : "#e6ecff"}>{Math.round(soc)}%</text>
      </g>

      {/* Grid pylon */}
      <g transform="translate(900 150)" stroke="#adc6ff" strokeWidth="2.5" fill="none" opacity="0.85">
        <path d="M0 180 L18 0 L36 180" /><path d="M-10 30 H46" /><path d="M-4 60 H40" /><path d="M6 110 L30 70 M30 110 L6 70" />
      </g>

      {/* Value pills */}
      <Pill x={175} y={40} label="Solar made" value={`${solar.toFixed(1)} kWh`} color="#fec300" />
      <Pill x={250} y={300} label="Home used" value={`${home.toFixed(1)} kWh`} color="#adc6ff" />
      <Pill x={592} y={322} label="To battery (plan)" value={`${battery.toFixed(1)} kWh`} color="#4ae176" />
      <Pill x={700} y={70} label="Sold to grid" value={`${exported.toFixed(1)} kWh`} color="#4ae176" />
      <Pill x={830} y={318} label="Bought" value={`${imported.toFixed(1)} kWh`} color="#adc6ff" />
    </svg>
  );
}
