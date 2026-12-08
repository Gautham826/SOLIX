"use client";
import { useEffect, useRef } from "react";

/** Rotating glowing grid with drifting gold particles (lightweight canvas version of the 3D hero). */
export default function HeroParticles({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pts = Array.from({ length: 200 }, () => ({
      x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1,
    }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let a = 0;

    const draw = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.55;
      a += 0.0015;

      // Grid
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a * 0.35);
      const n = 20, size = R * 2;
      for (let i = 0; i <= n; i++) {
        const o = -R + (size / n) * i;
        const centre = i === n / 2;
        ctx.strokeStyle = centre ? "rgba(59,130,246,0.55)" : "rgba(30,58,138,0.45)";
        ctx.lineWidth = centre ? 1.4 : 1;
        ctx.beginPath(); ctx.moveTo(o, -R); ctx.lineTo(o, R); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-R, o); ctx.lineTo(R, o); ctx.stroke();
      }
      ctx.restore();

      // Particles (rotated around Y and X, simple perspective)
      const cy1 = Math.cos(a), sy1 = Math.sin(a), cx1 = Math.cos(a * 0.5), sx1 = Math.sin(a * 0.5);
      for (const p of pts) {
        let x = p.x * cy1 - p.z * sy1;
        let z = p.x * sy1 + p.z * cy1;
        const y = p.y * cx1 - z * sx1;
        z = p.y * sx1 + z * cx1;
        const s = 1.6 / (2.4 - z);
        x = cx + x * R * s; const py = cy + y * R * s;
        ctx.fillStyle = `rgba(255,196,0,${0.35 + (z + 1) * 0.3})`;
        ctx.beginPath(); ctx.arc(x, py, 1.1 + (z + 1) * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} aria-hidden className={`h-full w-full ${className}`} />;
}
