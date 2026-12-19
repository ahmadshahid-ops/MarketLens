import { describe, it, expect } from "vitest";
import { testimonials } from "./testimonials";

describe("testimonials", () => {
  it("every entry has a quote, a name and recorded consent", () => {
    for (const t of testimonials) {
      expect(t.quote.trim().length).toBeGreaterThan(10);
      expect(t.name.trim().length).toBeGreaterThan(1);
      expect(t.consent).toBe(true);
    }
  });
});

describe("real testimonials list", () => {
  it("never contains the invented preview samples", async () => {
    const { sampleTestimonials } = await import("./sampleTestimonials");
    const sampleQuotes = new Set(sampleTestimonials.map(s => s.quote));
    expect(testimonials.some(t => sampleQuotes.has(t.quote))).toBe(false);
  });
});
