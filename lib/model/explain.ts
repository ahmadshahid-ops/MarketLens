import { ModelInputs, Summary, breakEven, unitVariable } from "./engine";
import { pkr, pct } from "../format";

export function explain(i: ModelInputs, s: Summary, unit = "unit", products = 1): string[] {
  const out: string[] = [];
  const be = s.breakEven;
  const u = (n: number) => `${n} ${unit}${n === 1 ? "" : "s"}`;
  if (be.breakEvenUnits === null) {
    out.push(`Your price (${pkr(i.price)}) does not exceed your variable cost per ${unit} (${pkr(unitVariable(i))}), so each sale loses money before fixed costs. Raise the price or cut per-${unit} costs before anything else.`);
    return out;
  }
  out.push(`${products > 1 ? `Averaged across your ${products} products, each` : "Each"} ${unit} contributes ${pkr(be.contributionPerUnit)} (${pct(be.contributionRatio)} of the price) toward fixed costs of ${pkr(i.monthlyFixedCosts)} a month. You must sell about ${u(Math.ceil(be.breakEvenUnits))} (${pkr(be.breakEvenRevenue!)} in sales) each month before you make any profit.`);
  const q = s.steadyState.units;
  if (q >= be.breakEvenUnits) out.push(`You expect ${u(Math.round(q))}, which is ${pct((q - be.breakEvenUnits) / q)} above break-even. Sales could fall by that share before profit disappears.`);
  else out.push(`You expect ${u(Math.round(q))}, which is below break-even, so you lose about ${pkr(-s.steadyState.operatingProfit)} a month once established.`);
  if (i.capacityUnits) out.push(`That volume uses ${pct(q / i.capacityUnits)} of your capacity of ${u(i.capacityUnits)} a month.`);
  const bePrice = breakEven(i.price * 1.1, unitVariable(i, i.price * 1.1), i.monthlyFixedCosts).breakEvenUnits;
  const beCost = breakEven(i.price, unitVariable(i) * 1.1, i.monthlyFixedCosts).breakEvenUnits;
  out.push(`A 10% higher price would lower break-even to ${bePrice === null ? "an impossible level" : u(Math.ceil(bePrice))}; a 10% rise in per-${unit} costs would raise it to ${beCost === null ? "an impossible level" : u(Math.ceil(beCost))}.`);
  if (i.initialInvestment > 0)
    out.push(s.paybackMonth ? `After the ramp-up and money tied up in stock or credit, your ${pkr(i.initialInvestment)} investment is recovered in month ${s.paybackMonth}.` : `Your ${pkr(i.initialInvestment)} investment is not recovered within ${i.horizonMonths} months under these assumptions.`);
  if (s.annualRoi !== null) {
    const yr = 12 * s.steadyState.operatingProfit;
    out.push(yr >= 0
      ? `In an established year, operating profit of about ${pkr(yr)} equals ${pct(s.annualRoi)} of your ${pkr(i.initialInvestment)} investment. Over the full ${i.horizonMonths} months, including the ramp-up, the return is ${pct(s.roi ?? 0)}. This is before tax, loan interest and anything you pay yourself.`
      : `In an established year you would lose about ${pkr(-yr)} against a ${pkr(i.initialInvestment)} investment, so there is no positive return on these assumptions.`);
  }
  return out;
}

export interface BEPoint { units: number; revenue: number; totalCost: number; isBE?: boolean }

/** Revenue and total-cost lines for the break-even chart. The exact break-even point is inserted as its own data point. */
export function breakEvenSeries(i: ModelInputs, s: Summary): BEPoint[] {
  const top = Math.max((s.breakEven.breakEvenUnits ?? 0) * 1.6, s.steadyState.units * 1.3, 10);
  const at = (q: number, isBE = false): BEPoint => ({ units: q, revenue: i.price * q, totalCost: i.monthlyFixedCosts + unitVariable(i) * q, isBE });
  const pts = Array.from({ length: 21 }, (_, k) => at((top * k) / 20));
  const be = s.breakEven.breakEvenUnits;
  if (be !== null && be > 0 && be <= top) { pts.push(at(be, true)); pts.sort((a, b) => a.units - b.units); }
  return pts;
}
