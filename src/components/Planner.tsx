"use client";
import { useDeferredValue, useMemo, useState } from "react";
import {
  DEFAULT_ASSUMPTIONS, GOAL_TYPES, PRIORITY_LABEL, RISK_TILT, allocateBudget, allocation, analyseGoal, fan, inr, invested, pct, requiredAt,
  simulateMarket, successProb, type Assumptions, type Goal, type GoalType, type PriorityLevel, type Risk,
} from "@/lib/plan";
import FanChart, { type FanRow } from "./FanChart";

type Persona = { name: string; blurb: string; budget: number; stepUp: number; goals: Goal[] };

const PERSONAS: Persona[] = [
  {
    name: "First job, 26", blurb: "Starting out: travel, a car, a house and retirement", budget: 45000, stepUp: 0.1,
    goals: [
      { id: "g1", type: "retirement", name: "Retirement", cost: 50000, years: 32, retireYears: 25, saved: 50000, priority: "essential" },
      { id: "g2", type: "emergency", name: "Emergency fund", cost: 300000, years: 2, saved: 50000, priority: "essential" },
      { id: "g3", type: "house", name: "House down payment", cost: 2500000, years: 7, saved: 0, priority: "important" },
      { id: "g4", type: "car", name: "Car", cost: 900000, years: 4, saved: 0, priority: "nice" },
      { id: "g5", type: "travel", name: "Europe trip", cost: 350000, years: 2, saved: 0, priority: "nice" },
    ],
  },
  {
    name: "Young family, 34", blurb: "Two incomes, one kid, a home loan", budget: 60000, stepUp: 0.08,
    goals: [
      { id: "g1", type: "education", name: "Child's college", cost: 2500000, years: 14, saved: 300000, priority: "essential" },
      { id: "g2", type: "retirement", name: "Retirement", cost: 80000, years: 24, retireYears: 25, saved: 1500000, priority: "essential" },
      { id: "g3", type: "wedding", name: "Child's wedding", cost: 2000000, years: 22, saved: 0, priority: "important" },
      { id: "g4", type: "car", name: "Car upgrade", cost: 1500000, years: 5, saved: 200000, priority: "nice" },
    ],
  },
  {
    name: "Mid-career, 45", blurb: "Peak earning years, retirement in focus", budget: 100000, stepUp: 0.05,
    goals: [
      { id: "g1", type: "retirement", name: "Retirement", cost: 120000, years: 13, retireYears: 27, saved: 9000000, priority: "essential" },
      { id: "g2", type: "education", name: "Masters abroad", cost: 6000000, years: 4, saved: 2500000, priority: "essential" },
      { id: "g3", type: "house", name: "Retirement home", cost: 8000000, years: 12, saved: 1000000, priority: "nice" },
    ],
  },
];

let nextId = 100;
const START = new Date().getFullYear();

