"use client";

import { useDashboardParams } from "@/lib/api";
import { RANGE_LABELS } from "@/lib/types";
import { TransactionsTable } from "@/components/TransactionsTable";
import { Card, PageHeader, RangePicker } from "@/components/ui";

export function Transactions() {
  const { query, update } = useDashboardParams();
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Transactions"
        description={`Payments from all customers · ${RANGE_LABELS[query.range]}`}
        actions={<RangePicker value={query.range} onChange={(range) => update({ range })} />}
      />
      <Card className="p-5">
        <TransactionsTable query={query} update={update} />
      </Card>
    </main>
  );
}
