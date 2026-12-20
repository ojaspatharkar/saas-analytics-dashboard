"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { parseQuery, toSearchParams } from "./query";
import type { MetricsResponse, Range, TransactionQuery, TransactionsResponse } from "./types";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export function useMetrics(range: Range) {
  return useQuery({
    queryKey: ["metrics", range],
    queryFn: () => getJson<MetricsResponse>(`/api/metrics?range=${range}`),
  });
}

export function useTransactions(query: TransactionQuery) {
  const qs = toSearchParams(query);
  // The API's default range differs from "unset", so always send it.
  qs.set("range", query.range);
  return useQuery({
    queryKey: ["transactions", query],
    queryFn: () => getJson<TransactionsResponse>(`/api/transactions?${qs}`),
    placeholderData: keepPreviousData,
  });
}

/**
 * Dashboard state lives in the URL, so every view is shareable and survives a reload.
 * `update` merges changes and resets to page 1 unless the page itself changed.
 */
export function useDashboardParams() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const query = useMemo(() => parseQuery(new URLSearchParams(params.toString())), [params]);

  const update = useCallback(
    (changes: Partial<TransactionQuery>) => {
      const next = { ...query, ...changes };
      if (!("page" in changes)) next.page = 1;
      const qs = toSearchParams(next).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [query, router, pathname],
  );

  return { query, update };
}