export default function Planner() {
  const [goals, setGoals] = useState<Goal[]>(PERSONAS[0].goals);
  const [budget, setBudget] = useState(PERSONAS[0].budget);
  const [stepUp, setStepUp] = useState(PERSONAS[0].stepUp);
  const [risk, setRisk] = useState<Risk>("balanced");
  const [confidence, setConfidence] = useState(0.8);
  const [assume, setAssume] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  const [selected, setSelected] = useState<string>(PERSONAS[0].goals[0].id);
  const [showAssume, setShowAssume] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const dGoals = useDeferredValue(goals);
  const dAssume = useDeferredValue(assume);
  const dRisk = useDeferredValue(risk);
  const dStep = useDeferredValue(stepUp);

  const horizon = Math.max(1, ...dGoals.map((g) => g.years));
  const market = useMemo(() => simulateMarket(dAssume, Math.ceil(horizon / 5) * 5), [dAssume, horizon]);
  const analyses = useMemo(() => dGoals.filter((g) => g.cost > 0 && g.years > 0).map((g) => analyseGoal(g, market, dAssume, dRisk, dStep)), [dGoals, market, dAssume, dRisk, dStep]);
  const alloc = useMemo(() => allocateBudget(analyses, budget, confidence), [analyses, budget, confidence]);
  const needAll = analyses.reduce((a, g) => a + requiredAt(g, confidence), 0);
  const probs = new Map(analyses.map((g) => [g.goal.id, successProb(g, alloc.sip.get(g.goal.id) ?? 0)]));
  const sel = analyses.find((g) => g.goal.id === selected) ?? analyses[0];
  const selSip = sel ? alloc.sip.get(sel.goal.id) ?? 0 : 0;
  const fanRows: FanRow[] = useMemo(() => {
    if (!sel) return [];
    return fan(sel, selSip).map((r) => {
      let inv = sel.goal.saved;
      for (let mth = 0; mth < Math.min(r.year * 12, sel.months); mth++) inv += selSip * Math.pow(1 + dStep, Math.floor(mth / 12));
      return { ...r, invested: inv };
    });
  }, [sel, selSip, dStep]);

  const update = (id: string, p: Partial<Goal>) => setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const loadPersona = (p: Persona) => { setGoals(p.goals.map((g) => ({ ...g }))); setBudget(p.budget); setStepUp(p.stepUp); setSelected(p.goals[0].id); };
  const addGoal = () => {
    const g: Goal = { id: `g${nextId++}`, type: "custom", name: "New goal", cost: 500000, years: 5, saved: 0, priority: "important" };
    setGoals((gs) => [...gs, g]); setSelected(g.id);
  };
  const essentialsOk = analyses.filter((g) => g.goal.priority === "essential").every((g) => (probs.get(g.goal.id) ?? 0) >= confidence - 0.005);
  const stale = goals !== dGoals || assume !== dAssume;

  return (
    <div className="space-y-6">
      {/* PERSONAS */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mono-label mr-2">Start from</span>
        {PERSONAS.map((p) => (
          <button key={p.name} onClick={() => loadPersona(p)} className="chip" title={p.blurb}>{p.name}</button>
        ))}
        <span className="text-xs text-ink3">or edit the goals below</span>
      </div>

      {/* GOALS */}
      <div className="card p-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-lg font-semibold tracking-tight">Your goals</h3>
          <span className="mono-label">all amounts in today&apos;s ₹</span>
        </div>
        <div className="space-y-3">
          {goals.map((g) => {
            const ga = analyses.find((a) => a.goal.id === g.id);
            return (
              <div key={g.id} className={`grid items-end gap-3 rounded-xl border p-3 transition md:grid-cols-[1.15fr_1.15fr_1fr_0.6fr_1.4fr_1fr_auto] ${selected === g.id ? "border-accent/50 bg-accent/5" : "border-line"}`} onFocus={() => setSelected(g.id)} onClick={() => setSelected(g.id)}>
                <div>
                  <label className="label">Goal</label>
                  <select className="input py-2" value={g.type} onChange={(e) => update(g.id, { type: e.target.value as GoalType, name: GOAL_TYPES[e.target.value as GoalType].label, ...(e.target.value === "retirement" ? { retireYears: g.retireYears ?? 25 } : {}) })}>
                    {(Object.keys(GOAL_TYPES) as GoalType[]).map((t) => <option key={t} value={t}>{GOAL_TYPES[t].label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Name</label>
                  <input className="input py-2" value={g.name} onChange={(e) => update(g.id, { name: e.target.value })} />
                </div>
                <div>
                  <label className="label" title={GOAL_TYPES[g.type].hint}>{g.type === "retirement" ? "Expenses / month" : "Cost today"}</label>
                  <MoneyInput value={g.cost} onChange={(v) => update(g.id, { cost: v })} />
                </div>
                <div>
                  <label className="label">{g.type === "retirement" ? "Retire in" : "In years"}</label>
                  <input type="number" min={1} max={50} className="input py-2 font-mono" value={g.years} onChange={(e) => update(g.id, { years: Math.max(1, Math.min(50, Math.round(+e.target.value) || 1)) })} />
                </div>
                <div>
                  <label className="label">{g.type === "retirement" ? "Lasts (years)" : "Saved so far"}</label>
                  {g.type === "retirement" ? (
                    <div className="flex gap-2">
                      <input type="number" min={5} max={45} className="input w-16 py-2 font-mono" value={g.retireYears ?? 25} onChange={(e) => update(g.id, { retireYears: Math.max(5, Math.min(45, Math.round(+e.target.value) || 25)) })} />
                      <MoneyInput value={g.saved} onChange={(v) => update(g.id, { saved: v })} placeholder="Saved" />
                    </div>
                  ) : (
                    <MoneyInput value={g.saved} onChange={(v) => update(g.id, { saved: v })} />
                  )}
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select className="input py-2" value={g.priority} onChange={(e) => update(g.id, { priority: e.target.value as PriorityLevel })}>
                    {(Object.keys(PRIORITY_LABEL) as PriorityLevel[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-3 pb-2">
                  {ga && <span className="font-mono text-xs whitespace-nowrap text-ink2" title="Future cost (median)">{inr(ga.yearTargetMedian.at(-1)!)}</span>}
                  <button aria-label={`Remove ${g.name}`} className="text-ink3 hover:text-crit" onClick={(e) => { e.stopPropagation(); setGoals((gs) => gs.filter((x) => x.id !== g.id)); }}>×</button>
                </div>
              </div>
            );
          })}
        </div>
        {goals.length < 8 && <button className="btn-outline mt-4 text-xs" onClick={addGoal}>+ Add a goal</button>}
      </div>

      {/* BUDGET & SETTINGS */}
      <div className="card grid gap-6 p-6 lg:grid-cols-4">
        <div>
          <label className="label">Monthly investing budget</label>
          <MoneyInput value={budget} onChange={setBudget} big />
          <input type="range" min={0} max={300000} step={1000} value={Math.min(budget, 300000)} onChange={(e) => setBudget(+e.target.value)} className="mt-3 w-full" />
        </div>
        <div>
          <label className="label">Yearly step-up · {Math.round(stepUp * 100)}%</label>
          <input type="range" min={0} max={20} value={Math.round(stepUp * 100)} onChange={(e) => setStepUp(+e.target.value / 100)} className="w-full" />
          <p className="mt-1 text-xs text-ink3">Raise every SIP by this much each year, as your salary grows.</p>
        </div>
        <div>
          <label className="label">Risk style</label>
          <div className="flex overflow-hidden rounded-full border border-line2">
            {(Object.keys(RISK_TILT) as Risk[]).map((r) => (
              <button key={r} onClick={() => setRisk(r)} className={`flex-1 px-2 py-1.5 text-xs transition ${risk === r ? "bg-accent text-bg" : "text-ink2 hover:text-ink"}`}>{RISK_TILT[r].label}</button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink3">{RISK_TILT[risk].blurb}</p>
        </div>
        <div>
          <label className="label">Plan for · {Math.round(confidence * 100)}% confidence</label>
          <input type="range" min={50} max={95} step={5} value={Math.round(confidence * 100)} onChange={(e) => setConfidence(+e.target.value / 100)} className="w-full" />
          <p className="mt-1 text-xs text-ink3">Goal is reached in this share of simulated futures.</p>
        </div>
      </div>

      {/* HEADLINE */}
      <div className={`grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3 transition-opacity ${stale ? "opacity-60" : ""}`}>
        <div className="bg-bg2 p-6">
          <div className="mono-label">You need</div>
          <div className="headline mt-2 font-mono text-[34px]">{inr(needAll, false)}<span className="text-base text-ink3">/mo</span></div>
          <p className="mt-1 text-xs text-ink2">to fund every goal at {pct(confidence)} confidence, rising {Math.round(stepUp * 100)}% a year</p>
        </div>
        <div className="bg-bg2 p-6">
          <div className="mono-label">You invest</div>
          <div className="headline mt-2 font-mono text-[34px]">{inr(budget, false)}<span className="text-base text-ink3">/mo</span></div>
          <p className={`mt-1 text-xs ${budget >= needAll ? "text-ok" : "text-warn"}`}>
            {budget >= needAll ? `✓ Covers everything, ${inr(budget - needAll, false)}/mo spare` : `${inr(needAll - budget, false)}/mo short of funding every goal`}
          </p>
        </div>
        <div className="bg-bg2 p-6">
          <div className="mono-label">Verdict</div>
          <div className="mt-2 text-xl font-semibold tracking-tight">
            {budget >= needAll ? "On track for every goal" : essentialsOk ? "Essentials covered" : "Essentials at risk"}
          </div>
          <p className="mt-1 text-xs text-ink2">
            {budget >= needAll ? "Consider a higher confidence level or an earlier date." : essentialsOk ? "The shortfall falls on lower-priority goals. Delay them, trim them or raise the step-up." : "Raise the budget or step-up, push dates back, or lower the goal amounts."}
          </p>
        </div>
      </div>

      {/* GOAL RESULTS */}
      <div className="card p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold tracking-tight">Goal by goal</h3>
          <p className="text-xs text-ink3">Your budget goes to essential goals first, then important, then nice-to-have, nearest date first. Click a goal to see its range of outcomes.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="mono-label">
                {["Goal", "When", "Cost then (median)", `SIP for ${pct(confidence)}`, "Your SIP", "Chance", "Mix today"].map((h) => (
                  <th key={h} className="border-b border-line py-2 pr-4 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {alloc.order.map((id) => {
                const ga = analyses.find((a) => a.goal.id === id)!;
                const need = requiredAt(ga, confidence), give = alloc.sip.get(id) ?? 0, pr = probs.get(id) ?? 0;
                const mix = allocation(ga.goal.years, risk);
                return (
                  <tr key={id} onClick={() => setSelected(id)} className={`cursor-pointer border-b border-line/60 hover:bg-white/5 ${sel?.goal.id === id ? "bg-white/5" : ""}`}>
                    <td className="py-3 pr-4">
                      <div className="font-medium">{ga.goal.name}</div>
                      <div className="text-xs text-ink3">{PRIORITY_LABEL[ga.goal.priority]} · <span className="deva">{GOAL_TYPES[ga.goal.type].hi}</span></div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink2">{START + ga.goal.years}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink">{inr(ga.yearTargetMedian.at(-1)!)}<div className="text-ink3">{inr(ga.todayValue)} today</div></td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink2">{inr(need, false)}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink">{inr(give, false)}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-line"><div className={`h-1.5 rounded-full ${pr >= confidence - 0.005 ? "bg-ok" : pr >= 0.5 ? "bg-warn" : "bg-crit"}`} style={{ width: `${pr * 100}%` }} /></div>
                        <span className="font-mono text-xs text-ink">{pct(pr)}</span>
                      </div>
                    </td>
                    <td className="py-3 font-mono text-[11px] text-ink3">{Math.round(mix.equity * 100)} eq · {Math.round(mix.debt * 100)} debt · {Math.round(mix.gold * 100)} gold</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {analyses.length === 0 && <p className="py-6 text-center text-sm text-ink3">Add a goal above, or start from a profile, to see your plan.</p>}
        {analyses.length > 0 && alloc.surplus > 0 && <p className="mt-3 text-xs text-ok">✓ {inr(alloc.surplus, false)}/mo is left after funding every goal.</p>}
      </div>

      {/* FAN */}
      {sel && fanRows.length > 1 && (
        <div className="card p-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold tracking-tight">{sel.goal.name}: 1,500 possible futures</h3>
              <p className="text-xs text-ink3">
                Shaded bands = middle 50% and 80% of simulated outcomes with {inr(selSip, false)}/mo{stepUp ? ` stepping up ${Math.round(stepUp * 100)}%/yr` : ""}. Dashed white = what the goal will cost by then. Chance of making it: <span className="font-mono text-ink">{pct(probs.get(sel.goal.id) ?? 0)}</span>.
              </p>
            </div>
            <div className="flex gap-4 text-xs text-ink2">
              <span className="inline-flex items-center gap-1.5"><span className="h-[2px] w-4 bg-accent" />Median</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-accent/30" />Range</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dashed border-ink" />Goal</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0 w-4 border-t border-dotted border-ink3" />Invested</span>
            </div>
          </div>
          <FanChart rows={fanRows} startYear={START} />
          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
            {[
              ["You put in", inr(invested(sel, selSip, dStep))],
              ["Median at goal", inr(fanRows.at(-1)!.p50)],
              ["Bad case (P10)", inr(fanRows.at(-1)!.p10)],
              ["Goal costs then", inr(fanRows.at(-1)!.target)],
            ].map(([k, v]) => (
              <div key={k} className="bg-bg2 p-4"><div className="mono-label">{k}</div><div className="mt-1 font-mono text-lg">{v}</div></div>
            ))}
          </div>
          <button className="btn-outline mt-4 text-xs" onClick={() => setShowTable((v) => !v)}>{showTable ? "Hide" : "Show"} year-by-year table</button>
          {showTable && (
            <div className="mt-3 max-h-80 overflow-auto">
              <table className="w-full border-collapse text-left font-mono text-xs">
                <thead className="sticky top-0 bg-bg2"><tr className="text-ink3">{["Year", "Invested", "P10", "Median", "P90", "Goal cost"].map((h) => <th key={h} className="border-b border-line py-2 pr-4 font-normal">{h}</th>)}</tr></thead>
                <tbody>
                  {fanRows.map((r) => (
                    <tr key={r.year} className="hover:bg-white/5">
                      <td className="py-1 pr-4 text-ink3">{START + r.year}</td>
                      <td className="py-1 pr-4 text-ink2">{inr(r.invested)}</td>
                      <td className="py-1 pr-4 text-ink2">{inr(r.p10)}</td>
                      <td className="py-1 pr-4 text-ink">{inr(r.p50)}</td>
                      <td className="py-1 pr-4 text-ink2">{inr(r.p90)}</td>
                      <td className="py-1 pr-4 text-ink2">{inr(r.target)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ASSUMPTIONS */}
      <div className="card p-6">
        <button className="flex w-full items-center justify-between text-left" onClick={() => setShowAssume((v) => !v)}>
          <span>
            <span className="text-lg font-semibold tracking-tight">Assumptions</span>
            <span className="ml-3 text-xs text-ink3">long-run, pre-tax, illustrative. Change them and every number updates.</span>
          </span>
          <span className="text-accent">{showAssume ? "−" : "+"}</span>
        </button>
        {showAssume && (
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {(["equity", "debt", "gold"] as const).map((k) => (
              <div key={k} className="rounded-xl border border-line p-4">
                <div className="mono-label mb-3">{k === "equity" ? "Indian equity" : k === "debt" ? "Debt / FD" : "Gold"}</div>
                <Slider label="Expected return" value={assume[k].ret} min={0.02} max={0.18} onChange={(v) => setAssume((a) => ({ ...a, [k]: { ...a[k], ret: v } }))} />
                <Slider label="Volatility" value={assume[k].vol} min={0.005} max={0.3} onChange={(v) => setAssume((a) => ({ ...a, [k]: { ...a[k], vol: v } }))} />
              </div>
            ))}
            <div className="rounded-xl border border-line p-4">
              <div className="mono-label mb-3">Inflation</div>
              <Slider label="Average" value={assume.inflation} min={0.02} max={0.1} onChange={(v) => setAssume((a) => ({ ...a, inflation: v }))} />
              <Slider label="Year-to-year swing" value={assume.inflationVol} min={0} max={0.03} onChange={(v) => setAssume((a) => ({ ...a, inflationVol: v }))} />
            </div>
            <div className="rounded-xl border border-line p-4">
              <div className="mono-label mb-3">Retirement</div>
              <Slider label="Real return after retiring" value={assume.postRetReal} min={0} max={0.04} onChange={(v) => setAssume((a) => ({ ...a, postRetReal: v }))} />
              <p className="text-xs text-ink3">Corpus must pay inflation-rising expenses for the whole retirement.</p>
            </div>
            <div className="rounded-xl border border-line p-4 text-xs leading-relaxed text-ink3">
              Education costs grow ~3.5% faster than inflation, houses and weddings ~1% faster, cars ~1% slower. Each goal&apos;s mix glides from equity to debt as it nears.
              <button className="mt-3 block text-accent hover:underline" onClick={() => setAssume(DEFAULT_ASSUMPTIONS)}>Reset assumptions</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MoneyInput({ value, onChange, big = false, placeholder }: { value: number; onChange: (v: number) => void; big?: boolean; placeholder?: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="relative">
      <span className={`pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink3 ${big ? "text-lg" : "text-sm"}`}>₹</span>
      <input
        inputMode="numeric"
        placeholder={placeholder}
        className={`input font-mono ${big ? "py-2.5 text-lg" : "py-2"}`}
        style={{ paddingLeft: big ? 30 : 26 }}
        value={text ?? value.toLocaleString("en-IN")}
        onFocus={() => setText(String(value))}
        onBlur={() => setText(null)}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9]/g, "");
          setText(raw);
          onChange(Math.min(1e10, Number(raw) || 0));
        }}
      />
    </div>
  );
}

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs"><span className="text-ink2">{label}</span><span className="font-mono text-ink">{(value * 100).toFixed(1)}%</span></div>
      <input type="range" min={min * 1000} max={max * 1000} value={Math.round(value * 1000)} onChange={(e) => onChange(+e.target.value / 1000)} className="w-full" />
    </div>
  );
}
