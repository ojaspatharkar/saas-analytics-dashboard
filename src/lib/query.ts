import { RANGE_DAYS } from "./data";
import {
  RANGES,
  SORT_KEYS,
  STATUSES,
  type Range,
  type Transaction,
  type TransactionQuery,
  type TransactionsResponse,
} from "./types";

const DAY = 86_400_000;

export const DEFAULT_QUERY: TransactionQuery = {
  range: "30d",
  q: "",
  status: "all",
  sort: "date",
  dir: "desc",
  page: 1,
  pageSize: 10,
};

const oneOf = <T extends string>(list: readonly T[], v: string | null, fallback: T): T =>
  v !== null && (list as readonly string[]).includes(v) ? (v as T) : fallback;

/** Reads the dashboard state from URL search params, ignoring anything invalid. */
export function parseQuery(params: URLSearchParams): TransactionQuery {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  return {
    range: oneOf(RANGES, params.get("range"), DEFAULT_QUERY.range),
    q: (params.get("q") ?? "").slice(0, 100),
    status: oneOf(["all", ...STATUSES] as const, params.get("status"), "all"),
    sort: oneOf(SORT_KEYS, params.get("sort"), DEFAULT_QUERY.sort),
    dir: oneOf(["asc", "desc"] as const, params.get("dir"), DEFAULT_QUERY.dir),
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: [5, 10, 25, 50].includes(pageSize) ? pageSize : DEFAULT_QUERY.pageSize,
  };
}

/** Writes only the values that differ from the defaults, so URLs stay short. */
export function toSearchParams(query: Partial<TransactionQuery>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== DEFAULT_QUERY[key as keyof TransactionQuery] && value !== "") {
      params.set(key, String(value));
    }
  }
  return params;
}

export function inRange(t: Transaction, range: Range, now: Date) {
  return now.getTime() - new Date(t.date).getTime() < RANGE_DAYS[range] * DAY;
}

/** Filters, sorts and paginates transactions. Pure, so the API and the tests share it. */
export function queryTransactions(all: Transaction[], query: TransactionQuery, now = new Date()): TransactionsResponse {
  const q = query.q.trim().toLowerCase();
  const filtered = all.filter(
    (t) =>
      inRange(t, query.range, now) &&
      (query.status === "all" || t.status === query.status) &&
      (!q || t.customer.toLowerCase().includes(q) || t.email.includes(q) || t.id.toLowerCase().includes(q)),
  );

  const sign = query.dir === "asc" ? 1 : -1;
  filtered.sort((a, b) => {
    if (query.sort === "amount") return (a.amount - b.amount) * sign;
    if (query.sort === "customer") return a.customer.localeCompare(b.customer) * sign;
    return a.date.localeCompare(b.date) * sign;
  });

  const lastPage = Math.max(1, Math.ceil(filtered.length / query.pageSize));
  const page = Math.min(query.page, lastPage);
  const start = (page - 1) * query.pageSize;
  return {
    rows: filtered.slice(start, start + query.pageSize),
    total: filtered.length,
    page,
    pageSize: query.pageSize,
  };
}

/** Turns rows into CSV, quoting fields that need it. */
export function toCsv(rows: Transaction[]): string {
  const header = ["id", "customer", "email", "plan", "amount", "status", "date"] as const;
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return [header.join(","), ...rows.map((r) => header.map((h) => esc(r[h])).join(","))].join("\n");
}
