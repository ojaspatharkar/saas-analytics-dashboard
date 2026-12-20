"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatCompact,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  percentChange,
} from "@/lib/format";
import type { CategoryValue, SeriesPoint } from "@/lib/types";
import { DataTable, Delta, LegendItem } from "./ui";

const AXIS_TICK = { fill: "var(--fg-muted)", fontSize: 11 };

function TooltipBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1.5 font-medium text-fg">{title}</p>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function TooltipRow({ swatch, label, value, dashed }: { swatch: string; label: string; value: string; dashed?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <LegendItem color={swatch} label={label} dashed={dashed} />
      <span className="font-medium tabular-nums text-fg">{value}</span>
    </div>
  );
}

/* ---------------- Revenue over time ---------------- */

export function RevenueLegend() {
  return (
    <div className="flex gap-4">
      <LegendItem color="var(--series-1)" label="This period" />
      <LegendItem color="var(--series-prev)" label="Previous period" dashed />
    </div>
  );
}

/** The newest monthly bucket is still in progress, so it is labelled "MTD". */
function periodLabel(date: string, bucket: "day" | "month", data: SeriesPoint[]) {
  const label = formatDate(date, bucket);
  return bucket === "month" && date === data[data.length - 1]?.date ? `${label} (MTD)` : label;
}

export function RevenueChart({ data, bucket }: { data: SeriesPoint[]; bucket: "day" | "month" }) {
  const dense = data.length > 40;
  return (
    <div className="h-72" role="img" aria-label="Revenue over time compared with the previous period. Switch to Table for the values.">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--series-1)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => periodLabel(d, bucket, data)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: "var(--axis)" }}
            minTickGap={24}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(v: number) => formatCompactCurrency(v)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip
            cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0]!.payload as SeriesPoint;
              return (
                <TooltipBox title={periodLabel(String(label), bucket, data).replace("(MTD)", "· month to date")}>
                  <TooltipRow swatch="var(--series-1)" label="This period" value={formatCurrency(p.current)} />
                  <TooltipRow swatch="var(--series-prev)" label="Previous" value={formatCurrency(p.previous)} dashed />
                  <div className="mt-1 flex justify-end border-t border-line pt-1">
                    <Delta change={percentChange(p.current, p.previous)} />
                  </div>
                </TooltipBox>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="previous"
            stroke="var(--series-prev)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="current"
            stroke="var(--series-1)"
            strokeWidth={2}
            fill="url(#revFill)"
            dot={!dense && data.length <= 12 ? { r: 3, fill: "var(--series-1)", strokeWidth: 0 } : false}
            activeDot={{ r: 4.5, fill: "var(--series-1)", stroke: "var(--surface)", strokeWidth: 2 }}
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueTable({ data, bucket }: { data: SeriesPoint[]; bucket: "day" | "month" }) {
  return (
    <div className="max-h-72 overflow-y-auto">
      <DataTable
        caption="Revenue by period"
        head={[bucket === "month" ? "Month" : "Day", "This period", "Previous", "Change"]}
        rows={[...data].reverse().map((p) => [
          periodLabel(p.date, bucket, data),
          formatCurrency(p.current),
          formatCurrency(p.previous),
          <Delta key="d" change={percentChange(p.current, p.previous)} />,
        ])}
      />
    </div>
  );
}

/* ---------------- Traffic by channel (single series, sorted) ---------------- */

export function ChannelsChart({ data }: { data: CategoryValue[] }) {
  return (
    <div className="h-64" role="img" aria-label="Visitors by acquisition channel. Switch to Table for the values.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ ...AXIS_TICK, fill: "var(--fg)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={120}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const c = payload[0]!.payload as CategoryValue;
              return (
                <TooltipBox title={c.name}>
                  <TooltipRow swatch="var(--series-1)" label="Visitors" value={formatNumber(c.value)} />
                  <TooltipRow swatch="var(--series-prev)" label="Previous" value={formatNumber(c.previous)} />
                  <div className="mt-1 flex justify-end border-t border-line pt-1">
                    <Delta change={percentChange(c.value, c.previous)} />
                  </div>
                </TooltipBox>
              );
            }}
          />
          <Bar dataKey="value" fill="var(--series-1)" radius={[0, 4, 4, 0]} maxBarSize={22} animationDuration={500}>
            <LabelList
              dataKey="value"
              position="right"
              formatter={(v) => formatCompact(Number(v))}
              style={{ fill: "var(--fg-muted)", fontSize: 11, fontVariantNumeric: "tabular-nums" }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryTable({ data, caption, unit }: { data: CategoryValue[]; caption: string; unit: "number" | "currency" }) {
  const fmt = unit === "currency" ? formatCurrency : formatNumber;
  return (
    <DataTable
      caption={caption}
      head={["Name", "Value", "Previous", "Change"]}
      rows={data.map((c) => [c.name, fmt(c.value), fmt(c.previous), <Delta key="d" change={percentChange(c.value, c.previous)} />])}
    />
  );
}

/* ---------------- MRR by plan (part-to-whole) ---------------- */

const PLAN_COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];

/**
 * One 100% bar split by plan, with a labelled list underneath. A single bar
 * reads part-to-whole more accurately than a donut and keeps every label legible.
 */
export function PlansChart({ data }: { data: CategoryValue[] }) {
  const total = data.reduce((a, c) => a + c.value, 0);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-2xl font-semibold tracking-tight text-fg">{formatCurrency(total)}</p>
        <p className="flex items-center gap-1.5 text-xs text-fg-muted">
          Monthly recurring revenue
          <Delta change={percentChange(total, data.reduce((a, c) => a + c.previous, 0))} />
        </p>
      </div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Share of MRR by plan">
        {data.map((c, i) => (
          <div
            key={c.name}
            title={`${c.name}: ${formatCurrency(c.value)}`}
            style={{ width: `${(c.value / total) * 100}%`, background: PLAN_COLORS[i] }}
            className="h-full first:rounded-l-full last:rounded-r-full"
          />
        ))}
      </div>
      <ul className="flex flex-col gap-3.5">
        {data.map((c, i) => (
          <li key={c.name} className="flex items-center gap-3 text-sm">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: PLAN_COLORS[i] }} aria-hidden="true" />
            <span className="flex-1 text-fg">{c.name}</span>
            <span className="tabular-nums text-fg-muted">{((c.value / total) * 100).toFixed(0)}%</span>
            <span className="w-16 text-right font-medium tabular-nums text-fg">{formatCompactCurrency(c.value)}</span>
            <span className="w-14 text-right"><Delta change={percentChange(c.value, c.previous)} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
