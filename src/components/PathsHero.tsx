"use client";
import { useEffect, useRef } from "react";

// Hero animation: a fan of simulated wealth paths drawn as dot trails,
// growing from left to right, with a target line most of them clear.

export default function PathsHero() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const mono = getComputedStyle(document.body).getPropertyValue("--font-jetbrains").trim() || "ui-monospace, monospace";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0, raf = 0;
    const start = performance.now();

    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const gauss = () => { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
    const STEPS = 120, N = 70;
    const paths: number[][] = [];
    for (let i = 0; i < N; i++) {
      const p = [1];
      let v = 1;
      for (let s = 1; s <= STEPS; s++) {
        v = v * Math.exp(0.0085 + 0.045 * gauss()) + 0.06;
        p.push(v);
      }
      paths.push(p);
    }
    const finals = paths.map((p) => p[STEPS]).sort((a, b) => a - b);
    const maxV = finals[Math.floor(N * 0.97)];
    const target = finals[Math.floor(N * 0.2)];
    const median = paths.map((_, s) => { const col = paths.map((p) => p[s]).sort((a, b) => a - b); return col[Math.floor(N / 2)]; });

    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = (now: number) => {
      const t = reduce ? 1 : Math.min(1, ((now - start) / 1000) / 4.5);
      const shown = Math.max(2, Math.floor(STEPS * (1 - Math.pow(1 - t, 2))));
      const L = w * 0.06, R = w * 0.94, T = h * 0.1, B = h * 0.9;
      const X = (s: number) => L + (s / STEPS) * (R - L);
      const Yv = (v: number) => B - (Math.log(v) / Math.log(maxV)) * (B - T);
      ctx.clearRect(0, 0, w, h);
      // grid
      ctx.strokeStyle = "rgba(255,255,255,0.05)"; ctx.lineWidth = 1;
      for (let i = 0; i <= 6; i++) { const y = T + ((B - T) * i) / 6; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
      for (let i = 0; i <= 10; i++) { const x = L + ((R - L) * i) / 10; ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, B); ctx.stroke(); }
      // paths as dots
      for (let i = 0; i < N; i++) {
        const p = paths[i];
        const hit = p[STEPS] >= target;
        for (let s = 0; s <= shown; s += 2) {
          const fade = 0.15 + 0.55 * (s / STEPS);
          ctx.fillStyle = hit ? `rgba(241,244,244,${fade * 0.55})` : `rgba(227,163,59,${fade * 0.7})`;
          ctx.fillRect(X(s), Yv(Math.max(1, p[s])), 1.6, 1.6);
        }
        if (shown >= STEPS - 1) {
          ctx.fillStyle = hit ? "rgba(76,201,194,0.95)" : "rgba(227,163,59,0.95)";
          ctx.beginPath(); ctx.arc(X(STEPS), Yv(p[STEPS]), 2.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      // median
      ctx.strokeStyle = "#4cc9c2"; ctx.lineWidth = 2; ctx.beginPath();
      for (let s = 0; s <= shown; s++) { const x = X(s), y = Yv(median[s]); if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
      // target
      ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(241,244,244,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(L, Yv(target)); ctx.lineTo(R, Yv(target)); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `500 10px ${mono}`; ctx.fillStyle = "rgba(162,170,173,0.9)";
      ctx.textAlign = "left"; ctx.fillText("GOAL", L + 4, Yv(target) - 6);
      ctx.fillText("TODAY", L, B + 16);
      ctx.textAlign = "right"; ctx.fillText("GOAL DATE", R, B + 16);
      ctx.fillStyle = "#4cc9c2"; ctx.fillText("MEDIAN PATH", X(shown) - 6, Yv(median[shown]) - 10);
      if (shown >= STEPS - 1) {
        ctx.fillStyle = "rgba(241,244,244,0.9)";
        ctx.fillText(`${Math.round((finals.filter((v) => v >= target).length / N) * 100)}% OF PATHS REACH THE GOAL`, R, T - 8);
      }
      if (t < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => { resize(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); });
    ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return <canvas ref={ref} className="h-full w-full" aria-label="Animated fan of simulated investment paths, most of which reach the goal line" />;
}
