import type { Locale } from "../domain/types";
import { localeTag } from "./locales";

export function formatDays(value: number, locale: Locale): string {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "unit",
    unit: "day",
    unitDisplay: "long",
  }).format(value);
}

export function formatMinutes(value: number, locale: Locale): string {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "unit",
    unit: "minute",
    unitDisplay: "long",
  }).format(value);
}

export function formatBytes(
  value: number,
  locale: Locale,
  unit: "kilobyte" | "megabyte" = "kilobyte",
): string {
  return new Intl.NumberFormat(localeTag(locale), {
    style: "unit",
    unit,
    unitDisplay: "short",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / (unit === "megabyte" ? 1_000_000 : 1_000));
}
