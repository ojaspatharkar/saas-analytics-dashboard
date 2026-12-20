import type { NextRequest } from "next/server";
import { getMetrics } from "@/lib/data";
import { parseQuery } from "@/lib/query";

/** GET /api/metrics?range=30d — KPIs and chart series for the overview. */
export async function GET(request: NextRequest) {
  const { range } = parseQuery(request.nextUrl.searchParams);
  // A little latency so loading states are visible in the demo.
  await new Promise((r) => setTimeout(r, 350));
  return Response.json(getMetrics(range));
}
