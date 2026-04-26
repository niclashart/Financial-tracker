# Dividend Enhancements Design

## Overview

Expand the existing `/investments/dividends` page with tabbed sections: Overview (existing), Calendar, Top Payers, Aristocrats & Kings, News. Add hover dropdown to "Investments" nav link showing sub-pages.

## Section 1: Navigation Dropdown

**File:** `apps/web/src/components/shared/Nav.tsx`

Hovering "Investments" shows dropdown with:
- Portfolio (`/investments`)
- Dividends (`/investments/dividends`)
- Import (`/investments/import`)

Implementation: Tailwind `group` + `group-hover` CSS-only dropdown. Appears below nav link with offset, matches existing dark theme. Mobile: JS toggle for touch.

## Section 2: Dividend Calendar Tab

**Component:** `DividendCalendar.tsx`

Monthly calendar grid showing ex-dividend and pay dates for user's holdings. Data from existing Yahoo Finance `getDividends()` (`exDate`, `payDate` fields).

Features:
- Month navigation (prev/next)
- Blue badges = ex-date, green badges = pay-date
- Click day cell → popover with ticker, company, expected amount
- Legend explaining badge colors
- Fetches dividends for all holdings on mount, caches via stock_data_cache

Data flow: Fetch all holdings → getDividends per ticker → extract dates → render calendar grid.

## Section 3: Top Dividend Payers Tab

**Component:** `TopDividendPayers.tsx`

Two tables stacked:

**3a. Portfolio Top Payers** — User's holdings sorted by yield. Columns: ticker, company, current price, dividend/share, yield %, annual income (shares × dividend). Data from existing Yahoo Finance integration.

**3b. Market Top Payers** — Top 20-30 stocks by yield from market scan. Same columns. New API route `/api/stock/dividend/top-payers` fetches from Yahoo Finance screener. Stub route `/api/dividend/seeking-alpha/top-payers` returns empty array with TODO comment for future use.

Both tables sortable by yield %, dividend/share, annual income.

## Section 4: Dividend Aristocrats & Kings Tab

**Component:** `DividendAristocrats.tsx`

**4a. Aristocrats** — 25+ consecutive years of dividend increases. Table: ticker, company, consecutive years, yield %, dividend/share, sector, 1Y dividend growth %. User's holdings flagged with badge.

**4b. Kings** — 50+ consecutive years. Same table structure.

**4c. Portfolio Match** — Highlights Aristocrats/Kings user holds: ticker, streak years, yield, portfolio weight (% of total value).

Data source: Static curated lists in JSON files (`data/dividend-aristocrats.json`, `data/dividend-kings.json`). These change infrequently (once/year). Yahoo Finance enriches with live yield/price.

API routes:
- `GET /api/stock/dividend/aristocrats` — enriched list with live prices
- `GET /api/stock/dividend/kings` — same for Kings

## Section 5: Dividend News Tab

**Component:** `DividendNews.tsx`

**5a. Yahoo Finance (active)** — Existing news API filtered by dividend keywords ("dividend", "yield", "payout", "ex-dividend", "distribution"). Reuses PortfolioNews fetch logic. Shows articles for user's holdings.

**5b. Seeking Alpha stub** — Route `/api/dividend/seeking-alpha/news` returns empty array with TODO. Interface `SeekingAlphaArticle` defined: id, title, url, publishedAt, summary, tickers.

News card layout: Same as PortfolioNews — thumbnail, title, publisher, timestamp, ticker badge. Filter chips: "All", "Portfolio Only", "Ex-Dates", "Increases/Cuts". Sorted by date desc.

API route: `GET /api/stock/dividend/news` — Yahoo Finance news for portfolio holdings, filtered by dividend keywords, merge-ready for future sources.

## Page Structure

`/investments/dividends` page gets new tabbed layout:
- **Overview** — existing DividendSummary, DividendHoldingsTable, MonthlyDividendChart
- **Calendar** — DividendCalendar component
- **Top Payers** — TopDividendPayers component
- **Aristocrats & Kings** — DividendAristocrats component
- **News** — DividendNews component

Each tab loads lazily. Tab state managed via URL query param `?tab=calendar` for shareable links.

## New Files

- `apps/web/src/components/investments/DividendCalendar.tsx`
- `apps/web/src/components/investments/TopDividendPayers.tsx`
- `apps/web/src/components/investments/DividendAristocrats.tsx`
- `apps/web/src/components/investments/DividendNews.tsx`
- `apps/web/src/app/api/stock/dividend/top-payers/route.ts`
- `apps/web/src/app/api/stock/dividend/aristocrats/route.ts`
- `apps/web/src/app/api/stock/dividend/kings/route.ts`
- `apps/web/src/app/api/stock/dividend/news/route.ts`
- `apps/web/src/app/api/dividend/seeking-alpha/top-payers/route.ts`
- `apps/web/src/app/api/dividend/seeking-alpha/news/route.ts`
- `data/dividend-aristocrats.json`
- `data/dividend-kings.json`

## Modified Files

- `apps/web/src/components/shared/Nav.tsx` — hover dropdown
- `apps/web/src/app/(dashboard)/investments/dividends/page.tsx` — tabbed layout
