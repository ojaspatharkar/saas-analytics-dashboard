"use client";

import { useEffect, useState } from "react";
import { useTransactions } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { toSearchParams } from "@/lib/query";
import { STATUSES, type SortKey, type TransactionQuery } from "@/lib/types";
import { ErrorState, Skeleton, StatusBadge } from "./ui";

const COLUMNS: { key: SortKey | null; label: string; align?: "right"; hideSm?: boolean }[] = [
  { key: "customer", label: "Customer" },
  { key: null, label: "Plan", hideSm: true },
  { key: null, label: "Status" },
  { key: "date", label: "Date", hideSm: true },
  { key: "amount", label: "Amount", align: "right" },
];

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function SortIcon({ dir }: { dir: "asc" | "desc" | null }) {
  return (
    <svg viewBox="0 0 12 12" className={`size-3 ${dir ? "text-fg" : "text-fg-subtle"}`} aria-hidden="true">
      <path d="M6 2l3 3.5H3z" fill="currentColor" opacity={dir === "desc" ? 0.3 : 1} />
      <path d="M6 10L3 6.5h6z" fill="currentColor" opacity={dir === "asc" ? 0.3 : 1} />
    </svg>
  );
}

/** Search box that waits for the user to pause typing before updating the URL. */
function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  // Follow outside changes (back button, cleared filters) without an effect.
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setText(value);
  }
  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onChange(text), 300);
    return () => clearTimeout(t);
  }, [text, value, onChange]);

  return (
    <div className="relative w-full sm:w-72">
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" aria-hidden="true">
        <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M13 13l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search customer, email or ID"
        aria-label="Search transactions"
        className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-fg-subtle focus:border-transparent focus:outline-2 focus:outline-accent"
      />
    </div>
  );
}

export function TransactionsTable({
  query,
  update,
  compact = false,
}: {
  query: TransactionQuery;
  update?: (changes: Partial<TransactionQuery>) => void;
  /** Overview widget: five rows, no filters or paging. */
  compact?: boolean;
}) {
  const effective = compact ? { ...query, q: "", status: "all" as const, sort: "date" as const, dir: "desc" as const, page: 1, pageSize: 5 } : query;
  const { data, isPending, isError, isFetching, refetch } = useTransactions(effective);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const sortBy = (key: SortKey) => {
    if (!update) return;
    const dir = query.sort === key ? (query.dir === "asc" ? "desc" : "asc") : key === "customer" ? "asc" : "desc";
    update({ sort: key, dir });
  };

  const csvHref = `/api/transactions?${(() => {
    const p = toSearchParams({ ...query, page: undefined, pageSize: undefined });
    p.set("range", query.range);
    p.set("format", "csv");
    return p;
  })()}`;

  return (
    <div className="flex flex-col gap-4">
      {!compact && update && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput value={query.q} onChange={(q) => update({ q })} />
            <select
              value={query.status}
              onChange={(e) => update({ status: e.target.value as TransactionQuery["status"] })}
              aria-label="Filter by status"
              className="h-9 rounded-lg border border-line bg-surface px-3 text-sm text-fg focus:outline-2 focus:outline-accent"
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s[0]!.toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <a
            href={csvHref}
            download
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-accent"
          >
            <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16h12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Export CSV
          </a>
        </div>
      )}

      <div className={`overflow-x-auto transition-opacity ${isFetching && !isPending ? "opacity-60" : ""}`} aria-busy={isFetching}>
        <table className="w-full text-sm">
          <caption className="sr-only">
            Transactions{data ? `, ${data.total} results, page ${data.page} of ${pages}` : ""}
          </caption>
          <thead>
            <tr className="border-b border-line text-left text-xs text-fg-muted">
              {COLUMNS.map((c) => {
                const active = !compact && c.key === query.sort;
                return (
                  <th
                    key={c.label}
                    scope="col"
                    aria-sort={active ? (query.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={`pb-2.5 font-medium ${c.align === "right" ? "text-right" : ""} ${c.hideSm ? "hidden sm:table-cell" : ""}`}
                  >
                    {c.key && !compact ? (
                      <button
                        type="button"
                        onClick={() => sortBy(c.key!)}
                        className={`inline-flex items-center gap-1 rounded hover:text-fg focus-visible:outline-2 focus-visible:outline-accent ${c.align === "right" ? "flex-row-reverse" : ""}`}
                      >
                        {c.label}
                        <SortIcon dir={active ? query.dir : null} />
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {isPending &&
              Array.from({ length: effective.pageSize > 10 ? 10 : effective.pageSize }, (_, i) => (
                <tr key={i} className="border-b border-line/60">
                  <td className="py-3"><Skeleton className="h-4 w-40" /></td>
                  <td className="hidden py-3 sm:table-cell"><Skeleton className="h-4 w-16" /></td>
                  <td className="py-3"><Skeleton className="h-5 w-16 rounded-full" /></td>
                  <td className="hidden py-3 sm:table-cell"><Skeleton className="h-4 w-24" /></td>
                  <td className="py-3"><Skeleton className="ml-auto h-4 w-14" /></td>
                </tr>
              ))}
            {data?.rows.map((t) => (
              <tr key={t.id} className="border-b border-line/60 last:border-0 hover:bg-muted/40">
                <td className="py-3 pr-4">
                  <p className="font-medium text-fg">{t.customer}</p>
                  <p className="text-xs text-fg-muted">{t.email}</p>
                </td>
                <td className="hidden py-3 pr-4 text-fg-muted sm:table-cell">{t.plan}</td>
                <td className="py-3 pr-4"><StatusBadge status={t.status} /></td>
                <td className="hidden py-3 pr-4 tabular-nums text-fg-muted sm:table-cell">
                  <time dateTime={t.date}>{dateFmt.format(new Date(t.date))}</time>
                </td>
                <td className="py-3 text-right font-medium tabular-nums text-fg">{formatCurrency(t.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.rows.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-fg">No transactions match</p>
            <p className="mt-1 text-sm text-fg-muted">Try a different search, status or date range.</p>
          </div>
        )}
        {isError && <ErrorState message="Couldn't load transactions." onRetry={() => refetch()} />}
      </div>

      {!compact && update && data && data.total > 0 && (
        <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
          <p className="text-fg-muted" aria-live="polite">
            Showing <span className="font-medium text-fg tabular-nums">{(data.page - 1) * data.pageSize + 1}</span>–
            <span className="font-medium text-fg tabular-nums">{Math.min(data.page * data.pageSize, data.total)}</span> of{" "}
            <span className="font-medium text-fg tabular-nums">{data.total}</span>
          </p>
          <div className="flex items-center gap-2">
            <select
              value={query.pageSize}
              onChange={(e) => update({ pageSize: Number(e.target.value) })}
              aria-label="Rows per page"
              className="h-8 rounded-lg border border-line bg-surface px-2 text-sm text-fg focus:outline-2 focus:outline-accent"
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => update({ page: data.page - 1 })}
              disabled={data.page <= 1}
              className="h-8 rounded-lg border border-line px-3 font-medium text-fg hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent"
            >
              Previous
            </button>
            <span className="tabular-nums text-fg-muted">
              {data.page} / {pages}
            </span>
            <button
              type="button"
              onClick={() => update({ page: data.page + 1 })}
              disabled={data.page >= pages}
              className="h-8 rounded-lg border border-line px-3 font-medium text-fg hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
