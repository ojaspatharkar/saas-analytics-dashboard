"use client";

import { useState, type ReactNode } from "react";
import { RANGE_LABELS, RANGES, type Range, type Status } from "@/lib/types";
import { formatChange } from "@/lib/format";

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        <p className="mt-1 text-sm text-fg-muted">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Segmented date-range control. Arrow keys move the selection, like native radios. */
export function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <div role="radiogroup" aria-label="Date range" className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {RANGES.map((r) => {
        const selected = r === value;
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={RANGE_LABELS[r]}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(r)}
            onKeyDown={(e) => {
              const i = RANGES.indexOf(value);
              const next =
                e.key === "ArrowRight" || e.key === "ArrowDown"
                  ? RANGES[(i + 1) % RANGES.length]
                  : e.key === "ArrowLeft" || e.key === "ArrowUp"
                    ? RANGES[(i - 1 + RANGES.length) % RANGES.length]
                    : null;
              if (next) {
                e.preventDefault();
                onChange(next);
                (e.currentTarget.parentElement?.children[RANGES.indexOf(next)] as HTMLElement | undefined)?.focus();
              }
            }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
              selected ? "bg-fg text-bg" : "text-fg-muted hover:text-fg"
            }`}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}

/** Up/down change pill. Direction carries an arrow and sign, never colour alone. */
export function Delta({ change, lowerIsBetter }: { change: number | null; lowerIsBetter?: boolean }) {
  if (change === null) return <span className="text-xs text-fg-subtle">No prior data</span>;
  const flat = Math.abs(change) < 0.0005;
  const good = flat ? null : lowerIsBetter ? change < 0 : change > 0;
  const tone = good === null ? "text-fg-muted" : good ? "text-good" : "text-bad";
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${tone}`}>
      {!flat && (
        <svg viewBox="0 0 12 12" className={`size-3 ${change < 0 ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="M6 2.5L10 8H2z" fill="currentColor" />
        </svg>
      )}
      {flat ? "0.0%" : formatChange(change)}
    </span>
  );
}

const STATUS_STYLE: Record<Status, { label: string; className: string; icon: ReactNode }> = {
  paid: {
    label: "Paid",
    className: "text-good bg-good/10",
    icon: <path d="M4 8.5l2.5 2.5L12 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  },
  pending: {
    label: "Pending",
    className: "text-warning bg-warning/12",
    icon: (
      <>
        <circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 5v3.2l2 1.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  failed: {
    label: "Failed",
    className: "text-bad bg-bad/10",
    icon: <path d="M5 5l6 6M11 5l-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  },
  refunded: {
    label: "Refunded",
    className: "text-fg-muted bg-muted",
    icon: <path d="M6 4L3 7l3 3M3.5 7H10a3 3 0 010 6H8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />,
  },
};

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        {s.icon}
      </svg>
      {s.label}
    </span>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;
}

/**
 * Card for a chart, with a Chart / Table switch so the numbers are
 * always available as text (screen readers, colour-blind users, copying).
 */
export function ChartCard({
  title,
  subtitle,
  legend,
  chart,
  table,
  className = "",
}: {
  title: string;
  subtitle?: string;
  legend?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
  className?: string;
}) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <Card className={`flex flex-col p-5 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-fg">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-fg-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 rounded-md bg-muted p-0.5 text-xs" role="group" aria-label={`${title} view`}>
          {(["chart", "table"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`rounded px-2 py-1 font-medium capitalize focus-visible:outline-2 focus-visible:outline-accent ${
                view === v ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      {view === "chart" && legend && <div className="mt-4">{legend}</div>}
      <div className="mt-4 flex-1">{view === "chart" ? chart : table}</div>
    </Card>
  );
}

export function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
      <svg width="16" height="8" aria-hidden="true">
        <line
          x1="1"
          y1="4"
          x2="15"
          y2="4"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={dashed ? "3 3" : undefined}
        />
      </svg>
      {label}
    </span>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <p className="text-sm text-fg-muted">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-accent"
      >
        Try again
      </button>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | ReactNode)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-muted">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`pb-2 font-medium ${i > 0 ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k} className="border-b border-line/60 last:border-0">
              {r.map((c, i) => (
                <td key={i} className={`py-1.5 tabular-nums ${i > 0 ? "text-right" : "text-fg"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
