import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KpiCard } from "@/components/KpiCard";
import { TransactionsTable } from "@/components/TransactionsTable";
import { ChartCard, Delta, RangePicker } from "@/components/ui";
import { DEFAULT_QUERY } from "@/lib/query";
import type { Kpi, TransactionsResponse } from "@/lib/types";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => vi.restoreAllMocks());

describe("Delta", () => {
  it("marks a rise as good by default", () => {
    render(<Delta change={0.05} />);
    expect(screen.getByText("+5.0%")).toHaveClass("text-good");
  });

  it("marks a rise as bad when lower is better (e.g. churn)", () => {
    render(<Delta change={0.05} lowerIsBetter />);
    expect(screen.getByText("+5.0%")).toHaveClass("text-bad");
  });

  it("says when there is no baseline", () => {
    render(<Delta change={null} />);
    expect(screen.getByText("No prior data")).toBeInTheDocument();
  });
});

describe("KpiCard", () => {
  it("shows the formatted value and change", () => {
    const kpi: Kpi = { key: "churn", label: "Monthly churn", value: 0.03, previous: 0.04, format: "percent", lowerIsBetter: true, spark: [1, 2, 3] };
    render(<KpiCard kpi={kpi} />);
    expect(screen.getByText("3.00%")).toBeInTheDocument();
    expect(screen.getByText("−25%")).toHaveClass("text-good");
  });
});

describe("RangePicker", () => {
  it("is a radio group that responds to clicks and arrow keys", async () => {
    const onChange = vi.fn();
    render(<RangePicker value="30d" onChange={onChange} />);
    expect(screen.getByRole("radio", { name: "Last 30 days" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: "Last 7 days" }));
    expect(onChange).toHaveBeenLastCalledWith("7d");
    screen.getByRole("radio", { name: "Last 30 days" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("90d");
  });
});

describe("ChartCard", () => {
  it("switches between the chart and a table of the same data", async () => {
    render(<ChartCard title="Revenue" chart={<p>the chart</p>} table={<p>the table</p>} />);
    expect(screen.getByText("the chart")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "table" }));
    expect(screen.getByText("the table")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "table" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("TransactionsTable", () => {
  const response: TransactionsResponse = {
    rows: [
      { id: "TX-1", customer: "Meera Iyer", email: "meera@acme.com", plan: "Growth", amount: 99, status: "paid", date: "2026-12-19T10:00:00Z" },
      { id: "TX-2", customer: "Liam Smith", email: "liam@globex.com", plan: "Business", amount: 299, status: "failed", date: "2026-12-18T10:00:00Z" },
    ],
    total: 2,
    page: 1,
    pageSize: 10,
  };

  it("loads rows from the API and shows status with a label", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(response));
    withQuery(<TransactionsTable query={DEFAULT_QUERY} update={() => {}} />);
    expect(await screen.findByText("Meera Iyer")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Failed" })).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]![0]).toContain("/api/transactions?range=30d");
  });

  it("sorts by a column when its header is clicked", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(response));
    const update = vi.fn();
    withQuery(<TransactionsTable query={DEFAULT_QUERY} update={update} />);
    await screen.findByText("Meera Iyer");
    await userEvent.click(screen.getByRole("button", { name: /amount/i }));
    expect(update).toHaveBeenCalledWith({ sort: "amount", dir: "desc" });
    expect(screen.getByRole("columnheader", { name: /date/i })).toHaveAttribute("aria-sort", "descending");
  });

  it("debounces search before updating the URL", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(response));
    const update = vi.fn();
    withQuery(<TransactionsTable query={DEFAULT_QUERY} update={update} />);
    await userEvent.type(screen.getByRole("searchbox", { name: "Search transactions" }), "mee");
    expect(update).not.toHaveBeenCalled();
    await waitFor(() => expect(update).toHaveBeenCalledWith({ q: "mee" }));
  });

  it("shows an error with a retry button when the API fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("boom", { status: 500 }));
    withQuery(<TransactionsTable query={DEFAULT_QUERY} update={() => {}} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load transactions.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
