# Pulse — SaaS analytics dashboard

[![CI](https://github.com/ojaspatharkar/saas-analytics-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/ojaspatharkar/saas-analytics-dashboard/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![React](https://img.shields.io/badge/React-19-149eca)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-5-ff4154)
![Recharts](https://img.shields.io/badge/Recharts-3-22b5bf)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8)

An analytics dashboard for a fictional SaaS company. It has KPI cards, interactive charts, a sortable and filterable transactions table, and filters that live in the URL, so any view can be shared or bookmarked. It's built with **Next.js, React, TypeScript, TanStack Query, Recharts and Tailwind CSS**.

**[Live demo →](https://saas-analytics-dashboard-taupe.vercel.app)**

[![Overview](docs/overview-light.png)](https://saas-analytics-dashboard-taupe.vercel.app)

## Features

- **KPI cards** with sparklines and period-over-period change. Churn counts a fall as good, and the direction is shown with an arrow and a sign, never by colour alone.
- **Revenue chart** compares this period with the previous one, with a crosshair tooltip. The 12-month view groups by month and labels the current month "month to date" so it doesn't look like a crash.
- **Traffic by channel** and **MRR by plan** charts.
- **Chart / Table switch** on every chart, so the numbers are always available as text for screen readers, colour-blind users and copying.
- **Transactions table** with debounced search, status filter, sortable columns (`aria-sort`), pagination, page size and **CSV export** of the filtered rows.
- **URL state.** Range, search, filters, sort and page are all query params, e.g. `/transactions?range=90d&status=failed&sort=amount`.
- **Loading, empty and error states.** Skeletons on first load, the previous data dimmed while refetching, and retry on error.
- **Responsive** layout with a native `<dialog>` drawer on mobile, plus **dark mode** with its own chart colours.

<p>
  <img src="docs/overview-dark.png" width="64%" alt="Dark mode" />
  <img src="docs/mobile.png" width="22%" alt="Mobile" />
</p>

## How it works

```
Browser ──(URL params)──▶ useDashboardParams ──▶ TanStack Query ──▶ /api/metrics
                                                                └──▶ /api/transactions
```

- **API routes** (`src/app/api`) are real Next.js Route Handlers. They serve deterministic mock data, generated as a pure function of the date, so numbers are stable and always end "today". A short delay makes loading states visible.
- **Filtering, sorting and pagination** live in one pure function, `queryTransactions`, which the API and the tests both use.
- **`useDashboardParams`** reads and writes the URL. Changing a filter resets to page 1, and invalid params fall back to defaults instead of crashing.
- **TanStack Query** caches each range and keeps the previous page on screen while the next one loads (`keepPreviousData`).
- **Chart colours** use a colour-blind-checked categorical order, with separate light and dark steps.

## API

| Endpoint | Params |
| --- | --- |
| `GET /api/metrics` | `range` = `7d` · `30d` · `90d` · `12m` |
| `GET /api/transactions` | `range`, `q`, `status`, `sort` (`date` · `amount` · `customer`), `dir`, `page`, `pageSize`, `format=csv` |

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # 25 tests: Vitest + Testing Library
npm run lint
npm run typecheck
npm run build
```

## Project structure

```
src/
  app/
    api/metrics/route.ts        KPIs + chart series
    api/transactions/route.ts   table data + CSV export
    page.tsx, Overview.tsx      overview page
    transactions/               transactions page
  components/                   KpiCard, charts, TransactionsTable, Sidebar, UI pieces
  lib/
    data.ts                     deterministic mock data
    query.ts                    URL parsing, filtering, sorting, CSV
    api.ts                      TanStack Query hooks + URL state hook
  __tests__/                    unit and component tests
```

## Author

**Ojas Patharkar**, front-end engineer. [GitHub](https://github.com/ojaspatharkar) · [React UI Kit](https://github.com/ojaspatharkar/react-ui-kit)
