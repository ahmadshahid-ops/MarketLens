import { describe, it, expect } from "vitest";
import { CATEGORIES, DEFAULT_ADVANCED, toInputs } from "./categories";
import { analyse, warnings } from "./engine";

const example = (id: string) => {
  const c = CATEGORIES.find(x => x.id === id)!;
  return toInputs(c, Object.fromEntries(c.fields.map(f => [f.key, String(f.example)])), DEFAULT_ADVANCED);
};

describe("form values -> engine inputs", () => {
  it("retail example sums cost groups correctly", () => {
    const i = example("retail");
    expect(i.variableCostPerUnit).toBe(860);
    expect(i.monthlyFixedCosts).toBe(150_000);
    expect(i.initialInvestment).toBe(400_000);
    expect(i.capacityUnits).toBeUndefined();
    expect(analyse(i).breakEven.breakEvenUnits).toBeCloseTo(150_000 / 340);
  });
  it("garment example picks up capacity and flags nothing critical", () => {
    const i = example("garment");
    expect(i.capacityUnits).toBe(1000);
    expect(i.variableCostPerUnit).toBe(1120);
    expect(warnings(i, analyse(i)).filter(w => w.level === "critical")).toHaveLength(0);
  });
  it("positive elasticity input is ignored (demand must slope down)", () => {
    const c = CATEGORIES[0];
    expect(toInputs(c, { price: "100", units: "10" }, { ...DEFAULT_ADVANCED, elasticity: "1.5" }).elasticity).toBeUndefined();
  });
});

describe("all six categories", () => {
  it("each example produces finite, sensible output", () => {
    expect(CATEGORIES).toHaveLength(6);
    for (const c of CATEGORIES) {
      const s = analyse(example(c.id));
      expect(Number.isFinite(s.steadyState.operatingProfit)).toBe(true);
      expect(s.breakEven.breakEvenUnits).not.toBeNull();
    }
  });
  it("food: wastage is % of ingredients, commission is % of price", () => {
    const i = example("food");
    expect(i.variableCostPerUnit).toBeCloseTo(220 + 17.6 + 15);
    expect(i.variablePctOfPrice).toBeCloseTo(0.05);
    expect(i.capacityUnits).toBe(3000);
  });
  it("ecommerce: failed orders add rate/(1-rate) x cost per unit sold", () => {
    const i = example("ecommerce");
    expect(i.variableCostPerUnit).toBeCloseTo(1500 + 80 + 250 + 400 + (300 * 0.15) / 0.85);
    expect(i.variablePctOfPrice).toBeCloseTo(0.02);
  });
  it("wholesale: bad debt scales with price; service: commission and capacity", () => {
    expect(example("wholesale").variableCostPerUnit).toBe(945);
    expect(analyse(example("wholesale")).breakEven.contributionPerUnit).toBeCloseTo(1100 - 945 - 11);
    const s = example("service");
    expect(s.variablePctOfPrice).toBeCloseTo(0.3);
    expect(s.capacityUnits).toBe(320);
  });
});

describe("single-record call still means one product", () => {
  it("unchanged behaviour for existing callers", () => {
    const i = example("retail");
    expect(i.price).toBe(1200);
    expect(i.monthlyUnits).toBe(300);
  });
});
