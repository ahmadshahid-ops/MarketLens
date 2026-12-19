import { ModelInputs, Summary, unitVariable, sum } from "./engine";
import { pkr, pkr2, pct1, num2 } from "../format";
import type { ProductLine } from "./categories";

export interface Working { label: string; formula: string; working: string; result: string }

/** Every headline figure with its formula and your numbers substituted in, so it can be checked by hand. */
export function workings(i: ModelInputs, s: Summary, lines?: ProductLine[]): Working[] {
  const be = s.breakEven, ss = s.steadyState, v = unitVariable(i), pp = i.variablePctOfPrice ?? 0;
  const F = i.monthlyFixedCosts, P = i.price, Q = ss.units, cm = be.contributionPerUnit, bu = be.breakEvenUnits;
  const na = (why: string) => ({ working: why, result: "n/a" });
  const rows: Working[] = [
    { label: "Variable cost per unit", formula: pp > 0 ? "fixed part + (price-linked % × price)" : "sum of your per-unit costs",
      working: pp > 0 ? `${num2(i.variableCostPerUnit)} + (${num2(pp * 100)}% × ${num2(P)})` : num2(i.variableCostPerUnit), result: pkr2(v) },
    { label: "Contribution per unit", formula: "price − variable cost per unit", working: `${num2(P)} − ${num2(v)}`, result: pkr2(cm) },
    { label: "Contribution ratio", formula: "contribution ÷ price", working: `${num2(cm)} ÷ ${num2(P)}`, result: P > 0 ? pct1(be.contributionRatio) : "n/a" },
    { label: "Break-even units", formula: "fixed costs ÷ contribution per unit",
      ...(bu === null ? na("Not possible: contribution is zero or negative") : { working: `${num2(F)} ÷ ${num2(cm)}`, result: `${num2(bu)} (sell at least ${Math.ceil(bu)})` }) },
    { label: "Break-even revenue", formula: "fixed costs ÷ contribution per unit × price",
      ...(bu === null ? na("Not possible: contribution is zero or negative") : { working: `${num2(F)} ÷ ${num2(cm)} × ${num2(P)}`, result: pkr2(be.breakEvenRevenue!) }) },
    { label: "Expected volume", formula: "units entered, after any capacity cap or price response",
      working: `${num2(i.monthlyUnits)} entered${i.capacityUnits ? `, capacity ${num2(i.capacityUnits)}` : ""}${i.elasticity ? `, elasticity ${i.elasticity}` : ""}`, result: num2(Q) },
    { label: "Monthly revenue", formula: "price × volume", working: `${num2(P)} × ${num2(Q)}`, result: pkr2(ss.revenue) },
    { label: "Monthly variable costs", formula: "variable cost per unit × volume", working: `${num2(v)} × ${num2(Q)}`, result: pkr2(ss.variableCosts) },
    { label: "Monthly fixed costs", formula: "sum of your fixed costs", working: num2(F), result: pkr2(F) },
    { label: "Operating profit", formula: "revenue − variable costs − fixed costs", working: `${num2(ss.revenue)} − ${num2(ss.variableCosts)} − ${num2(F)}`, result: pkr2(ss.operatingProfit) },
    { label: "Operating margin", formula: "operating profit ÷ revenue", working: `${num2(ss.operatingProfit)} ÷ ${num2(ss.revenue)}`, result: ss.revenue > 0 ? pct1(ss.margin) : "n/a" },
    { label: "Margin of safety", formula: "(volume − break-even units) ÷ volume",
      ...(s.marginOfSafety === null ? na("Needs a break-even point and positive volume") : { working: `(${num2(Q)} − ${num2(bu!)}) ÷ ${num2(Q)}`, result: pct1(s.marginOfSafety) }) },
    { label: "Operating leverage", formula: "(volume × contribution) ÷ operating profit",
      ...(s.operatingLeverage === null ? na("Needs a positive operating profit") : { working: `(${num2(Q)} × ${num2(cm)}) ÷ ${num2(ss.operatingProfit)}`, result: `${s.operatingLeverage.toFixed(2)}×` }) },
    { label: "Payback month", formula: "first month where cumulative cash ≥ 0, starting from −investment (see Monthly table)",
      working: `start at ${pkr(-i.initialInvestment)}`, result: s.paybackMonth ? `Month ${s.paybackMonth}` : `Not within ${i.horizonMonths} months` },
    { label: "Annual return on investment", formula: "12 × established monthly operating profit ÷ initial investment",
      ...(s.annualRoi === null ? na("No initial investment entered") : { working: `12 × ${num2(ss.operatingProfit)} ÷ ${num2(i.initialInvestment)}`, result: pct1(s.annualRoi) }) },
    { label: "Return on investment (over the period)", formula: "total operating profit over the period ÷ initial investment",
      ...(s.roi === null ? na("No initial investment entered") : { working: `${num2(sum(s.projection.map(m => m.operatingProfit)))} ÷ ${num2(i.initialInvestment)}`, result: pct1(s.roi) }) },
  ];
  if (lines && lines.length > 1) {
    const q = sum(lines.map(l => l.units)), j = (f: (l: ProductLine) => string) => lines.map(f).join(" + ");
    rows.unshift(
      { label: "Total volume (all products)", formula: "sum of units across products", working: j(l => num2(l.units)), result: num2(q) },
      { label: "Average selling price", formula: "Σ(price × units) ÷ total units", working: `(${j(l => `${num2(l.price)} × ${num2(l.units)}`)}) ÷ ${num2(q)}`, result: pkr2(sum(lines.map(l => l.price * l.units)) / q) },
      { label: "Average variable cost (before price-linked costs)", formula: "Σ(cost × units) ÷ total units", working: `(${j(l => `${num2(l.unitCost)} × ${num2(l.units)}`)}) ÷ ${num2(q)}`, result: pkr2(sum(lines.map(l => l.unitCost * l.units)) / q) },
    );
  }
  if (s.npv !== null) rows.push({ label: "Net present value", formula: "−investment + Σ cash flow ÷ (1 + r)^month",
    working: `r = ${num2((i.monthlyDiscountRate ?? 0) * 100)}% a month over ${i.horizonMonths} months`, result: pkr2(s.npv) });
  return rows;
}
