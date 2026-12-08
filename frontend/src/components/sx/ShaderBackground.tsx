"use client";
import { useEffect, useRef } from "react";

/** Flowing energy-field background from the design (plain WebGL, no libraries). */
export default function ShaderBackground({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl");
    if (!gl) return;

    const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
    const fs = `precision mediump float;
      uniform float t; uniform vec2 r;
      void main(){
        vec2 uv = gl_FragCoord.xy / r;
        float time = t * 0.5;
        float c = sin(uv.x*10.+time)*.5 + sin(uv.y*15.-time*.8)*.3 + sin((uv.x+uv.y)*20.+time*1.2)*.2;
        vec3 base = vec3(.027,.078,.18);
        vec3 energy = vec3(.23,.51,.96);
        vec3 col = mix(base, energy, c*.15+.1);
        col += sin(uv.y*r.y*1.5)*.02;
        gl_FragColor = vec4(col,1.);
      }`;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const uT = gl.getUniformLocation(prog, "t");
    const uR = gl.getUniformLocation(prog, "r");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const render = (ms: number) => {
      const w = Math.floor(canvas.clientWidth / 2) || 640; // half resolution is plenty for a soft background
      const h = Math.floor(canvas.clientHeight / 2) || 360;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(uT, ms * 0.001);
      gl.uniform2f(uR, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduce) raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 h-full w-full ${className}`} />;
}
