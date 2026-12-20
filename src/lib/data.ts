/**
 * Deterministic mock data. Every value is a pure function of the date, so the
 * numbers stay stable between requests and always end "today".
 */
import {
  PLANS,
  type CategoryValue,
  type Kpi,
  type MetricsResponse,
  type Range,
  type SeriesPoint,
  type Status,
  type Transaction,
} from "./types";

const DAY = 86_400_000;

/** Small fast seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayIndex = (d: Date) => Math.floor(d.getTime() / DAY);
const isoDay = (i: number) => new Date(i * DAY).toISOString().slice(0, 10);

interface Day {
  i: number;
  revenue: number;
  visitors: number;
  signups: number;
  activeUsers: number;
  churned: number;
  customers: number;
}

/** One day of metrics. Gentle growth, a weekend dip and some noise. */
export function day(i: number): Day {
  const r = rng(i * 7919);
  const t = i - 19_000; // days since early 2022
  const growth = 1 + t * 0.0011;
  const weekday = new Date(i * DAY).getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const season = 1 + 0.06 * Math.sin((2 * Math.PI * t) / 365);
  const noise = () => 0.88 + r() * 0.24;

  const visitors = Math.round(4200 * growth * weekend * season * noise());
  const signups = Math.round(visitors * (0.031 + r() * 0.012));
  const customers = Math.round(1800 * growth);
  return {
    i,
    visitors,
    signups,
    revenue: Math.round(5200 * growth * weekend * season * noise()),
    activeUsers: Math.round(9500 * growth * weekend * noise()),
    churned: Math.round(customers * (0.0009 + r() * 0.0006)),
    customers,
  };
}

const RANGE_DAYS: Record<Range, number> = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };

function window(range: Range, today: number, offset = 0) {
  const n = RANGE_DAYS[range];
  const end = today - offset * n;
  return Array.from({ length: n }, (_, k) => day(end - n + 1 + k));
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);

/** Groups days into calendar-month buckets (used for the 12-month view). */
function byMonth(days: Day[], pick: (d: Day) => number) {
  const buckets = new Map<string, number>();
  for (const d of days) {
    const key = isoDay(d.i).slice(0, 7) + "-01";
    buckets.set(key, (buckets.get(key) ?? 0) + pick(d));
  }
  return [...buckets.entries()].map(([date, value]) => ({ date, value }));
}

function kpis(cur: Day[], prev: Day[], range: Range): Kpi[] {
  const spark = (pick: (d: Day) => number) =>
    range === "12m" ? byMonth(cur, pick).slice(-12).map((b) => b.value) : cur.map(pick);
  const ratioSpark = (num: (d: Day) => number, den: (d: Day) => number) => {
    if (range !== "12m") return cur.map((d) => num(d) / den(d));
    const n = byMonth(cur, num).slice(-12);
    const m = byMonth(cur, den).slice(-12);
    return n.map((b, k) => b.value / m[k]!.value);
  };
  const conv = (ds: Day[]) => sum(ds.map((d) => d.signups)) / sum(ds.map((d) => d.visitors));
  // Normalised to a 30-day rate so every range is comparable.
  const churn = (ds: Day[]) => ((sum(ds.map((d) => d.churned)) / avg(ds.map((d) => d.customers))) * 30) / ds.length;

  return [
    {
      key: "revenue",
      label: "Revenue",
      format: "currency",
      value: sum(cur.map((d) => d.revenue)),
      previous: sum(prev.map((d) => d.revenue)),
      spark: spark((d) => d.revenue),
    },
    {
      key: "activeUsers",
      label: "Avg. daily active users",
      format: "number",
      value: Math.round(avg(cur.map((d) => d.activeUsers))),
      previous: Math.round(avg(prev.map((d) => d.activeUsers))),
      spark: spark((d) => d.activeUsers),
    },
    {
      key: "conversion",
      label: "Visitor → signup",
      format: "percent",
      value: conv(cur),
      previous: conv(prev),
      spark: ratioSpark((d) => d.signups, (d) => d.visitors),
    },
    {
      key: "churn",
      label: "Monthly churn",
      format: "percent",
      lowerIsBetter: true,
      value: churn(cur),
      previous: churn(prev),
      spark: ratioSpark((d) => d.churned * 30, (d) => d.customers),
    },
  ];
}

const CHANNELS = [
  ["Organic search", 0.34],
  ["Direct", 0.22],
  ["Referral", 0.15],
  ["Paid ads", 0.13],
  ["Social", 0.09],
  ["Email", 0.07],
] as const;

