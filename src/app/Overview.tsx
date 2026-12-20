"use client";

import Link from "next/link";
import { useDashboardParams, useMetrics } from "@/lib/api";
import { RANGE_LABELS } from "@/lib/types";
import {
  CategoryTable,
  ChannelsChart,
  PlansChart,
  RevenueChart,
  RevenueLegend,
  RevenueTable,
} from "@/components/charts";
import { KpiCard, KpiCardSkeleton } from "@/components/KpiCard";
import { TransactionsTable } from "@/components/TransactionsTable";
import { Card, ChartCard, ErrorState, PageHeader, RangePicker, Skeleton } from "@/components/ui";

export function Overview() {
  const { query, update } = useDashboardParams();
  const { data, isPending, isError, refetch, isFetching } = useMetrics(query.range);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Overview"
        description={`How the business is doing · ${RANGE_LABELS[query.range]}`}
        actions={<RangePicker value={query.range} onChange={(range) => update({ range })} />}
      />

      {isError ? (
        <Card>
          <ErrorState message="Couldn't load metrics." onRetry={() => refetch()} />
        </Card>
      ) : (
        <div className={`flex flex-col gap-6 transition-opacity ${isFetching && !isPending ? "opacity-70" : ""}`} aria-busy={isFetching}>
          <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isPending
              ? Array.from({ length: 4 }, (_, i) => <KpiCardSkeleton key={i} />)
              : data.kpis.map((k) => <KpiCard key={k.key} kpi={k} />)}
          </section>

          <div className="grid gap-6 xl:grid-cols-3">
            {isPending ? (
              <>
                <Card className="p-5 xl:col-span-2"><Skeleton className="h-80" /></Card>
                <Card className="p-5"><Skeleton className="h-80" /></Card>
              </>
            ) : (
              <>
                <ChartCard
                  className="xl:col-span-2"
                  title="Revenue"
                  subtitle={data.bucket === "month" ? "Monthly, vs the same months a year earlier · latest month is month to date" : "Daily, vs the previous period"}
                  legend={<RevenueLegend />}
                  chart={<RevenueChart data={data.revenue} bucket={data.bucket} />}
                  table={<RevenueTable data={data.revenue} bucket={data.bucket} />}
                />
                <ChartCard
                  title="MRR by plan"
                  subtitle="Share of recurring revenue"
                  chart={<PlansChart data={data.plans} />}
                  table={<CategoryTable data={data.plans} caption="MRR by plan" unit="currency" />}
                />
              </>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            {isPending ? (
              <Card className="p-5"><Skeleton className="h-72" /></Card>
            ) : (
              <ChartCard
                title="Traffic by channel"
                subtitle="Visitors, sorted by volume"
                chart={<ChannelsChart data={data.channels} />}
                table={<CategoryTable data={data.channels} caption="Visitors by channel" unit="number" />}
              />
            )}
            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-fg">Recent transactions</h2>
                <Link
                  href={`/transactions${query.range !== "30d" ? `?range=${query.range}` : ""}`}
                  className="rounded text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  View all →
                </Link>
              </div>
              <TransactionsTable query={query} compact />
            </Card>
          </div>
        </div>
      )}
    </main>
  );
}
