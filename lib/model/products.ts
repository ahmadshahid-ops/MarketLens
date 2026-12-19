import type { ProductLine } from "./categories";
import { pkr } from "../format";

export interface ProductRow {
  name: string; price: number; unitCost: number; contribution: number; contributionRatio: number;
  units: number; unitShare: number; revenue: number; monthlyContribution: number; contributionShare: number;
  breakEvenUnitsAtMix: number | null;
}
export interface Breakdown {
  rows: ProductRow[]; warnings: string[]; totalContribution: number;
  best: ProductRow | null; worst: ProductRow | null; bestOnlyBreakEven: number | null; worstOnlyBreakEven: number | null;
}

/**
 * Per-product view of the steady-state month. `scale` adjusts entered units for any capacity cap (1 = as entered).
 * unitCost excludes price-linked costs; those are added here as pctOfPrice × price.
 */
export function productBreakdown(lines: ProductLine[], pctOfPrice: number, fixedCosts: number, scale = 1): Breakdown {
  const base = lines.map(l => {
    const unitCost = l.unitCost + pctOfPrice * l.price, units = l.units * scale, contribution = l.price - unitCost;
    return { l, unitCost, units, contribution };
  });
  const U = base.reduce((t, b) => t + b.units, 0);
  const totalContribution = base.reduce((t, b) => t + b.units * b.contribution, 0);
  const avgCM = U > 0 ? totalContribution / U : 0;
  const beTotal = avgCM > 0 ? fixedCosts / avgCM : null;
  const rows: ProductRow[] = base.map(b => ({
    name: b.l.name, price: b.l.price, unitCost: b.unitCost, contribution: b.contribution, contributionRatio: b.l.price > 0 ? b.contribution / b.l.price : 0,
    units: b.units, unitShare: U > 0 ? b.units / U : 0, revenue: b.units * b.l.price, monthlyContribution: b.units * b.contribution,
    contributionShare: totalContribution !== 0 ? (b.units * b.contribution) / totalContribution : 0,
    breakEvenUnitsAtMix: beTotal === null || U === 0 ? null : beTotal * (b.units / U),
  }));
  const byCM = [...rows].sort((a, b) => b.contribution - a.contribution);
  const best = byCM[0] ?? null, worst = byCM[byCM.length - 1] ?? null;
  return {
    rows, totalContribution, best, worst,
    bestOnlyBreakEven: best && best.contribution > 0 ? fixedCosts / best.contribution : null,
    worstOnlyBreakEven: worst && worst.contribution > 0 ? fixedCosts / worst.contribution : null,
    warnings: rows.filter(r => r.contribution <= 0).map(r => `"${r.name}" sells at or below its variable cost (contribution ${pkr(r.contribution)} per unit), so each unit of it adds to losses. Raise its price, cut its costs, or reconsider selling it.`),
  };
}
