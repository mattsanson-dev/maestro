import { describe, expect, it } from "vitest";
import {
  attendancePercentage,
  averageCategory,
  computeFinalGrade,
  validateWeights,
} from "@/lib/calculations/grades";

describe("grade calculations", () => {
  it("requires weights to total 100", () => {
    expect(validateWeights([30, 50, 20])).toBe(true);
    expect(validateWeights([30, 50, 10])).toBe(false);
  });

  it("ignores missing scores instead of treating them as zero", () => {
    expect(averageCategory([10, null, 20], 20)).toBe(75);
    expect(averageCategory([null, null], 20)).toBeNull();
  });

  it("returns incomplete when a category has no scores", () => {
    expect(
      computeFinalGrade([
        { name: "Written Work", weight: 30, scores: [18], maxScore: 20 },
        { name: "Performance Tasks", weight: 50, scores: [null], maxScore: 50 },
        { name: "Quarterly Assessment", weight: 20, scores: [40], maxScore: 50 },
      ]),
    ).toBeNull();
  });

  it("computes a weighted final grade", () => {
    expect(
      computeFinalGrade([
        { name: "Written Work", weight: 30, scores: [20], maxScore: 20 },
        { name: "Performance Tasks", weight: 50, scores: [40], maxScore: 50 },
        { name: "Quarterly Assessment", weight: 20, scores: [45], maxScore: 50 },
      ]),
    ).toBe(88);
  });

  it("calculates attendance percentage from present-like records", () => {
    expect(attendancePercentage(9, 10)).toBe(90);
    expect(attendancePercentage(0, 0)).toBe(0);
  });
});
