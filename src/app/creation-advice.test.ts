import { describe, expect, it } from "vitest";
import { advisorPlans } from "./advisor-plans";
import { creationAdvice } from "./creation-advice";

describe("format comparisons within creation", () => {
  it.each([2, 3, 7, 8, 13, 16, 17, 127, 128, 129, 512])(
    "reuses three actual advisor plans for %i entrants",
    (count) => {
      const options = creationAdvice(count, 20, 3);
      const original = advisorPlans(count, 20, 3);
      expect(options).toHaveLength(3);
      for (const option of options) {
        expect(original).toContainEqual(option);
        expect(option.plan.count).toBe(count);
      }
      if (count > 128)
        expect(
          options.some((option) => option.plan.format === "round-robin"),
        ).toBe(false);
    },
  );
  it.each([
    [undefined, 15, 2],
    [1, 15, 2],
    [2.5, 15, 2],
    [513, 15, 2],
    [8, 0, 2],
    [8, 1500, 2],
    [8, NaN, 2],
    [8, 15, 0],
    [8, 15, 1.5],
    [8, 15, 65],
  ])(
    "keeps invalid drafts editable without producing estimates",
    (count, minutes, resources) => {
      expect(creationAdvice(count, minutes!, resources!)).toEqual([]);
    },
  );
});
