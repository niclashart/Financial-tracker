# Portfolio Value Chart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a full-width portfolio value over time chart below the summary stats on the Investments page.

**Architecture:** New `PortfolioValueChart` client component fetches historical prices per ticker from the existing `/api/stock/chart` endpoint, multiplies by current shares, and sums across holdings to produce a single portfolio value curve. The `PortfolioSummary` gets a compact inline layout to give the chart more room. No backend changes.

**Tech Stack:** React (client component), Recharts (AreaChart), TypeScript, Tailwind CSS

---

### Task 1: Create PortfolioValueChart component

**Files:**
- Create: `apps/web/src/components/investments/PortfolioValueChart.tsx`

**Key context:**
- Existing `StockPriceChart` at `apps/web/src/components/investments/StockPriceChart.tsx` is the reference pattern for card styling, tooltip, axes, and loading states
- API endpoint `/api/stock/chart?ticker=AAPL&range=1M` returns `{ data: StockChartData[], ticker, range }` where `StockChartData` has `{ timestamp, open, high, low, close, volume }`
- `ChartRange` type from `@financeos/core` is `'1D' | '5D' | '1M' | '3M' | '6M' | '1Y' | '5Y' | 'MAX'`
- `formatCurrency` from `@/lib/format` handles currency formatting with locale support
- Use ranges `['1M', '3M', '6M', '1Y', '5Y', 'MAX']` — skip intraday ranges since portfolio view is longer-term

- [ ] **Step 1: Create the PortfolioValueChart component**

```tsx
'use client';

import { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChartRange } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

const RANGES: ChartRange[] = ['1M', '3M', '6M', '1Y', '5Y', 'MAX'];

interface Holding {
  ticker: string;
  shares: number;
}

interface PortfolioValueChartProps {
  holdings: Holding[];
  currency?: string;
  locale?: string;
}

function formatDate(ts: number, range: ChartRange) {
  const d = new Date(ts);
  if (range === '1M' || range === '3M') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function PortfolioValueChart({ holdings, currency = 'USD', locale = 'en' }: PortfolioValueChartProps) {
  const [range, setRange] = useState<ChartRange>('1Y');
  const [data, setData] = useState<{ timestamp: number; value: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (holdings.length === 0) {
      setData([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all(
      holdings.map(async (h) => {
        const res = await fetch(
          `/api/stock/chart?ticker=${encodeURIComponent(h.ticker)}&range=${range}`
        );
        if (!res.ok) throw new Error(`Failed to fetch ${h.ticker}`);
        const json = await res.json();
        return { ticker: h.ticker, shares: h.shares, prices: json.data ?? [] };
      })
    )
      .then((results) => {
        if (cancelled) return;

        // Build a map of date -> sum(shares * close) across all holdings
        const dateMap = new Map<number, number>();

        for (const result of results) {
          for (const point of result.prices) {
            const day = new Date(point.timestamp).setHours(0, 0, 0, 0);
            const contribution = result.shares * point.close;
            dateMap.set(day, (dateMap.get(day) ?? 0) + contribution);
          }
        }

        // Sort by date
        const merged = Array.from(dateMap.entries())
          .map(([timestamp, value]) => ({ timestamp, value }))
          .sort((a, b) => a.timestamp - b.timestamp);

        setData(merged);
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [holdings, range]);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        </h3>
        <div className="flex gap-1 overflow-x-auto">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                range === r
                  ? 'bg-[#DA5427] text-white'
                  : 'text-white/[0.5] hover:bg-white/[0.06]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#DA5427] border-t-transparent" />
        </div>
      ) : error ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#ef4444]">{error}</div>
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine Daten verfügbar' : 'No chart data available'}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#DA5427" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#DA5427" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="timestamp"
              tickFormatter={(ts) => formatDate(ts, range)}
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
              axisLine={false}
              tickLine={false}
              minTickGap={40}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => formatCurrency(v, currency, locale)}
              width={80}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px',
                backgroundColor: 'rgba(255,255,255,0.03)',
                color: 'rgba(255,255,255,0.9)',
              }}
              labelFormatter={(ts) =>
                new Date(ts as number).toLocaleDateString(
                  locale === 'de' ? 'de-DE' : 'en-US',
                  { month: 'long', day: 'numeric', year: 'numeric' }
                )
              }
              formatter={(value: number) => [
                formatCurrency(value, currency, locale),
                locale === 'de' ? 'Portfoliowert' : 'Portfolio Value',
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#DA5427"
              strokeWidth={1.5}
              fill="url(#portfolioGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify it compiles**

Run: `cd /home/niclas/Schreibtisch/Projects/Financial-tracker && npx turbo build --filter=web 2>&1 | tail -20`
Expected: Build succeeds with no TypeScript errors

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/investments/PortfolioValueChart.tsx
git commit -m "feat: add PortfolioValueChart component"
```

---

### Task 2: Compact PortfolioSummary layout

**Files:**
- Modify: `apps/web/src/components/investments/PortfolioSummary.tsx`

**Key context:**
- Current layout is a 3-column card grid with large padding (`p-5`) and 28px font
- Change to a single inline row with smaller text, no card borders — compact stats that take minimal vertical space

- [ ] **Step 1: Rewrite PortfolioSummary with compact inline layout**

