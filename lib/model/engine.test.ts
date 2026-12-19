import { describe, it, expect } from "vitest";
import { analyse, breakEven, sensitivity, scenarios, warnings, rampShare, unitsAtPrice, ModelInputs } from "./engine";

const base: ModelInputs = {
  price: 500, variableCostPerUnit: 300, monthlyFixedCosts: 100_000, monthlyUnits: 800,
  initialInvestment: 240_000, horizonMonths: 12, rampMonths: 1, startingVolumeShare: 1,
  workingCapitalMonths: 0,
};

describe("break-even", () => {
  it("matches hand calculation: 100000 / (500-300) = 500 units", () => {
    const b = breakEven(500, 300, 100_000);
    expect(b.breakEvenUnits).toBe(500);
    expect(b.contributionRatio).toBeCloseTo(0.4);
    expect(b.breakEvenRevenue).toBeCloseTo(250_000);
  });
  it("is undefined when price <= variable cost", () => {
    expect(breakEven(300, 300, 1000).breakEvenUnits).toBeNull();
    expect(breakEven(200, 300, 1000).breakEvenUnits).toBeNull();
  });
});

describe("profitability", () => {
  it("operating profit = Q(P-v) - F = 60000, margin 15%", () => {
    const s = analyse(base).steadyState;
    expect(s.operatingProfit).toBe(60_000);
    expect(s.margin).toBeCloseTo(0.15);
  });
  it("margin of safety = (800-500)/800 and DOL = 160000/60000", () => {
    const s = analyse(base);
    expect(s.marginOfSafety).toBeCloseTo(0.375);
    expect(s.operatingLeverage).toBeCloseTo(160_000 / 60_000);
  });
  it("zero volume gives loss equal to fixed costs", () => {
    expect(analyse({ ...base, monthlyUnits: 0 }).steadyState.operatingProfit).toBe(-100_000);
  });
});

describe("investment", () => {
  it("pays back in month 4 (240000 / 60000), ROI over 12 months = 3x", () => {
    const s = analyse(base);
    expect(s.paybackMonth).toBe(4);
    expect(s.roi).toBeCloseTo(720_000 / 240_000);
  });
  it("returns null payback when never recovered", () => {
    expect(analyse({ ...base, monthlyUnits: 400 }).paybackMonth).toBeNull();
  });
  it("working capital delays cash recovery", () => {
    const s = analyse({ ...base, workingCapitalMonths: 1 });
    expect(s.projection[0].workingCapitalChange).toBe(240_000);
    expect(s.projection[0].cashFlow).toBe(60_000 - 240_000);
    expect(s.paybackMonth!).toBeGreaterThan(4);
  });
  it("ramp is linear and reaches 1", () => {
    expect(rampShare(1, 4, 0.4)).toBeCloseTo(0.4);
    expect(rampShare(4, 4, 0.4)).toBe(1);
    expect(rampShare(2, 4, 0.4)).toBeCloseTo(0.6);
  });
  it("NPV with 0% discount equals total cash less investment", () => {
    const s = analyse({ ...base, monthlyDiscountRate: 0 });
    expect(s.npv).toBeCloseTo(720_000 - 240_000);
  });
});

describe("elasticity", () => {
  it("+10% price with e=-2 cuts units by 1/1.1^2", () => {
    const i = { ...base, elasticity: -2 };
    expect(unitsAtPrice(i, 550)).toBeCloseTo(800 / 1.21);
  });
  it("capacity caps units", () => {
    expect(unitsAtPrice({ ...base, capacityUnits: 600 }, 500)).toBe(600);
  });
});

describe("sensitivity & scenarios", () => {
  it("price is the most sensitive driver, and volume swings are symmetric", () => {
    const t = sensitivity(base, 0.2);
    expect(t[0].driver).toBe("price");
    const vol = t.find(x => x.driver === "volume")!;
    expect(vol.high - vol.base).toBeCloseTo(32_000); // +160 units x CM 200
    expect(vol.base - vol.low).toBeCloseTo(32_000);
  });
  it("pessimistic < base < optimistic profit", () => {
    const s = scenarios(base);
    expect(s.pessimistic.steadyState.operatingProfit).toBeLessThan(s.base.steadyState.operatingProfit);
    expect(s.base.steadyState.operatingProfit).toBeLessThan(s.optimistic.steadyState.operatingProfit);
  });
});

describe("warnings", () => {
  it("flags price below cost as critical", () => {
    const i = { ...base, price: 250 };
    expect(warnings(i, analyse(i)).some(w => w.level === "critical")).toBe(true);
  });
  it("flags volume below break-even", () => {
    const i = { ...base, monthlyUnits: 400 };
    expect(warnings(i, analyse(i)).some(w => w.message.includes("below break-even"))).toBe(true);
  });
});

describe("annual ROI", () => {
  it("12 x 60,000 / 240,000 = 300%; null with no investment; negative when loss-making", () => {
    expect(analyse(base).annualRoi).toBeCloseTo(3);
    expect(analyse({ ...base, initialInvestment: 0 }).annualRoi).toBeNull();
    expect(analyse({ ...base, monthlyUnits: 400 }).annualRoi).toBeCloseTo((12 * -20_000) / 240_000);
  });
});

describe("price-linked variable costs", () => {
  const i: ModelInputs = { ...base, price: 1000, variableCostPerUnit: 400, variablePctOfPrice: 0.1, monthlyFixedCosts: 100_000, monthlyUnits: 400 };
  it("effective variable cost = 400 + 10% of 1000 = 500; break-even = 100000/500 = 200", () => {
    expect(analyse(i).breakEven.breakEvenUnits).toBe(200);
  });
  it("price shock re-scales the fee: at +20% price, cost is 400+120, contribution 680", () => {
    const t = sensitivity(i, 0.2).find(x => x.driver === "price")!;
    expect(t.high).toBeCloseTo(400 * 680 - 100_000);
  });
});
