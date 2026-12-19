import { describe, it, expect } from "vitest";
import { analyse, ModelInputs } from "./engine";
import { workings } from "./workings";

const i: ModelInputs = { price: 500, variableCostPerUnit: 300, monthlyFixedCosts: 100_000, monthlyUnits: 800, initialInvestment: 240_000,
  horizonMonths: 12, rampMonths: 1, startingVolumeShare: 1, workingCapitalMonths: 0, monthlyDiscountRate: 0.01 };
describe("workings", () => {
  const rows = Object.fromEntries(workings(i, analyse(i)).map(r => [r.label, r]));
  it("shows the substituted numbers and correct results", () => {
    expect(rows["Break-even units"].working).toBe("100,000 ÷ 200");
    expect(rows["Break-even units"].result).toContain("500");
    expect(rows["Operating profit"].result).toBe("Rs 60,000.00");
    expect(rows["Margin of safety"].result).toBe("37.5%");
    expect(rows["Payback month"].result).toBe("Month 4");
    expect(rows["Return on investment (over the period)"].result).toBe("300.0%");
    expect(rows["Annual return on investment"].result).toBe("300.0%");   // 12 x 60,000 / 240,000
    expect(rows["Net present value"]).toBeDefined();
  });
  it("reports n/a instead of nonsense when price <= cost", () => {
    const bad = { ...i, price: 250 };
    const r = Object.fromEntries(workings(bad, analyse(bad)).map(x => [x.label, x]));
    expect(r["Break-even units"].result).toBe("n/a");
  });
});
