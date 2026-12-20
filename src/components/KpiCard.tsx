import { formatValue, percentChange } from "@/lib/format";
import type { Kpi } from "@/lib/types";
import { Card, Delta, Skeleton } from "./ui";

/** Tiny trend line. Decorative: the value and delta above it carry the meaning. */
function Sparkline({ data, good }: { data: number[]; good: boolean | null }) {
  if (data.length < 2) return null;
  const w = 120;
  const h = 36;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const color = good === null ? "var(--fg-subtle)" : "var(--series-1)";
  const last = pts[pts.length - 1]!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-28 overflow-visible" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line}L${w},${h}L0,${h}Z`} fill={color} opacity="0.08" />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill={color} />
    </svg>
  );
}

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const change = percentChange(kpi.value, kpi.previous);
  const good = change === null ? null : kpi.lowerIsBetter ? change < 0 : change > 0;
  return (
    <Card className="flex flex-col gap-3 p-5">
      <p className="text-sm text-fg-muted">{kpi.label}</p>
      <div className="flex items-center justify-between gap-3">
        <p className="text-2xl font-semibold tracking-tight text-fg">{formatValue(kpi.value, kpi.format)}</p>
        <Sparkline data={kpi.spark} good={good} />
      </div>
      <p className="flex items-center gap-1.5 whitespace-nowrap">
        <Delta change={change} lowerIsBetter={kpi.lowerIsBetter} />
        <span className="text-xs text-fg-subtle">vs previous period</span>
      </p>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-3.5 w-40" />
    </Card>
  );
}
