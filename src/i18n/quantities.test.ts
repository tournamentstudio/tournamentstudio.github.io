import { describe, expect, it } from "vitest";
import { formatBytes, formatDays, formatMinutes } from "./quantities";
import { localeCodes } from "./locales";

describe("readable quantities", () => {
  it("uses singular and plural units instead of joining English fragments", () => {
    expect(formatDays(1, "en")).toBe("1 day");
    expect(formatDays(3, "en")).toBe("3 days");
    expect(formatMinutes(1, "en")).toBe("1 minute");
    expect(formatDays(1, "it")).toBe("1 giorno");
    expect(formatDays(3, "it")).toBe("3 giorni");
    expect(formatDays(1, "es")).toBe("1 día");
    expect(formatDays(3, "es")).toBe("3 días");
  });
  it("formats decimal storage quantities and Persian digits", () => {
    expect(formatBytes(1_500, "en")).toContain("1.5");
    expect(formatBytes(1_500, "it")).toContain("1,5");
    expect(formatBytes(1_500_000, "fa", "megabyte")).toContain("۱٫۵");
    expect(formatDays(7, "fa")).toContain("۷");
  });
  it.each(localeCodes)("formats sizes and durations for %s", (locale) => {
    for (const result of [
      formatBytes(0, locale),
      formatBytes(2_500_000, locale, "megabyte"),
      formatDays(2, locale),
      formatMinutes(15, locale),
    ]) {
      expect(result).not.toMatch(/NaN|undefined/);
      expect(result.length).toBeGreaterThan(1);
    }
  });
});
