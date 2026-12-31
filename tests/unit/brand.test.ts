import { describe, expect, it } from "vitest";
import { BRAND, BRAND_COLORS, SUBSCRIPTION_PLANS } from "../../src/lib/brand";

describe("brand identity", () => {
  it("uses the official product name and tagline", () => {
    expect(BRAND.name).toBe("MAESTRO.ONLINE");
    expect(BRAND.tagline).toBe("Teach Smarter. Achieve More.");
  });

  it("uses the official brand colors", () => {
    expect(BRAND_COLORS.navy).toBe("#101C32");
    expect(BRAND_COLORS.mint).toBe("#56D6C2");
    expect(BRAND_COLORS.background).toBe("#F3F6FA");
  });

  it("publishes the required subscription prices", () => {
    expect(SUBSCRIPTION_PLANS.trial.pricePhp).toBe(0);
    expect(SUBSCRIPTION_PLANS.trial.studentSlots).toBe(50);
    expect(SUBSCRIPTION_PLANS.teacher.pricePhp).toBe(299);
    expect(SUBSCRIPTION_PLANS.teacher.studentSlots).toBe(50);
  });
});
