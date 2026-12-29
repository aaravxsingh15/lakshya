// Goal-based investment planner with Monte Carlo market and inflation paths.
//
// Key trick: for one simulated path, the corpus at any month is linear in the
// monthly SIP amount:  corpus = saved × A + SIP × B, where A is the growth of
// ₹1 invested today and B the growth of a ₹1/month step-up SIP. So one pass
// per goal gives the exact SIP needed on every path, and any confidence level
// is just a quantile. No bisection, no re-simulation when the SIP changes.
//
// Assumptions are illustrative long-run figures, not forecasts or advice.

export type GoalType = "retirement" | "education" | "house" | "car" | "wedding" | "travel" | "emergency" | "custom";
export type PriorityLevel = "essential" | "important" | "nice";
export type Risk = "conservative" | "balanced" | "aggressive";

export const GOAL_TYPES: Record<GoalType, { label: string; hi: string; premium: number; hint: string }> = {
  retirement: { label: "Retirement", hi: "सेवानिवृत्ति", premium: 0, hint: "Monthly expenses in today's ₹" },
  education: { label: "Child's education", hi: "शिक्षा", premium: 0.035, hint: "Cost in today's ₹; education inflation runs hotter" },
  house: { label: "House / down payment", hi: "घर", premium: 0.01, hint: "Cost in today's ₹" },
  car: { label: "Car", hi: "गाड़ी", premium: -0.01, hint: "Cost in today's ₹" },
  wedding: { label: "Wedding", hi: "शादी", premium: 0.01, hint: "Cost in today's ₹" },
  travel: { label: "Travel", hi: "यात्रा", premium: 0, hint: "Cost in today's ₹" },
  emergency: { label: "Emergency fund", hi: "आपात निधि", premium: 0, hint: "Target in today's ₹ (6–12 months of expenses)" },
  custom: { label: "Other goal", hi: "लक्ष्य", premium: 0, hint: "Cost in today's ₹" },
};

export const PRIORITY_LABEL: Record<PriorityLevel, string> = { essential: "Essential", important: "Important", nice: "Nice to have" };
const PRIORITY_ORDER: Record<PriorityLevel, number> = { essential: 0, important: 1, nice: 2 };

export type Goal = {
  id: string;
  type: GoalType;
  name: string;
  cost: number; // today's ₹ (monthly expense for retirement)
  years: number; // years until the goal (until retirement)
  retireYears?: number; // years the corpus must last (retirement only)
  saved: number; // already invested for this goal, ₹
  priority: PriorityLevel;
};

export type Assumptions = {
  equity: { ret: number; vol: number };
  debt: { ret: number; vol: number };
  gold: { ret: number; vol: number };
  inflation: number;
  inflationVol: number;
  postRetReal: number; // real return earned during retirement
};

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  equity: { ret: 0.115, vol: 0.18 },
  debt: { ret: 0.07, vol: 0.03 },
  gold: { ret: 0.085, vol: 0.15 },
  inflation: 0.055,
  inflationVol: 0.012,
  postRetReal: 0.015,
};

export const RISK_TILT: Record<Risk, { label: string; tilt: number; cap: number; blurb: string }> = {
  conservative: { label: "Conservative", tilt: 0.7, cap: 0.55, blurb: "At most 55% equity: smoother ride, lower expected growth" },
  balanced: { label: "Balanced", tilt: 1, cap: 0.75, blurb: "Up to 75% equity for long goals, shifting to debt as each goal nears" },
  aggressive: { label: "Aggressive", tilt: 1.22, cap: 0.9, blurb: "Up to 90% equity for longer; bigger swings, higher expected growth" },
};

/** Glide path: equity share falls as the goal approaches; gold is a small diversifier. */
export function allocation(yearsLeft: number, risk: Risk) {
  const eq = Math.min(RISK_TILT[risk].cap, Math.max(0.05, (0.05 + 0.065 * yearsLeft) * RISK_TILT[risk].tilt));
  const gold = yearsLeft > 3 ? 0.1 : 0.05;
  return { equity: eq, gold: Math.min(gold, 1 - eq), debt: Math.max(0, 1 - eq - gold) };
}

