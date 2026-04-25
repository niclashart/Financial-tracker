# Portfolio Value Chart — Design Spec

## Goal

Add a portfolio value over time chart to the Investment tab main screen, positioned below the summary stats as a full-width area chart.

## Component: `PortfolioValueChart`

**File:** `apps/web/src/components/investments/PortfolioValueChart.tsx`

A client component that:
- Accepts `holdings: { ticker: string; shares: number }[]` as props
- Fetches historical close prices for each ticker via existing `/api/stock/chart` endpoint
- Multiplies each price point by the holding's shares count
- Sums across all holdings per timestamp to produce a single portfolio value curve
- Renders a Recharts `AreaChart` with orange gradient fill, matching existing glass-morphism card style (`rounded-[20px]`, `bg-white/[0.03]`, `backdrop-blur-xl`)
- Includes a time range selector: 1W, 1M, 3M, 6M, 1Y, MAX
- Shows a loading spinner during fetch and an empty state message when no data is available

**Styling:** Matches existing chart components — same tooltip style, axis formatting, gradient, and card wrapper as `StockPriceChart` and `NetWorthChart`.

**Data merging strategy:** Each ticker returns `{ timestamp, close }[]`. Align timestamps by rounding to nearest day. For missing days in a ticker's data, carry forward the last known price. Sum `shares[i] * price[i]` across all holdings per aligned timestamp.

## Layout Changes

**File:** `apps/web/src/app/(dashboard)/investments/page.tsx`

1. Compact the `PortfolioSummary` component — render stats as a single inline row (total value, cost basis, daily change) instead of large cards, reducing vertical space
2. Insert `PortfolioValueChart` below the summary, full width
3. Keep existing `HoldingsTable` + `AllocationChart` grid (2/3 + 1/3) below the chart

## Data Source

Uses existing Yahoo Finance integration via `/api/stock/chart`. No new API endpoints, no schema changes, no new database tables.

**Limitation:** Chart reflects current holdings projected backward. If a user bought or sold shares within the selected range, the chart won't reflect those changes. Acceptable for MVP.

## Scope

- New component: `PortfolioValueChart`
- Modified component: `PortfolioSummary` (compact layout)
- Modified page: `investments/page.tsx` (layout restructure)
- No backend changes
