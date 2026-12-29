import { describe, expect, it } from "vitest";
import {
  MARKETING_NAV,
  WORKSPACE_NAV,
  WORKSPACE_NAV_GROUPS,
  getNavItem,
} from "../../src/lib/navigation";

describe("navigation", () => {
  it("includes the required marketing sections", () => {
    expect(MARKETING_NAV.map((item) => item.label)).toEqual([
      "Features",
      "Maestro Snap",
      "How It Works",
      "Pricing",
      "FAQ",
    ]);
  });

  it("includes every workspace module", () => {
    expect(WORKSPACE_NAV).toHaveLength(15);
    expect(getNavItem("/dashboard")?.label).toBe("Dashboard");
    expect(getNavItem("/offline-center")?.label).toBe("Offline and Sync Center");
  });

  it("keeps four primary mobile destinations", () => {
    expect(WORKSPACE_NAV_GROUPS.mobilePrimary).toHaveLength(4);
  });
});