function channels(cur: Day[], prev: Day[]): CategoryValue[] {
  const split = (ds: Day[], share: number, k: number) => {
    const r = rng(ds[0]!.i + k * 31);
    return Math.round(sum(ds.map((d) => d.visitors)) * share * (0.93 + r() * 0.14));
  };
  return CHANNELS.map(([name, share], k) => ({
    name,
    value: split(cur, share, k),
    previous: split(prev, share, k),
  })).sort((a, b) => b.value - a.value);
}

const PLAN_SHARE: Record<string, number> = { Starter: 0.14, Growth: 0.31, Business: 0.33, Enterprise: 0.22 };

function plans(cur: Day[], prev: Day[]): CategoryValue[] {
  const mrr = (ds: Day[], share: number) => Math.round((sum(ds.map((d) => d.revenue)) / ds.length) * 30 * share);
  // Each plan moves differently: Starter shrinks as customers upgrade, Enterprise grows fastest.
  const drift: Record<string, number> = { Starter: 1.03, Growth: 0.97, Business: 0.95, Enterprise: 0.9 };
  return PLANS.map((p) => ({ name: p, value: mrr(cur, PLAN_SHARE[p]!), previous: mrr(prev, PLAN_SHARE[p]! * drift[p]!) }));
}

function revenueSeries(cur: Day[], prev: Day[], range: Range): SeriesPoint[] {
  if (range === "12m") {
    const c = byMonth(cur, (d) => d.revenue);
    const p = byMonth(prev, (d) => d.revenue);
    // Drop partial first month so buckets compare like with like.
    const n = Math.min(c.length, p.length, 12);
    return c.slice(-n).map((b, k) => ({ date: b.date, current: b.value, previous: p.slice(-n)[k]!.value }));
  }
  return cur.map((d, k) => ({ date: isoDay(d.i), current: d.revenue, previous: prev[k]!.revenue }));
}

export function getMetrics(range: Range, now = new Date()): MetricsResponse {
  const today = dayIndex(now);
  const cur = window(range, today, 0);
  const prev = window(range, today, 1);
  return {
    range,
    bucket: range === "12m" ? "month" : "day",
    kpis: kpis(cur, prev, range),
    revenue: revenueSeries(cur, prev, range),
    channels: channels(cur, prev),
    plans: plans(cur, prev),
  };
}

/* ---------------- Transactions ---------------- */

const FIRST = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Ananya", "Vikram", "Isha", "Arjun", "Saanvi", "Liam", "Emma", "Noah", "Olivia", "Mateo", "Sofia", "Yuki", "Hana", "Lucas", "Amara"];
const LAST = ["Sharma", "Iyer", "Mehta", "Kapoor", "Nair", "Reddy", "Patel", "Singh", "Rao", "Joshi", "Smith", "Garcia", "Müller", "Rossi", "Tanaka", "Kim", "Silva", "Okafor", "Martin", "Novak"];
const COMPANIES = ["northwind", "acme", "globex", "initech", "umbrella", "hooli", "stark", "wayne", "tyrell", "soylent"];
const PRICE: Record<string, number> = { Starter: 29, Growth: 99, Business: 299, Enterprise: 1200 };

/** About 900 transactions over the past ~13 months, newest first. */
export function getTransactions(now = new Date()): Transaction[] {
  const today = dayIndex(now);
  const out: Transaction[] = [];
  for (let d = today; d > today - 400; d--) {
    const r = rng(d * 104_729);
    const count = 1 + Math.floor(r() * 4);
    for (let k = 0; k < count; k++) {
      const first = FIRST[Math.floor(r() * FIRST.length)]!;
      const last = LAST[Math.floor(r() * LAST.length)]!;
      const roll = r();
      const plan = roll < 0.4 ? "Starter" : roll < 0.72 ? "Growth" : roll < 0.93 ? "Business" : "Enterprise";
      const seats = plan === "Enterprise" ? 1 : 1 + Math.floor(r() * 5);
      const s = r();
      const status: Status = s < 0.84 ? "paid" : s < 0.92 ? "pending" : s < 0.97 ? "failed" : "refunded";
      out.push({
        id: `TX-${String(d).slice(-4)}${k}`,
        customer: `${first} ${last}`,
        email: `${first.toLowerCase()}.${last.toLowerCase().replace("ü", "u")}@${COMPANIES[Math.floor(r() * COMPANIES.length)]}.com`,
        plan,
        amount: PRICE[plan]! * seats,
        status,
        date: new Date(d * DAY + Math.floor(r() * DAY)).toISOString(),
      });
    }
  }
  return out;
}

export { RANGE_DAYS };
