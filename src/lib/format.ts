import type { KpiFormat } from "./types";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const number = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export function formatValue(value: number, format: KpiFormat, opts: { compact?: boolean } = {}) {
  if (format === "currency") return (opts.compact ? compactCurrency : currency).format(value);
  if (format === "percent") return `${(value * 100).toFixed(value < 0.1 ? 2 : 1)}%`;
  return (opts.compact ? compact : number).format(value);
}

export const formatCurrency = (v: number) => currency.format(v);
export const formatCompactCurrency = (v: number) => compactCurrency.format(v);
export const formatCompact = (v: number) => compact.format(v);
export const formatNumber = (v: number) => number.format(v);

/** Relative change from previous to current, or null when there is no baseline. */
export function percentChange(current: number, previous: number): number | null {
  if (!previous) return null;
  return (current - previous) / previous;
}

export function formatChange(change: number) {
  const pct = Math.abs(change * 100);
  return `${change >= 0 ? "+" : "−"}${pct < 10 ? pct.toFixed(1) : pct.toFixed(0)}%`;
}

export function formatDate(iso: string, bucket: "day" | "month" = "day") {
  const d = new Date(iso);
  return bucket === "month"
    ? d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" })
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
