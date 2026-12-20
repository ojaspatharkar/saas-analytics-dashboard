export const RANGES = ["7d", "30d", "90d", "12m"] as const;
export type Range = (typeof RANGES)[number];

export const RANGE_LABELS: Record<Range, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

export type KpiFormat = "currency" | "number" | "percent";

export interface Kpi {
  key: "revenue" | "activeUsers" | "conversion" | "churn";
  label: string;
  value: number;
  previous: number;
  format: KpiFormat;
  /** True when a lower value is the good direction (e.g. churn). */
  lowerIsBetter?: boolean;
  spark: number[];
}

export interface SeriesPoint {
  /** ISO date of the bucket start. */
  date: string;
  current: number;
  previous: number;
}

export interface CategoryValue {
  name: string;
  value: number;
  previous: number;
}

export interface MetricsResponse {
  range: Range;
  bucket: "day" | "month";
  kpis: Kpi[];
  revenue: SeriesPoint[];
  channels: CategoryValue[];
  plans: CategoryValue[];
}

export const STATUSES = ["paid", "pending", "failed", "refunded"] as const;
export type Status = (typeof STATUSES)[number];

export const PLANS = ["Starter", "Growth", "Business", "Enterprise"] as const;
export type Plan = (typeof PLANS)[number];

export interface Transaction {
  id: string;
  customer: string;
  email: string;
  plan: Plan;
  amount: number;
  status: Status;
  date: string;
}

export const SORT_KEYS = ["date", "amount", "customer"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface TransactionQuery {
  range: Range;
  q: string;
  status: Status | "all";
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface TransactionsResponse {
  rows: Transaction[];
  total: number;
  page: number;
  pageSize: number;
}