// ---------- random paths ----------

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Market = {
  n: number;
  months: number;
  growth: Float32Array; // [path][month][asset] gross monthly growth, assets: equity, debt, gold
  infl: Float32Array; // [path][year] annual general inflation
};

const CORR = [
  [1, 0.1, -0.05],
  [0.1, 1, 0.15],
  [-0.05, 0.15, 1],
];

function cholesky(m: number[][]) {
  const n = m.length, L = m.map(() => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = m[i][j];
    for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
  }
  return L;
}

export function simulateMarket(a: Assumptions, years: number, n = 1500, seed = 42): Market {
  const months = Math.max(12, Math.ceil(years) * 12);
  const r = mulberry32(seed);
  let spare: number | null = null;
  const gauss = () => {
    if (spare !== null) { const s = spare; spare = null; return s; }
    let u = 0, v = 0;
    while (u === 0) u = r();
    v = r();
    const m = Math.sqrt(-2 * Math.log(u));
    spare = m * Math.sin(2 * Math.PI * v);
    return m * Math.cos(2 * Math.PI * v);
  };
  const L = cholesky(CORR);
  const params = [a.equity, a.debt, a.gold].map(({ ret, vol }) => {
    const s2 = Math.log(1 + (vol * vol) / ((1 + ret) * (1 + ret)));
    return { mu: (Math.log(1 + ret) - s2 / 2) / 12, sd: Math.sqrt(s2 / 12) };
  });
  const growth = new Float32Array(n * months * 3);
  const yrs = months / 12;
  const infl = new Float32Array(n * yrs);
  for (let p = 0; p < n; p++) {
    for (let m = 0; m < months; m++) {
      const z = [gauss(), gauss(), gauss()];
      for (let k = 0; k < 3; k++) {
        let c = 0;
        for (let j = 0; j <= k; j++) c += L[k][j] * z[j];
        growth[(p * months + m) * 3 + k] = Math.exp(params[k].mu + params[k].sd * c);
      }
    }
    let prev = a.inflation;
    for (let y = 0; y < yrs; y++) {
      const i = a.inflation + 0.5 * (prev - a.inflation) + a.inflationVol * gauss();
      prev = Math.max(0.01, i);
      infl[p * yrs + y] = prev;
    }
  }
  return { n, months, growth, infl };
}

// ---------- per-goal analysis ----------

export type GoalAnalysis = {
  goal: Goal;
  months: number;
  target: Float64Array; // per path, future ₹ needed
  A: Float64Array; // per path, growth of ₹1 lump sum by goal date
  B: Float64Array; // per path, growth of ₹1/month step-up SIP by goal date
  yearA: Float64Array; // [path][year 0..Y]
  yearB: Float64Array;
  yearTargetMedian: number[]; // median inflated cost by year (for the chart)
  required: Float64Array; // sorted SIP needed per path
  todayValue: number; // target in today's ₹
};

export function annuityFactor(years: number, realRate: number) {
  let f = 0;
  for (let k = 0; k < years; k++) f += 1 / Math.pow(1 + realRate, k);
  return f;
}

