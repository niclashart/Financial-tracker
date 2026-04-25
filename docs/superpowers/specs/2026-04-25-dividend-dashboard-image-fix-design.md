# Dividend Dashboard & Image Fix Design

## Overview

Two changes to the investment tracker:
1. Fix broken company logo images across the app
2. Add a new Dividends tab with portfolio-wide dividend dashboard

## Part A: Fix Broken Images

### Problem

Company logos from `logo.clearbit.com` fail silently. Only `TickerSearch` has `onError` handling. `HoldingsTable`, `CompanyOverview`, and the stock detail page render broken images when the URL fails.

### Solution

Create a reusable `CompanyLogo` component:

- **File**: `apps/web/src/components/investments/CompanyLogo.tsx`
- **Props**: `src: string | null`, `ticker: string`, `size: 'sm' | 'md' | 'lg'` (24px, 32px, 48px)
- **Behavior**: Renders `<img>` with `onError` handler that flips to a colored-circle fallback showing the ticker's first letter
- Uses plain `<img>` (not Next `<Image>`) since all instances already use `unoptimized`

### Files Modified

- **Create**: `CompanyLogo.tsx`
- **Edit**: `HoldingsTable.tsx` — replace Next `<Image>` with `<CompanyLogo>` in desktop table and mobile cards
- **Edit**: `CompanyOverview.tsx` — replace Next `<Image>` with `<CompanyLogo>`
- **Edit**: `investments/[ticker]/page.tsx` — replace raw `<img>` with `<CompanyLogo>`

### Fallback Design

Colored circle with ticker's first letter. Colors cycle from a palette based on `ticker.charCodeAt(0)`, matching the existing pattern in `TickerSearch.tsx`.

## Part B: Dividends Dashboard Tab

### Navigation

Add "Dividends" tab to the investment tab bar. The tab bar currently shows Portfolio | Import. It becomes Portfolio | Dividends | Import.

The tab bar is extracted into a shared component used across all three investment sub-pages. Each page is a separate route rather than client-side tab switching, keeping the server-component data-fetching pattern.

### Route

`/investments/dividends` — new page at `apps/web/src/app/(dashboard)/investments/dividends/page.tsx`

Server component that fetches holdings and dividend data.

### Data Flow

1. Fetch user's investment accounts and holdings (same as portfolio page)
2. For each unique ticker, call `getDividendData()` from `lib/yahoo-finance`
3. Aggregate into portfolio-wide metrics (total annual income, weighted average yield, upcoming dates)
4. Pass to client components

### Components

**1. DividendSummary** — `apps/web/src/components/investments/DividendSummary.tsx`

Three metric cards in a 3-column grid:
- Total estimated annual dividend income (sum of shares × annual payout per holding)
- Portfolio-weighted average dividend yield
- Next upcoming ex-dividend date (earliest future ex-date across holdings)

Same card style as `PortfolioSummary`.

**2. DividendHoldingsTable** — `apps/web/src/components/investments/DividendHoldingsTable.tsx`

Table with columns:
- Company (CompanyLogo + ticker + name)
- Shares owned
- Annual dividend per share
- Yield %
- Estimated annual income
- Last payment date

Includes desktop table and mobile card views, matching `HoldingsTable` pattern.

**3. MonthlyDividendChart** — `apps/web/src/components/investments/MonthlyDividendChart.tsx`

Bar chart using Recharts (already a dependency):
- X-axis: months (last 12 months)
- Y-axis: total dividend income received per month
- Data aggregated from dividend history across all holdings
- Color: `#4ADE80` (project's positive green)
- Same glass-card styling as `AllocationChart`

### Layout

```
[DividendSummary — 3 metric cards]

[DividendHoldingsTable (2/3)]  [MonthlyDividendChart (1/3)]
```

Mirrors the existing Portfolio page layout pattern.

### Tab Bar Extraction

Extract the tab navigation into a shared component `InvestmentTabs` used by:
- `/investments/page.tsx`
- `/investments/dividends/page.tsx`
- `/investments/import/page.tsx`

Active tab highlighted by current route.

## Files Summary

### New Files
- `apps/web/src/components/investments/CompanyLogo.tsx`
- `apps/web/src/components/investments/InvestmentTabs.tsx`
- `apps/web/src/components/investments/DividendSummary.tsx`
- `apps/web/src/components/investments/DividendHoldingsTable.tsx`
- `apps/web/src/components/investments/MonthlyDividendChart.tsx`
- `apps/web/src/app/(dashboard)/investments/dividends/page.tsx`

### Modified Files
- `apps/web/src/components/investments/HoldingsTable.tsx` — use CompanyLogo
- `apps/web/src/components/investments/CompanyOverview.tsx` — use CompanyLogo
- `apps/web/src/app/(dashboard)/investments/[ticker]/page.tsx` — use CompanyLogo
- `apps/web/src/app/(dashboard)/investments/page.tsx` — use InvestmentTabs
- `apps/web/src/app/(dashboard)/investments/import/page.tsx` — use InvestmentTabs