Replace the entire file with:

```tsx
import { formatCurrency } from '@/lib/format';

interface PortfolioSummaryProps {
  totalValue: number;
  totalCost: number;
  dailyChange: number;
  dailyChangePercent: number;
  currency?: string;
  locale?: string;
}

export function PortfolioSummary({
  totalValue,
  totalCost,
  dailyChange,
  dailyChangePercent,
  currency = 'USD',
  locale = 'en',
}: PortfolioSummaryProps) {
  const totalPL = totalValue - totalCost;
  const plPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;
  const plColor = totalPL >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';
  const dailyColor = dailyChange >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';
  const plSign = totalPL >= 0 ? '+' : '';
  const dailySign = dailyChange >= 0 ? '+' : '';

  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        </span>{' '}
        <span className="font-mono text-xl font-extrabold tracking-tight text-white">
          {formatCurrency(totalValue, currency, locale)}
        </span>
      </div>
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'G/V' : 'P/L'}
        </span>{' '}
        <span className={`font-mono text-lg font-bold ${plColor}`}>
          {plSign}{formatCurrency(totalPL, currency, locale)}
          {totalCost > 0 && (
            <span className="ml-1 text-xs">({plSign}{plPercent.toFixed(1)}%)</span>
          )}
        </span>
      </div>
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'Täglich' : 'Today'}
        </span>{' '}
        <span className={`font-mono text-lg font-bold ${dailyColor}`}>
          {dailySign}{formatCurrency(dailyChange, currency, locale)}
          <span className="ml-1 text-xs">({dailySign}{dailyChangePercent.toFixed(2)}%)</span>
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify build**

Run: `cd /home/niclas/Schreibtisch/Projects/Financial-tracker && npx turbo build --filter=web 2>&1 | tail -20`
Expected: Build succeeds

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/investments/PortfolioSummary.tsx
git commit -m "refactor: compact PortfolioSummary to inline row layout"
```

---

### Task 3: Wire PortfolioValueChart into investments page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/page.tsx`

**Key context:**
- The page is a server component. `PortfolioValueChart` is a client component — it receives data via props.
- Current layout: `<PortfolioSummary>` → grid of `<HoldingsTable>` + `<AllocationChart>` → `<SentimentCard>`
- New layout: compact `<PortfolioSummary>` → full-width `<PortfolioValueChart>` → grid of `<HoldingsTable>` + `<AllocationChart>` → `<SentimentCard>`
- The `holdings` array is already computed in the page. Extract `ticker` + `shares` for the chart.

- [ ] **Step 1: Update the investments page**

In `apps/web/src/app/(dashboard)/investments/page.tsx`, make these changes:

1. Add the import at the top (after existing imports):

```tsx
import { PortfolioValueChart } from '@/components/investments/PortfolioValueChart';
```

2. Before the `return`, add the holdings data for the chart:

```tsx
const chartHoldings = holdings.map((h: any) => ({
  ticker: h.ticker,
  shares: Number(h.shares),
}));
```

3. In the JSX, insert `PortfolioValueChart` between `PortfolioSummary` and the holdings grid. The full return section becomes:

```tsx
return (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
      <AddHoldingForm accounts={accounts} locale={locale} />
    </div>

    <div className="flex gap-4 border-b border-white/[0.06]">
      <a
        href="/investments"
        className="border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]"
      >
        {locale === 'de' ? 'Portfolio' : 'Portfolio'}
      </a>
      <a
        href="/investments/import"
        className="border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]"
      >
        {locale === 'de' ? 'Import' : 'Import'}
      </a>
    </div>

    <PortfolioSummary
      totalValue={totalValue}
      totalCost={totalCost}
      dailyChange={dailyChange}
      dailyChangePercent={dailyChangePercent}
      currency={currency}
      locale={locale}
    />

    <PortfolioValueChart holdings={chartHoldings} currency={currency} locale={locale} />

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <HoldingsTable holdings={holdings} quotes={quotes} logos={logos} currency={currency} locale={locale} />
      </div>
      <div>
        <AllocationChart holdings={holdings} currency={currency} locale={locale} />
      </div>
    </div>

    <SentimentCard holdings={holdingsForSentiment} locale={locale} />
  </div>
);
```

- [ ] **Step 2: Verify build**

Run: `cd /home/niclas/Schreibtisch/Projects/Financial-tracker && npx turbo build --filter=web 2>&1 | tail -20`
Expected: Build succeeds with no TypeScript errors

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/page.tsx
git commit -m "feat: add portfolio value chart to investments page"
```

---

### Task 4: Final verification

- [ ] **Step 1: Run dev server and visually verify**

Run: `cd /home/niclas/Schreibtisch/Projects/Financial-tracker/apps/web && npm run dev`

Open the Investments page and verify:
- Summary stats appear as a compact inline row (not large cards)
- Portfolio value chart renders below summary with time range selector
- Chart has orange gradient area fill matching existing chart style
- Time range buttons (1M, 3M, 6M, 1Y, 5Y, MAX) switch the chart data
- Holdings table + allocation pie chart still render below the chart
- Loading spinner appears while fetching data
- Error state shows if a ticker fetch fails
- Empty state shows if there are no holdings
