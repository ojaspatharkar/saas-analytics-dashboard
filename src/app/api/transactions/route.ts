import type { NextRequest } from "next/server";
import { getTransactions } from "@/lib/data";
import { parseQuery, queryTransactions, toCsv } from "@/lib/query";

/**
 * GET /api/transactions?range=30d&q=&status=paid&sort=amount&dir=desc&page=1
 * Add `format=csv` to download every matching row as CSV.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = parseQuery(params);
  const all = getTransactions();

  if (params.get("format") === "csv") {
    const { rows } = queryTransactions(all, { ...query, page: 1, pageSize: all.length });
    return new Response(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="transactions-${query.range}.csv"`,
      },
    });
  }

  await new Promise((r) => setTimeout(r, 250));
  return Response.json(queryTransactions(all, query));
}
