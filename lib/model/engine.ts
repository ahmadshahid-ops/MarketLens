// MarketLens calculation engine. Pure TypeScript: no React, no I/O.
// Notation: P price, v variable cost/unit, F monthly fixed costs, Q monthly units, I initial investment.

export interface ModelInputs {
  price: number;
  variableCostPerUnit: number;   // fixed-rupee variable cost per unit
  variablePctOfPrice?: number;   // variable costs that scale with price (fees, commissions, bad debt), as a fraction
  monthlyFixedCosts: number;
  monthlyUnits: number;          // target steady-state volume
  initialInvestment: number;
  capacityUnits?: number;        // hard cap on monthly units
  horizonMonths: number;         // 1..60
  rampMonths: number;            // months to reach target volume (1 = immediately)
  startingVolumeShare: number;   // share of target sold in month 1 (0..1)
  workingCapitalMonths: number;  // months of variable cost tied up in inventory/receivables
  elasticity?: number;           // optional, <0. Q = Q0 * (P/P0)^e
  referencePrice?: number;       // P0 for elasticity; defaults to price
  monthlyDiscountRate?: number;  // for NPV, e.g. 0.01
}

export interface MonthRow {
  month: number; units: number; revenue: number; variableCosts: number;
  fixedCosts: number; operatingProfit: number; workingCapitalChange: number;
  cashFlow: number; cumulativeCash: number;
}

export interface BreakEven {
  contributionPerUnit: number; contributionRatio: number;
  breakEvenUnits: number | null; breakEvenRevenue: number | null;
}

