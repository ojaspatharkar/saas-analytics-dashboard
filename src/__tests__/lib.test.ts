import { describe, expect, it } from "vitest";
import { getMetrics, getTransactions } from "@/lib/data";
import { formatChange, formatValue, percentChange } from "@/lib/format";
import { DEFAULT_QUERY, parseQuery, queryTransactions, toCsv, toSearchParams } from "@/lib/query";
import type { Transaction } from "@/lib/types";

const NOW = new Date("2026-12-20T12:00:00Z");

describe("parseQuery", () => {
  it("returns defaults for an empty URL", () => {
    expect(parseQuery(new URLSearchParams())).toEqual(DEFAULT_QUERY);
  });

  it("reads valid values", () => {
    const q = parseQuery(new URLSearchParams("range=7d&status=failed&sort=amount&dir=asc&page=3&pageSize=25&q=meera"));
    expect(q).toMatchObject({ range: "7d", status: "failed", sort: "amount", dir: "asc", page: 3, pageSize: 25, q: "meera" });
  });

  it("ignores invalid values instead of crashing", () => {
    const q = parseQuery(new URLSearchParams("range=5y&status=lost&sort=evil&dir=up&page=-2&pageSize=999"));
    expect(q).toEqual(DEFAULT_QUERY);
  });
});

describe("toSearchParams", () => {
  it("omits defaults so shared URLs stay short", () => {
    expect(toSearchParams(DEFAULT_QUERY).toString()).toBe("");
    expect(toSearchParams({ ...DEFAULT_QUERY, range: "90d", status: "paid" }).toString()).toBe("range=90d&status=paid");
  });

  it("round-trips through parseQuery", () => {
    const q = { ...DEFAULT_QUERY, range: "12m" as const, q: "acme", sort: "customer" as const, dir: "asc" as const, page: 2 };
    expect(parseQuery(toSearchParams(q))).toEqual(q);
  });
});

describe("queryTransactions", () => {
  const all = getTransactions(NOW);

  it("filters by date range, status and search", () => {
    const res = queryTransactions(all, { ...DEFAULT_QUERY, range: "90d", status: "failed", q: "a", pageSize: 50 }, NOW);
    expect(res.total).toBeGreaterThan(0);
    for (const t of res.rows) {
      expect(t.status).toBe("failed");
      expect(NOW.getTime() - new Date(t.date).getTime()).toBeLessThan(90 * 86_400_000);
    }
  });

  it("sorts by amount ascending and descending", () => {
    const asc = queryTransactions(all, { ...DEFAULT_QUERY, sort: "amount", dir: "asc", pageSize: 50 }, NOW).rows;
    const desc = queryTransactions(all, { ...DEFAULT_QUERY, sort: "amount", dir: "desc", pageSize: 50 }, NOW).rows;
    expect(asc.map((t) => t.amount)).toEqual([...asc.map((t) => t.amount)].sort((a, b) => a - b));
    expect(desc[0]!.amount).toBeGreaterThanOrEqual(desc[desc.length - 1]!.amount);
  });

  it("paginates and clamps an out-of-range page to the last page", () => {
    const page1 = queryTransactions(all, { ...DEFAULT_QUERY, pageSize: 10 }, NOW);
    expect(page1.rows).toHaveLength(10);
    const far = queryTransactions(all, { ...DEFAULT_QUERY, page: 9999, pageSize: 10 }, NOW);
    expect(far.page).toBe(Math.ceil(far.total / 10));
    expect(far.rows.length).toBeGreaterThan(0);
  });

  it("returns an empty result for a search with no matches", () => {
    const res = queryTransactions(all, { ...DEFAULT_QUERY, q: "zzzz-nobody" }, NOW);
    expect(res).toMatchObject({ total: 0, rows: [], page: 1 });
  });
});

describe("toCsv", () => {
  it("escapes commas and quotes", () => {
    const row: Transaction = { id: "TX-1", customer: 'Ana "AJ", Jr', email: "a@b.com", plan: "Growth", amount: 99, status: "paid", date: "2026-01-01" };
    expect(toCsv([row]).split("\n")[1]).toBe('TX-1,"Ana ""AJ"", Jr",a@b.com,Growth,99,paid,2026-01-01');
  });
});

describe("mock data", () => {
  it("is deterministic for the same day", () => {
    expect(getMetrics("30d", NOW)).toEqual(getMetrics("30d", NOW));
  });

  it("has one point per day, or 12 months for the yearly view", () => {
    expect(getMetrics("7d", NOW).revenue).toHaveLength(7);
    expect(getMetrics("90d", NOW).revenue).toHaveLength(90);
    const year = getMetrics("12m", NOW);
    expect(year.bucket).toBe("month");
    expect(year.revenue).toHaveLength(12);
  });

  it("keeps churn as a comparable monthly rate across ranges", () => {
    const churn = (r: "7d" | "90d" | "12m") => getMetrics(r, NOW).kpis.find((k) => k.key === "churn")!.value;
    expect(churn("7d")).toBeGreaterThan(0.01);
    expect(churn("12m")).toBeLessThan(0.08);
    expect(Math.abs(churn("90d") - churn("12m"))).toBeLessThan(0.02);
  });
});

describe("formatting", () => {
  it("formats KPI values", () => {
    expect(formatValue(404554, "currency")).toBe("$404,554");
    expect(formatValue(0.0362, "percent")).toBe("3.62%");
    expect(formatValue(25720, "number")).toBe("25,720");
  });

  it("computes and formats change", () => {
    expect(percentChange(110, 100)).toBeCloseTo(0.1);
    expect(percentChange(5, 0)).toBeNull();
    expect(formatChange(0.021)).toBe("+2.1%");
    expect(formatChange(-0.17)).toBe("−17%");
  });
});