export function analyseGoal(g: Goal, mk: Market, a: Assumptions, risk: Risk, stepUp: number): GoalAnalysis {
  const months = Math.max(1, Math.round(g.years * 12));
  const Y = Math.ceil(months / 12);
  const yrsTotal = mk.months / 12;
  const prem = GOAL_TYPES[g.type].premium;
  const retire = g.type === "retirement";
  const corpusMult = retire ? 12 * annuityFactor(g.retireYears ?? 25, a.postRetReal) : 1;

  const target = new Float64Array(mk.n), A = new Float64Array(mk.n), B = new Float64Array(mk.n);
  const yearA = new Float64Array(mk.n * (Y + 1)), yearB = new Float64Array(mk.n * (Y + 1));
  const required = new Float64Array(mk.n);

  // allocation per month (deterministic glide path)
  const w = Array.from({ length: months }, (_, m) => allocation((months - m) / 12, risk));

  const yearInflFactors: number[][] = Array.from({ length: Y + 1 }, () => []);
  for (let p = 0; p < mk.n; p++) {
    let a1 = 1, b1 = 0;
    yearA[p * (Y + 1)] = 1; yearB[p * (Y + 1)] = 0;
    for (let m = 0; m < months; m++) {
      b1 += Math.pow(1 + stepUp, Math.floor(m / 12));
      const o = (p * mk.months + m) * 3;
      const gr = w[m].equity * mk.growth[o] + w[m].debt * mk.growth[o + 1] + w[m].gold * mk.growth[o + 2];
      a1 *= gr; b1 *= gr;
      if ((m + 1) % 12 === 0 || m === months - 1) {
        const y = Math.ceil((m + 1) / 12);
        yearA[p * (Y + 1) + y] = a1; yearB[p * (Y + 1) + y] = b1;
      }
    }
    A[p] = a1; B[p] = b1;
    let f = 1;
    yearInflFactors[0].push(1);
    for (let y = 0; y < Y; y++) {
      const frac = y === Y - 1 && months % 12 ? (months % 12) / 12 : 1;
      f *= Math.pow(1 + Math.max(0, mk.infl[p * yrsTotal + y] + prem), frac);
      yearInflFactors[y + 1].push(f);
    }
    target[p] = g.cost * f * corpusMult;
    required[p] = Math.max(0, (target[p] - g.saved * a1) / b1);
  }
  required.sort();
  const med = (xs: number[]) => { const s = [...xs].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const yearTargetMedian = yearInflFactors.map((fs) => g.cost * corpusMult * med(fs));
  return { goal: g, months, target, A, B, yearA, yearB, yearTargetMedian, required, todayValue: g.cost * corpusMult };
}

export const requiredAt = (ga: GoalAnalysis, confidence: number) =>
  ga.required[Math.min(ga.required.length - 1, Math.floor(confidence * ga.required.length))];

export function successProb(ga: GoalAnalysis, sip: number) {
  let ok = 0;
  for (let p = 0; p < ga.target.length; p++) if (ga.goal.saved * ga.A[p] + sip * ga.B[p] >= ga.target[p]) ok++;
  return ok / ga.target.length;
}

export function fan(ga: GoalAnalysis, sip: number) {
  const Y = Math.ceil(ga.months / 12), n = ga.target.length;
  const rows = [];
  const col = new Float64Array(n);
  for (let y = 0; y <= Y; y++) {
    for (let p = 0; p < n; p++) col[p] = ga.goal.saved * ga.yearA[p * (Y + 1) + y] + sip * ga.yearB[p * (Y + 1) + y];
    const s = Array.from(col).sort((a, b) => a - b);
    const q = (x: number) => s[Math.min(n - 1, Math.floor(x * n))];
    rows.push({ year: y, p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9), target: ga.yearTargetMedian[y] });
  }
  return rows;
}

export function invested(ga: GoalAnalysis, sip: number, stepUp: number) {
  let t = ga.goal.saved;
  for (let m = 0; m < ga.months; m++) t += sip * Math.pow(1 + stepUp, Math.floor(m / 12));
  return t;
}

/** Split a monthly budget across goals by priority, then by nearest date. */
export function allocateBudget(analyses: GoalAnalysis[], budget: number, confidence: number) {
  const order = [...analyses].sort((x, y) => PRIORITY_ORDER[x.goal.priority] - PRIORITY_ORDER[y.goal.priority] || x.goal.years - y.goal.years);
  let left = budget;
  const out = new Map<string, number>();
  for (const ga of order) {
    const need = requiredAt(ga, confidence);
    const give = Math.min(left, need);
    out.set(ga.goal.id, give);
    left -= give;
  }
  return { sip: out, surplus: left, order: order.map((g) => g.goal.id) };
}

// ---------- formatting ----------

export function inr(v: number, short = true) {
  if (!Number.isFinite(v)) return "—";
  const a = Math.abs(v), sign = v < 0 ? "−" : "";
  if (short && a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(a >= 1e9 ? 0 : 2)} Cr`;
  if (short && a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} L`;
  return `${sign}₹${Math.round(a).toLocaleString("en-IN")}`;
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;