export interface Summary {
  breakEven: BreakEven;
  steadyState: { units: number; revenue: number; variableCosts: number; fixedCosts: number; operatingProfit: number; margin: number };
  marginOfSafety: number | null;
  operatingLeverage: number | null;
  paybackMonth: number | null;       // null = not within horizon
  roi: number | null;                // cumulative operating profit over the horizon / investment
  annualRoi: number | null;          // 12 x established monthly operating profit / investment
  npv: number | null;
  minCumulativeCash: number;
  projection: MonthRow[];
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Total variable cost per unit at a given price (fixed part + price-linked part). */
export const unitVariable = (i: ModelInputs, price: number = i.price) => i.variableCostPerUnit + (i.variablePctOfPrice ?? 0) * price;

/** Units demanded at a given price (applies elasticity if set), capped by capacity. */
export function unitsAtPrice(i: ModelInputs, price: number): number {
  let q = i.monthlyUnits;
  if (i.elasticity !== undefined && i.elasticity !== 0) {
    const p0 = i.referencePrice ?? i.price;
    q = q * Math.pow(price / p0, i.elasticity);
  }
  if (i.capacityUnits !== undefined) q = Math.min(q, i.capacityUnits);
  return Math.max(0, q);
}

export function breakEven(price: number, v: number, F: number): BreakEven {
  const cm = price - v;
  const cmr = price > 0 ? cm / price : 0;
  if (cm <= 0) return { contributionPerUnit: cm, contributionRatio: cmr, breakEvenUnits: null, breakEvenRevenue: null };
  return { contributionPerUnit: cm, contributionRatio: cmr, breakEvenUnits: F / cm, breakEvenRevenue: F / cmr };
}

/** Share of target volume sold in month t (1-indexed), linear ramp. */
export function rampShare(t: number, rampMonths: number, start: number): number {
  if (rampMonths <= 1 || t >= rampMonths) return 1;
  return start + (1 - start) * ((t - 1) / (rampMonths - 1));
}

export function project(i: ModelInputs): MonthRow[] {
  const q0 = unitsAtPrice(i, i.price);
  const rows: MonthRow[] = [];
  let cum = -i.initialInvestment;
  let wcPrev = 0;
  for (let t = 1; t <= i.horizonMonths; t++) {
    const units = q0 * rampShare(t, i.rampMonths, i.startingVolumeShare);
    const revenue = i.price * units;
    const variableCosts = unitVariable(i) * units;
    const operatingProfit = revenue - variableCosts - i.monthlyFixedCosts;
    const wc = i.workingCapitalMonths * variableCosts;
    const wcChange = wc - wcPrev;
    wcPrev = wc;
    const cashFlow = operatingProfit - wcChange;
    cum += cashFlow;
    rows.push({ month: t, units, revenue, variableCosts, fixedCosts: i.monthlyFixedCosts, operatingProfit, workingCapitalChange: wcChange, cashFlow, cumulativeCash: cum });
  }
  return rows;
}

export function analyse(i: ModelInputs): Summary {
  const q = unitsAtPrice(i, i.price);
  const be = breakEven(i.price, unitVariable(i), i.monthlyFixedCosts);
  const revenue = i.price * q, vc = unitVariable(i) * q;
  const op = revenue - vc - i.monthlyFixedCosts;
  const projection = project(i);
  const payback = projection.find(r => r.cumulativeCash >= 0)?.month ?? null;
  const r = i.monthlyDiscountRate;
  const npv = r === undefined ? null :
    -i.initialInvestment + sum(projection.map(m => m.cashFlow / Math.pow(1 + r, m.month)));
  return {
    breakEven: be,
    steadyState: { units: q, revenue, variableCosts: vc, fixedCosts: i.monthlyFixedCosts, operatingProfit: op, margin: revenue > 0 ? op / revenue : 0 },
    marginOfSafety: be.breakEvenUnits !== null && q > 0 ? (q - be.breakEvenUnits) / q : null,
    operatingLeverage: op > 0 ? (q * be.contributionPerUnit) / op : null,
    paybackMonth: payback,
    annualRoi: i.initialInvestment > 0 ? (12 * op) / i.initialInvestment : null,
    roi: i.initialInvestment > 0 ? sum(projection.map(m => m.operatingProfit)) / i.initialInvestment : null,
    npv,
    minCumulativeCash: Math.min(-i.initialInvestment, ...projection.map(m => m.cumulativeCash)),
    projection,
  };
}

// ---------- Sensitivity & scenarios ----------
export type Driver = "price" | "volume" | "variableCost" | "fixedCost";
export interface Multipliers { price: number; volume: number; variableCost: number; fixedCost: number }
const NEUTRAL: Multipliers = { price: 1, volume: 1, variableCost: 1, fixedCost: 1 };

export function applyMultipliers(i: ModelInputs, m: Multipliers): ModelInputs {
  return {
    ...i,
    price: i.price * m.price,
    monthlyUnits: i.monthlyUnits * m.volume,
    variableCostPerUnit: i.variableCostPerUnit * m.variableCost,
    monthlyFixedCosts: i.monthlyFixedCosts * m.fixedCost,
    referencePrice: i.referencePrice ?? i.price, // elasticity stays anchored to the original price
  };
}

/** One-at-a-time shock on each driver; returns steady-state monthly operating profit. Sorted by swing (tornado). */
export function sensitivity(i: ModelInputs, shock = 0.2) {
  const drivers: Driver[] = ["price", "volume", "variableCost", "fixedCost"];
  const base = analyse(i).steadyState.operatingProfit;
  return drivers.map(d => {
    const at = (s: number) => analyse(applyMultipliers(i, { ...NEUTRAL, [d]: 1 + s })).steadyState.operatingProfit;
    const low = at(-shock), high = at(shock);
    return { driver: d, base, low, high, swing: Math.abs(high - low) };
  }).sort((a, b) => b.swing - a.swing);
}

/** Two-way grid: operating profit for price x volume multipliers. */
export function priceVolumeGrid(i: ModelInputs, steps = [-0.2, -0.1, 0, 0.1, 0.2]) {
  return steps.map(p => steps.map(v =>
    analyse(applyMultipliers(i, { ...NEUTRAL, price: 1 + p, volume: 1 + v })).steadyState.operatingProfit));
}

export const DEFAULT_SCENARIOS: Record<"optimistic" | "base" | "pessimistic", Multipliers> = {
  optimistic:  { price: 1.05, volume: 1.2, variableCost: 0.95, fixedCost: 0.95 },
  base:        NEUTRAL,
  pessimistic: { price: 0.95, volume: 0.7, variableCost: 1.1,  fixedCost: 1.1 },
};

export function scenarios(i: ModelInputs, defs = DEFAULT_SCENARIOS) {
  return Object.fromEntries(
    Object.entries(defs).map(([k, m]) => [k, analyse(applyMultipliers(i, m))])
  ) as Record<keyof typeof DEFAULT_SCENARIOS, Summary>;
}

// ---------- Warnings ----------
export interface Warning { level: "critical" | "caution"; message: string }

export function warnings(i: ModelInputs, s: Summary): Warning[] {
  const w: Warning[] = [];
  if (s.breakEven.contributionPerUnit <= 0)
    w.push({ level: "critical", message: "Price is at or below variable cost per unit: every sale loses money, and no volume can fix that." });
  if (s.breakEven.breakEvenUnits !== null && i.capacityUnits !== undefined && s.breakEven.breakEvenUnits > i.capacityUnits)
    w.push({ level: "critical", message: "Break-even volume exceeds your capacity, so the business cannot cover fixed costs even at full output." });
  if (s.breakEven.breakEvenUnits !== null && s.breakEven.breakEvenUnits > s.steadyState.units && s.steadyState.units > 0)
    w.push({ level: "critical", message: "Your expected volume is below break-even: under these assumptions, the business runs at a monthly loss." });
  else if (s.marginOfSafety !== null && s.marginOfSafety < 0.1)
    w.push({ level: "caution", message: "Margin of safety is under 10%: a small drop in sales would erase profit." });
  if (s.paybackMonth === null)
    w.push({ level: "caution", message: "The initial investment is not recovered within the chosen horizon." });
  if (s.minCumulativeCash < -i.initialInvestment)
    w.push({ level: "caution", message: "Cumulative cash falls below your initial investment: you need extra funding beyond startup costs." });
  if (i.elasticity === undefined)
    w.push({ level: "caution", message: "Volume does not react to price in this model (no elasticity set), so price-cut results may be optimistic." });
  return w;
}
