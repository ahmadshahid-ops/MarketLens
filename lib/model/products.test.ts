import { describe, it, expect } from "vitest";
import { CATEGORIES, DEFAULT_ADVANCED, Product, toInputs, toProductLines } from "./categories";
import { analyse } from "./engine";
import { productBreakdown } from "./products";

const retail = CATEGORIES.find(c => c.id === "retail")!;
const food = CATEGORIES.find(c => c.id === "food")!;
const mk = (name: string, values: Record<string, string>, id = name): Product => ({ id, name, values });

describe("two-product hand example (retail)", () => {
  // A: price 1000, cost 600, 200 units (CM 400). B: price 500, cost 400, 600 units (CM 100). Fixed 100,000.
  const products = [mk("A", { price: "1000", units: "200", purchase: "600", pack: "0" }), mk("B", { price: "500", units: "600", purchase: "400", pack: "0" })];
  const vals = { rent: "100000" };
  const i = toInputs(retail, vals, DEFAULT_ADVANCED, products);
  const s = analyse(i);
  it("blends to the weighted averages", () => {
    expect(i.monthlyUnits).toBe(800);
    expect(i.price).toBeCloseTo(625);
    expect(i.variableCostPerUnit).toBeCloseTo(450);
  });
  it("matches hand calculation", () => {
    expect(s.steadyState.revenue).toBe(500_000);
    expect(s.steadyState.variableCosts).toBe(360_000);
    expect(s.steadyState.operatingProfit).toBe(40_000);
    expect(s.breakEven.breakEvenUnits).toBeCloseTo(100_000 / 175);        // 571.43
    expect(s.breakEven.breakEvenRevenue).toBeCloseTo(100_000 / 0.28);     // 357,142.86
    expect(s.marginOfSafety).toBeCloseTo((800 - 100_000 / 175) / 800);
  });
  it("per-product breakdown and mix range", () => {
    const b = productBreakdown(toProductLines(retail, products, vals), 0, 100_000);
    expect(b.rows.map(r => r.contribution)).toEqual([400, 100]);
    expect(b.rows[0].unitShare).toBeCloseTo(0.25);
    expect(b.rows[0].breakEvenUnitsAtMix).toBeCloseTo(142.857, 2);
    expect(b.rows[1].breakEvenUnitsAtMix).toBeCloseTo(428.571, 2);
    expect(b.bestOnlyBreakEven).toBe(250);
    expect(b.worstOnlyBreakEven).toBe(1000);
    expect(b.rows[0].contributionShare + b.rows[1].contributionShare).toBeCloseTo(1);
  });
  it("flags a product that sells below cost", () => {
    const bad = [...products, mk("C", { price: "300", units: "10", purchase: "350", pack: "0" })];
    expect(productBreakdown(toProductLines(retail, bad, vals), 0, 100_000).warnings).toHaveLength(1);
  });
});

describe("blended model equals a direct product-by-product calculation (400 random cases)", () => {
  it("holds with price-linked rates, wastage, capacity and 1 to 5 products", () => {
    let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const between = (a: number, b: number) => a + (b - a) * rnd();
    for (let t = 0; t < 400; t++) {
      const products = Array.from({ length: 1 + Math.floor(rnd() * 5) }, (_, k) => {
        const price = between(100, 3000);
        return mk(`P${k}`, { price: String(price), units: String(between(5, 800)), ingr: String(price * between(0.1, 0.6)), pack: String(between(0, 40)) });
      });
      const waste = between(0, 15), comm = between(0, 20), fixed = between(0, 300000);
      const Q = products.reduce((x, p) => x + Number(p.values.units), 0), cap = rnd() < 0.5 ? Q * between(0.4, 1.4) : 0;
      const vals: Record<string, string> = { waste: String(waste), comm: String(comm), rent: String(fixed), cap: String(cap) };
      const f = cap > 0 ? Math.min(1, cap / Q) : 1;
      const direct = f * products.reduce((x, p) => {
        const P = Number(p.values.price), q = Number(p.values.units), ingr = Number(p.values.ingr);
        const v = ingr + (ingr * waste) / 100 + Number(p.values.pack) + (comm / 100) * P;
        return x + q * (P - v);
      }, 0) - fixed;
      expect(analyse(toInputs(food, vals, DEFAULT_ADVANCED, products)).steadyState.operatingProfit).toBeCloseTo(direct, 4);
    }
  });
});
