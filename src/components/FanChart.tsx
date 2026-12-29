"use client";
import { useRef, useState } from "react";
import { inr } from "@/lib/plan";

export type FanRow = { year: number; p10: number; p25: number; p50: number; p75: number; p90: number; target: number; invested: number };

function niceTicks(max: number, count = 5) {
  const step0 = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(step0 || 1)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => max / s <= count) ?? step0;
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-6; v += step) out.push(v);
  return out;
}

/** Fan chart: P10–P90 and P25–P75 bands of simulated corpus, median line, money invested, and the goal target. */
export default function FanChart({ rows, startYear }: { rows: FanRow[]; startYear: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 860, H = 320, m = { t: 16, r: 96, b: 34, l: 70 };
  const n = rows.length;
  const yMax = Math.max(...rows.map((r) => Math.max(r.p90, r.target))) * 1.06;
  const ticks = niceTicks(yMax);
  const top = Math.max(yMax, ticks[ticks.length - 1]);
  const x = (i: number) => m.l + (i / Math.max(1, n - 1)) * (W - m.l - m.r);
  const y = (v: number) => m.t + (1 - v / top) * (H - m.t - m.b);
  const line = (k: keyof FanRow) => rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r[k] as number).toFixed(1)}`).join("");
  const band = (lo: keyof FanRow, hi: keyof FanRow) =>
    rows.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r[hi] as number).toFixed(1)}`).join("") +
    [...rows].reverse().map((r, j) => `L${x(n - 1 - j).toFixed(1)},${y(r[lo] as number).toFixed(1)}`).join("") + "Z";
  const last = rows[n - 1];
  const step = Math.max(1, Math.ceil(n / 10));

  const ends = [
    { label: "Optimistic (P90)", v: last.p90, cls: "fill-ink3" },
    { label: "Median", v: last.p50, cls: "fill-accent" },
    { label: "Pessimistic (P10)", v: last.p10, cls: "fill-ink3" },
    { label: "Goal", v: last.target, cls: "fill-ink" },
    { label: "Invested", v: last.invested, cls: "fill-ink3" },
  ].map((e) => ({ ...e, yy: y(e.v) })).sort((a, b) => a.yy - b.yy);
  for (let i = 1; i < ends.length; i++) if (ends[i].yy - ends[i - 1].yy < 13) ends[i].yy = ends[i - 1].yy + 13;

  const onMove = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - m.l) / (W - m.l - m.r)) * (n - 1));
    setHover(i >= 0 && i < n ? i : null);
  };
  const h = hover !== null ? rows[hover] : null;

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Simulated corpus range over time against the goal">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="#212628" />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-ink3 font-mono text-[10px]">{inr(t)}</text>
          </g>
        ))}
        {rows.map((r, i) => (i % step === 0 || i === n - 1 ? (
          <text key={i} x={x(i)} y={H - m.b + 16} textAnchor="middle" className="fill-ink3 font-mono text-[10px]">{startYear + r.year}</text>
        ) : null))}
        <path d={band("p10", "p90")} fill="#4cc9c2" opacity={0.12} />
        <path d={band("p25", "p75")} fill="#4cc9c2" opacity={0.2} />
        <path d={line("invested")} fill="none" stroke="#646d70" strokeWidth={1.5} strokeDasharray="2 3" />
        <path d={line("target")} fill="none" stroke="#f1f4f4" strokeWidth={1.5} strokeDasharray="6 4" />
        <path d={line("p50")} fill="none" stroke="#4cc9c2" strokeWidth={2} />
        <circle cx={x(n - 1)} cy={y(last.target)} r={5} fill="#f1f4f4" stroke="#0f1112" strokeWidth={2} />
        {ends.map((e) => (
          <text key={e.label} x={W - m.r + 8} y={e.yy} dy="0.32em" className={`${e.cls} text-[10.5px]`}>{e.label}</text>
        ))}
        <text x={W - m.r} y={m.t + 2} textAnchor="end" className="fill-ink3 font-mono text-[10px] tracking-widest">SIMULATED</text>
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} stroke="#646d70" />
            <circle cx={x(hover)} cy={y(h.p50)} r={4} fill="#4cc9c2" stroke="#0f1112" strokeWidth={2} />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-48 rounded-lg border border-line2 bg-bg3/95 px-3 py-2 text-xs shadow-xl backdrop-blur" style={{ left: `${Math.min(62, (x(hover) / W) * 100 + 2)}%` }}>
          <div className="mono-label mb-1">{startYear + h.year} · year {h.year}</div>
          {[["Optimistic (P90)", h.p90], ["Median", h.p50], ["Pessimistic (P10)", h.p10], ["Goal cost then", h.target], ["You've invested", h.invested]].map(([k, v]) => (
            <div key={k as string} className="flex justify-between gap-4"><span className="text-ink2">{k}</span><span className="font-mono text-ink">{inr(v as number)}</span></div>
          ))}
        </div>
      )}
    </div>
  );
}
