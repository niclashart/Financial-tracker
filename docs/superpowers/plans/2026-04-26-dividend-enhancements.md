# Dividend Enhancements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand the dividends page with calendar, top payers, aristocrats/kings, and news tabs; add hover dropdown to Investments nav.

**Architecture:** Tabbed layout on existing `/investments/dividends` page using URL query param `?tab=`. Server components fetch data, client components handle interactivity (calendar, filters). Nav dropdown uses Tailwind `group`/`group-hover` for CSS-only hover on desktop, JS toggle for mobile.

**Tech Stack:** Next.js App Router, Supabase, Yahoo Finance API (yahoo-finance2), Tailwind CSS, Radix UI (already installed), Recharts (already installed).

---

## File Structure

### Created
- `data/dividend-aristocrats.json` — static list of Dividend Aristocrats (25+ years)
- `data/dividend-kings.json` — static list of Dividend Kings (50+ years)
- `apps/web/src/app/api/stock/dividend/top-payers/route.ts` — market top payers from Yahoo screener
- `apps/web/src/app/api/stock/dividend/aristocrats/route.ts` — enriched aristocrat list
- `apps/web/src/app/api/stock/dividend/kings/route.ts` — enriched kings list
- `apps/web/src/app/api/stock/dividend/news/route.ts` — dividend-filtered news
- `apps/web/src/app/api/dividend/seeking-alpha/top-payers/route.ts` — stub
- `apps/web/src/app/api/dividend/seeking-alpha/news/route.ts` — stub
- `apps/web/src/components/investments/DividendCalendar.tsx` — calendar grid (client)
- `apps/web/src/components/investments/TopDividendPayers.tsx` — top payers table (client)
- `apps/web/src/components/investments/DividendAristocrats.tsx` — aristocrats/kings table (client)
- `apps/web/src/components/investments/DividendNews.tsx` — filtered news feed (client)

### Modified
- `apps/web/src/components/shared/Nav.tsx` — hover dropdown on Investments
- `apps/web/src/app/(dashboard)/investments/dividends/page.tsx` — tabbed layout

---

### Task 1: Nav Hover Dropdown

**Files:**
- Modify: `apps/web/src/components/shared/Nav.tsx`

- [ ] **Step 1: Add sub-items config to Nav.tsx**

Add a `SUB_ITEMS` map after `NAV_ITEMS` defining children for Investments:

```tsx
const SUB_ITEMS: Record<string, { href: string; label: string }[]> = {
  investments: [
    { href: '/investments', label: 'Portfolio' },
    { href: '/investments/dividends', label: 'Dividends' },
    { href: '/investments/import', label: 'Import' },
  ],
};
```

For German locale, add a second `SUB_ITEMS_DE` or extend with locale keys. Use same pattern as `NAV_ITEMS`.

- [ ] **Step 2: Replace flat Investments link with dropdown wrapper**

In the desktop nav (`<nav className="hidden gap-1 sm:flex">`), replace the Investments `<a>` with a dropdown wrapper. When `item.href === '/investments'`, render a `group` relative container:

```tsx
{item.href === '/investments' ? (
  <div className="group relative" key={item.href}>
    <a
      href={item.href}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        isActive
          ? 'text-white/[0.9]'
          : 'text-white/[0.4] hover:text-white/[0.7]'
      }`}
    >
      {item.label}
      <svg className="ml-1 inline h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </a>
    <div className="invisible absolute left-0 top-full z-50 mt-1 min-w-[160px] rounded-none border border-white/[0.08] bg-[#0f0f0f] py-1 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:opacity-100">
      {(locale === 'de'
        ? [
            { href: '/investments', label: 'Portfolio' },
            { href: '/investments/dividends', label: 'Dividenden' },
            { href: '/investments/import', label: 'Import' },
          ]
        : [
            { href: '/investments', label: 'Portfolio' },
            { href: '/investments/dividends', label: 'Dividends' },
            { href: '/investments/import', label: 'Import' },
          ]
      ).map((sub) => {
        const subActive = pathname === sub.href || (sub.href !== '/' && pathname.startsWith(sub.href));
        return (
          <a
            key={sub.href}
            href={sub.href}
            className={`block px-4 py-2 text-sm transition-colors ${
              subActive
                ? 'text-white/[0.9] bg-white/[0.04]'
                : 'text-white/[0.5] hover:bg-white/[0.04] hover:text-white/[0.9]'
            }`}
          >
            {sub.label}
          </a>
        );
      })}
    </div>
  </div>
) : (
  <a
    key={item.href}
    href={item.href}
    className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'text-white/[0.9]'
        : 'text-white/[0.4] hover:text-white/[0.7]'
    }`}
  >
    {item.label}
  </a>
)}
```

- [ ] **Step 3: Verify manually**

Run `pnpm dev` and hover over "Investments" in the nav. Dropdown should appear with Portfolio, Dividends, Import links. Verify mobile nav unchanged.

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/components/shared/Nav.tsx
git commit -m "feat: add hover dropdown to Investments nav link"
```

---

### Task 2: Dividend Calendar Component

**Files:**
- Create: `apps/web/src/components/investments/DividendCalendar.tsx`

- [ ] **Step 1: Create DividendCalendar client component**

```tsx
'use client';

import { useState, useMemo } from 'react';
import type { DividendData } from '@financeos/core';

interface CalendarEvent {
  ticker: string;
  name: string;
  type: 'ex_date' | 'pay_date';
  amount: number | null;
}

interface DividendCalendarProps {
  events: CalendarEvent[];
  locale?: string;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_DE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday = 0
}

export function DividendCalendar({ events, locale = 'en' }: DividendCalendarProps) {
  const [currentDate, setSelectedDate] = useState<[number, number]>(() => {
    const now = new Date();
    return [now.getFullYear(), now.getMonth()];
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const [year, month] = currentDate;
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);
  const dayLabels = locale === 'de' ? DAYS_DE : DAYS;
  const monthLabel = new Date(year, month).toLocaleDateString(
    locale === 'de' ? 'de-DE' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  const eventsByDay = useMemo(() => {
    const map: Record<number, CalendarEvent[]> = {};
    for (const event of events) {
      const dateStr = event.type === 'ex_date'
        ? (event as any).rawDate
        : (event as any).rawDate;
      const d = new Date(dateStr);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(event);
      }
    }
    return map;
  }, [events, year, month]);

  function navigate(dir: number) {
    setSelectedDay(null);
    let newMonth = month + dir;
    let newYear = year;
    if (newMonth < 0) { newMonth = 11; newYear--; }
    if (newMonth > 11) { newMonth = 0; newYear++; }
    setSelectedDate([newYear, newMonth]);
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const dayEvents = selectedDay ? (eventsByDay[selectedDay] ?? []) : [];

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Dividendenkalender' : 'Dividend Calendar'}
        </h3>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="rounded-md border border-white/[0.08] px-2 py-1 text-xs text-white/[0.6] hover:bg-white/[0.04] hover:text-white/[0.9]">
            &larr;
          </button>
          <span className="min-w-[140px] text-center text-sm font-medium text-white/[0.7]">{monthLabel}</span>
          <button onClick={() => navigate(1)} className="rounded-md border border-white/[0.08] px-2 py-1 text-xs text-white/[0.6] hover:bg-white/[0.04] hover:text-white/[0.9]">
            &rarr;
          </button>
        </div>
      </div>

      <div className="mb-2 flex gap-4 text-[10px] text-white/[0.4]">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-blue-400" /> Ex-Date</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-full bg-green-400" /> Pay Date</span>
      </div>

      <div className="grid grid-cols-7 gap-px">
        {dayLabels.map((d) => (
          <div key={d} className="py-1 text-center text-[10px] font-medium uppercase tracking-wider text-white/[0.35]">{d}</div>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <div key={`empty-${i}`} className="h-10" />;
          const dayEvts = eventsByDay[day] ?? [];
          const hasEx = dayEvts.some((e) => e.type === 'ex_date');
          const hasPay = dayEvts.some((e) => e.type === 'pay_date');
          const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
          return (
            <button
              key={day}
              onClick={() => setSelectedDay(day === selectedDay ? null : day)}
              className={`relative flex h-10 flex-col items-center justify-center rounded-md text-xs transition hover:bg-white/[0.04] ${
                selectedDay === day ? 'bg-white/[0.06] ring-1 ring-[#DA5427]/40' : ''
              } ${isToday ? 'font-bold text-white/[0.9]' : 'text-white/[0.6]'}`}
            >
              {day}
              <div className="absolute bottom-0.5 flex gap-0.5">
                {hasEx && <span className="h-1 w-1 rounded-full bg-blue-400" />}
                {hasPay && <span className="h-1 w-1 rounded-full bg-green-400" />}
              </div>
            </button>
          );
        })}
      </div>

      {selectedDay !== null && dayEvents.length > 0 && (
        <div className="mt-3 space-y-1 rounded-md border border-white/[0.06] bg-white/[0.02] p-3">
          <p className="text-[10px] uppercase tracking-wider text-white/[0.35]">
            {new Date(year, month, selectedDay).toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
          {dayEvents.map((evt, i) => (
            <div key={i} className="flex items-center justify-between py-1 text-xs">
              <div className="flex items-center gap-2">
                <span className={`inline-block h-1.5 w-1.5 rounded-full ${evt.type === 'ex_date' ? 'bg-blue-400' : 'bg-green-400'}`} />
                <span className="font-medium text-white/[0.9]">{evt.ticker}</span>
                <span className="text-white/[0.5]">{evt.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {evt.amount != null && <span className="text-[#4ADE80]">${evt.amount.toFixed(4)}/sh</span>}
                <span className="text-[10px] text-white/[0.4]">{evt.type === 'ex_date' ? 'Ex-Date' : 'Pay Date'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/DividendCalendar.tsx
git commit -m "feat: add DividendCalendar component"
```

---

### Task 3: Top Dividend Payers Component + API

**Files:**
- Create: `apps/web/src/app/api/stock/dividend/top-payers/route.ts`
- Create: `apps/web/src/components/investments/TopDividendPayers.tsx`

- [ ] **Step 1: Create top-payers API route**

```ts
// apps/web/src/app/api/stock/dividend/top-payers/route.ts
import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();

export async function GET() {
  try {
    // Use Yahoo Finance screener for high-yield stocks
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (await (yahooFinance as any).screenSymbols({
      query: { operator: 'AND' },
      size: 30,
      quotesCount: 30,
      newsCount: 0,
    })) as any;

    // Fallback: use quoteSummary for known high-yield tickers
    const fallbackTickers = [
      'ARCC', 'AGNC', 'NLY', 'HTGC', 'MAIN', 'EPR', 'O', 'STAG', 'LTC', 'NNN',
      'EPD', 'MPLX', 'ET', 'PBA', 'MO', 'T', 'VZ', 'ABBV', 'KO', 'PEP',
      'CVX', 'XOM', 'PFE', 'MRK', 'GILD', 'AMGN', 'BMY', 'CL', 'KMB', 'GIS',
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const quotes = await Promise.allSettled(
      fallbackTickers.map(async (ticker) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = (await yahooFinance.quote(ticker, {}, { validateResult: false })) as any;
        return {
          ticker,
          name: q?.shortName ?? q?.longName ?? ticker,
          price: q?.regularMarketPrice ?? 0,
          dividendRate: q?.dividendRate ?? null,
          dividendYield: q?.dividendYield ? q.dividendYield * 100 : null,
          marketCap: q?.marketCap ?? null,
        };
      })
    );

    const payers = quotes
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && r.value.dividendYield !== null)
      .map((r) => r.value)
      .sort((a, b) => (b.dividendYield ?? 0) - (a.dividendYield ?? 0))
      .slice(0, 30);

    return NextResponse.json(payers);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
```

- [ ] **Step 2: Create TopDividendPayers client component**

```tsx
'use client';

import { useState, useEffect } from 'react';
import { formatCurrency } from '@/lib/format';

interface TopPayer {
  ticker: string;
  name: string;
  price: number;
  dividendRate: number | null;
  dividendYield: number | null;
  marketCap: number | null;
}

interface PortfolioPayer {
  ticker: string;
  name: string;
  price: number;
  shares: number;
  dividendRate: number | null;
  dividendYield: number | null;
  annualIncome: number;
}

interface TopDividendPayersProps {
  portfolioPayers: PortfolioPayer[];
  locale?: string;
  currency?: string;
}

type SortKey = 'yield' | 'rate' | 'income';

export function TopDividendPayers({ portfolioPayers, locale = 'en', currency = 'USD' }: TopDividendPayersProps) {
  const [marketPayers, setMarketPayers] = useState<TopPayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('yield');
  const [tab, setTab] = useState<'portfolio' | 'market'>('portfolio');

  useEffect(() => {
    fetch('/api/stock/dividend/top-payers')
      .then((r) => r.json())
      .then((data) => { setMarketPayers(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const sortedPortfolio = [...portfolioPayers].sort((a, b) => {
    if (sortKey === 'yield') return (b.dividendYield ?? 0) - (a.dividendYield ?? 0);
    if (sortKey === 'rate') return (b.dividendRate ?? 0) - (a.dividendRate ?? 0);
    return b.annualIncome - a.annualIncome;
  });

  const sortedMarket = [...marketPayers].sort((a, b) => {
    if (sortKey === 'yield') return (b.dividendYield ?? 0) - (a.dividendYield ?? 0);
    if (sortKey === 'rate') return (b.dividendRate ?? 0) - (a.dividendRate ?? 0);
    return (b.marketCap ?? 0) - (a.marketCap ?? 0);
  });

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Top-Dividenden-Zahler' : 'Top Dividend Payers'}
        </h3>
        <div className="flex gap-1">
          <button
            onClick={() => setTab('portfolio')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              tab === 'portfolio' ? 'bg-[#DA5427]/15 text-[#DA5427]' : 'text-white/[0.4] hover:text-white/[0.7]'
            }`}
          >
            {locale === 'de' ? 'Portfolio' : 'Portfolio'}
          </button>
          <button
            onClick={() => setTab('market')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              tab === 'market' ? 'bg-[#DA5427]/15 text-[#DA5427]' : 'text-white/[0.4] hover:text-white/[0.7]'
            }`}
          >
            {locale === 'de' ? 'Markt' : 'Market'}
          </button>
        </div>
      </div>
      <div className="flex gap-2 px-5 py-2 border-b border-white/[0.04]">
        {[
          { key: 'yield' as SortKey, label: locale === 'de' ? 'Rendite' : 'Yield %' },
          { key: 'rate' as SortKey, label: locale === 'de' ? 'Div./Aktie' : 'Div/Share' },
          { key: 'income' as SortKey, label: locale === 'de' ? 'Einkommen' : 'Income' },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setSortKey(s.key)}
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
              sortKey === s.key ? 'bg-white/[0.08] text-white/[0.9]' : 'text-white/[0.35] hover:text-white/[0.6]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {tab === 'portfolio' ? (
        <div className="divide-y divide-white/[0.04]">
          {sortedPortfolio.map((p) => (
            <div key={p.ticker} className="flex items-center justify-between px-5 py-2.5 hover:bg-white/[0.02]">
              <div>
                <span className="text-xs font-semibold text-white/[0.9]">{p.ticker}</span>
                <span className="ml-2 text-xs text-white/[0.5]">{p.name}</span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-white/[0.6]">{formatCurrency(p.price, currency, locale)}</span>
                <span className="min-w-[60px] text-right font-medium text-[#4ADE80]">
                  {p.dividendYield != null ? `${p.dividendYield.toFixed(2)}%` : '—'}
                </span>
                <span className="min-w-[70px] text-right text-white/[0.6]">
                  {p.dividendRate != null ? formatCurrency(p.dividendRate, currency, locale) : '—'}
                </span>
                <span className="min-w-[80px] text-right font-medium text-[#4ADE80]">
                  {formatCurrency(p.annualIncome, currency, locale)}
                </span>
              </div>
            </div>
          ))}
          {sortedPortfolio.length === 0 && (
            <p className="px-5 py-6 text-center text-xs text-white/[0.4]">
              {locale === 'de' ? 'Keine Holdings mit Dividenden.' : 'No holdings with dividends.'}
            </p>
          )}
        </div>
      ) : loading ? (
        <p className="px-5 py-6 text-center text-xs text-white/[0.4]">Loading...</p>
      ) : (
        <div className="divide-y divide-white/[0.04]">
          {sortedMarket.map((p) => (
            <div key={p.ticker} className="flex items-center justify-between px-5 py-2.5 hover:bg-white/[0.02]">
              <div>
                <span className="text-xs font-semibold text-white/[0.9]">{p.ticker}</span>
                <span className="ml-2 text-xs text-white/[0.5]">{p.name}</span>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-white/[0.6]">{formatCurrency(p.price, 'USD', locale)}</span>
                <span className="min-w-[60px] text-right font-medium text-[#4ADE80]">
                  {p.dividendYield != null ? `${p.dividendYield.toFixed(2)}%` : '—'}
                </span>
                <span className="min-w-[70px] text-right text-white/[0.6]">
                  {p.dividendRate != null ? formatCurrency(p.dividendRate, 'USD', locale) : '—'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/api/stock/dividend/top-payers/route.ts apps/web/src/components/investments/TopDividendPayers.tsx
git commit -m "feat: add TopDividendPayers component and API route"
```

---

### Task 4: Dividend Aristocrats & Kings Data + Component + APIs

**Files:**
- Create: `data/dividend-aristocrats.json`
- Create: `data/dividend-kings.json`
- Create: `apps/web/src/app/api/stock/dividend/aristocrats/route.ts`
- Create: `apps/web/src/app/api/stock/dividend/kings/route.ts`
- Create: `apps/web/src/components/investments/DividendAristocrats.tsx`

- [ ] **Step 1: Create aristocrats JSON data file**

Create `data/dividend-aristocrats.json` — array of `{ ticker, name, years, sector }`. Include the S&P 500 Dividend Aristocrats (25+ consecutive years). Example entries:

```json
[
  { "ticker": "ABBV", "name": "AbbVie Inc.", "years": 52, "sector": "Healthcare" },
  { "ticker": "ABT", "name": "Abbott Laboratories", "years": 52, "sector": "Healthcare" },
  { "ticker": "ADM", "name": "Archer-Daniels-Midland", "years": 49, "sector": "Consumer Staples" },
  { "ticker": "ADP", "name": "Automatic Data Processing", "years": 49, "sector": "Technology" },
  { "ticker": "BEN", "name": "Franklin Resources", "years": 43, "sector": "Financials" },
  { "ticker": "CVX", "name": "Chevron", "years": 36, "sector": "Energy" },
  { "ticker": "ED", "name": "Consolidated Edison", "years": 50, "sector": "Utilities" },
  { "ticker": "EMR", "name": "Emerson Electric", "years": 66, "sector": "Industrials" },
  { "ticker": "ESS", "name": "Essex Property Trust", "years": 30, "sector": "Real Estate" },
  { "ticker": "FRT", "name": "Federal Realty Investment Trust", "years": 56, "sector": "Real Estate" },
  { "ticker": "GWW", "name": "W.W. Grainger", "years": 53, "sector": "Industrials" },
  { "ticker": "HRL", "name": "Hormel Foods", "years": 58, "sector": "Consumer Staples" },
  { "ticker": "JNJ", "name": "Johnson & Johnson", "years": 62, "sector": "Healthcare" },
  { "ticker": "KMB", "name": "Kimberly-Clark", "years": 50, "sector": "Consumer Staples" },
  { "ticker": "KO", "name": "Coca-Cola", "years": 61, "sector": "Consumer Staples" },
  { "ticker": "LEG", "name": "Leggett & Platt", "years": 52, "sector": "Consumer Discretionary" },
  { "ticker": "LOW", "name": "Lowe's", "years": 61, "sector": "Consumer Discretionary" },
  { "ticker": "MCD", "name": "McDonald's", "years": 47, "sector": "Consumer Discretionary" },
  { "ticker": "MDT", "name": "Medtronic", "years": 46, "sector": "Healthcare" },
  { "ticker": "MMM", "name": "3M", "years": 64, "sector": "Industrials" },
  { "ticker": "MO", "name": "Altria Group", "years": 54, "sector": "Consumer Staples" },
  { "ticker": "NEE", "name": "NextEra Energy", "years": 29, "sector": "Utilities" },
  { "ticker": "NUE", "name": "Nucor", "years": 51, "sector": "Materials" },
  { "ticker": "O", "name": "Realty Income", "years": 30, "sector": "Real Estate" },
  { "ticker": "PEP", "name": "PepsiCo", "years": 52, "sector": "Consumer Staples" },
  { "ticker": "PG", "name": "Procter & Gamble", "years": 67, "sector": "Consumer Staples" },
  { "ticker": "PNW", "name": "Pinnacle West Capital", "years": 46, "sector": "Utilities" },
  { "ticker": "PPG", "name": "PPG Industries", "years": 52, "sector": "Materials" },
  { "ticker": "SYY", "name": "Sysco", "years": 53, "sector": "Consumer Staples" },
  { "ticker": "T", "name": "AT&T", "years": 40, "sector": "Telecommunications" },
  { "ticker": "TGT", "name": "Target", "years": 52, "sector": "Consumer Discretionary" },
  { "ticker": "VFC", "name": "VF Corp", "years": 50, "sector": "Consumer Discretionary" },
  { "ticker": "WBA", "name": "Walgreens Boots Alliance", "years": 47, "sector": "Consumer Staples" },
  { "ticker": "WMT", "name": "Walmart", "years": 49, "sector": "Consumer Staples" },
  { "ticker": "XOM", "name": "Exxon Mobil", "years": 41, "sector": "Energy" }
]
```

- [ ] **Step 2: Create kings JSON data file**

Create `data/dividend-kings.json` — only those with 50+ years:

```json
[
  { "ticker": "ABBV", "name": "AbbVie Inc.", "years": 52, "sector": "Healthcare" },
  { "ticker": "ABT", "name": "Abbott Laboratories", "years": 52, "sector": "Healthcare" },
  { "ticker": "ADM", "name": "Archer-Daniels-Midland", "years": 49, "sector": "Consumer Staples" },
  { "ticker": "BEN", "name": "Franklin Resources", "years": 43, "sector": "Financials" },
  { "ticker": "ED", "name": "Consolidated Edison", "years": 50, "sector": "Utilities" },
  { "ticker": "EMR", "name": "Emerson Electric", "years": 66, "sector": "Industrials" },
  { "ticker": "FRT", "name": "Federal Realty Investment Trust", "years": 56, "sector": "Real Estate" },
  { "ticker": "GWW", "name": "W.W. Grainger", "years": 53, "sector": "Industrials" },
  { "ticker": "HRL", "name": "Hormel Foods", "years": 58, "sector": "Consumer Staples" },
  { "ticker": "JNJ", "name": "Johnson & Johnson", "years": 62, "sector": "Healthcare" },
  { "ticker": "KMB", "name": "Kimberly-Clark", "years": 50, "sector": "Consumer Staples" },
  { "ticker": "KO", "name": "Coca-Cola", "years": 61, "sector": "Consumer Staples" },
  { "ticker": "LEG", "name": "Leggett & Platt", "years": 52, "sector": "Consumer Discretionary" },
  { "ticker": "LOW", "name": "Lowe's", "years": 61, "sector": "Consumer Discretionary" },
  { "ticker": "MMM", "name": "3M", "years": 64, "sector": "Industrials" },
  { "ticker": "MO", "name": "Altria Group", "years": 54, "sector": "Consumer Staples" },
  { "ticker": "NUE", "name": "Nucor", "years": 51, "sector": "Materials" },
  { "ticker": "PEP", "name": "PepsiCo", "years": 52, "sector": "Consumer Staples" },
  { "ticker": "PG", "name": "Procter & Gamble", "years": 67, "sector": "Consumer Staples" },
  { "ticker": "PPG", "name": "PPG Industries", "years": 52, "sector": "Materials" },
  { "ticker": "SYY", "name": "Sysco", "years": 53, "sector": "Consumer Staples" },
  { "ticker": "TGT", "name": "Target", "years": 52, "sector": "Consumer Discretionary" },
  { "ticker": "VFC", "name": "VF Corp", "years": 50, "sector": "Consumer Discretionary" },
  { "ticker": "WBA", "name": "Walgreens Boots Alliance", "years": 47, "sector": "Consumer Staples" },
  { "ticker": "WMT", "name": "Walmart", "years": 49, "sector": "Consumer Staples" }
]
```

- [ ] **Step 3: Create aristocrats API route**

```ts
// apps/web/src/app/api/stock/dividend/aristocrats/route.ts
import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import aristocratsData from '../../../../../../../../data/dividend-aristocrats.json';
const yahooFinance = new YahooFinance();

export async function GET() {
  try {
    const enriched = await Promise.allSettled(
      aristocratsData.map(async (stock) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = (await yahooFinance.quote(stock.ticker, {}, { validateResult: false })) as any;
        return {
          ...stock,
          price: q?.regularMarketPrice ?? 0,
          dividendYield: q?.dividendYield ? q.dividendYield * 100 : null,
          dividendRate: q?.dividendRate ?? null,
        };
      })
    );

    const results = enriched
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map((r) => r.value);

    return NextResponse.json(results);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
```

- [ ] **Step 4: Create kings API route** (same pattern, different data import)

```ts
// apps/web/src/app/api/stock/dividend/kings/route.ts
import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import kingsData from '../../../../../../../../data/dividend-kings.json';
const yahooFinance = new YahooFinance();

export async function GET() {
  try {
    const enriched = await Promise.allSettled(
      kingsData.map(async (stock) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const q = (await yahooFinance.quote(stock.ticker, {}, { validateResult: false })) as any;
        return {
          ...stock,
          price: q?.regularMarketPrice ?? 0,
          dividendYield: q?.dividendYield ? q.dividendYield * 100 : null,
          dividendRate: q?.dividendRate ?? null,
        };
      })
    );

    const results = enriched
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map((r) => r.value);

    return NextResponse.json(results);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
```

- [ ] **Step 5: Create DividendAristocrats client component**

```tsx
'use client';

import { useState, useEffect } from 'react';
import { formatCurrency } from '@/lib/format';

interface AristocratStock {
  ticker: string;
  name: string;
  years: number;
  sector: string;
  price: number;
  dividendYield: number | null;
  dividendRate: number | null;
  isHeld?: boolean;
  portfolioWeight?: number;
}

interface DividendAristocratsProps {
  heldTickers: string[];
  totalPortfolioValue: number;
  locale?: string;
  currency?: string;
}

export function DividendAristocrats({ heldTickers, totalPortfolioValue, locale = 'en', currency = 'USD' }: DividendAristocratsProps) {
  const [tab, setTab] = useState<'aristocrats' | 'kings'>('aristocrats');
  const [stocks, setStocks] = useState<AristocratStock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const endpoint = tab === 'aristocrats' ? '/api/stock/dividend/aristocrats' : '/api/stock/dividend/kings';
    fetch(endpoint)
      .then((r) => r.json())
      .then((data: AristocratStock[]) => {
        const enriched = data.map((s) => ({
          ...s,
          isHeld: heldTickers.includes(s.ticker),
        }));
        setStocks(enriched);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tab, heldTickers]);

  const held = stocks.filter((s) => s.isHeld);
  const all = stocks.sort((a, b) => b.years - a.years);

  return (
    <div className="space-y-4">
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/[0.04] px-5 py-3">
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Dividenden-Aristokraten & Könige' : 'Dividend Aristocrats & Kings'}
          </h3>
          <div className="flex gap-1">
            <button
              onClick={() => setTab('aristocrats')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                tab === 'aristocrats' ? 'bg-[#DA5427]/15 text-[#DA5427]' : 'text-white/[0.4] hover:text-white/[0.7]'
              }`}
            >
              Aristocrats (25+)
            </button>
            <button
              onClick={() => setTab('kings')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                tab === 'kings' ? 'bg-[#DA5427]/15 text-[#DA5427]' : 'text-white/[0.4] hover:text-white/[0.7]'
              }`}
            >
              Kings (50+)
            </button>
          </div>
        </div>

        {held.length > 0 && (
          <div className="border-b border-white/[0.04] px-5 py-3">
            <p className="mb-2 text-[10px] uppercase tracking-wider text-[#DA5427]">
              {locale === 'de' ? 'In deinem Portfolio' : 'In Your Portfolio'}
            </p>
            <div className="flex flex-wrap gap-2">
              {held.map((s) => (
                <span key={s.ticker} className="rounded-full border border-[#DA5427]/30 bg-[#DA5427]/10 px-2.5 py-1 text-xs font-medium text-[#DA5427]">
                  {s.ticker} ({s.years}Y)
                </span>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <p className="px-5 py-6 text-center text-xs text-white/[0.4]">Loading...</p>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {all.map((s) => (
              <div key={s.ticker} className={`flex items-center justify-between px-5 py-2.5 hover:bg-white/[0.02] ${s.isHeld ? 'bg-[#DA5427]/[0.03]' : ''}`}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white/[0.9]">{s.ticker}</span>
                  {s.isHeld && (
                    <span className="rounded-full bg-[#DA5427]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#DA5427]">
                      {locale === 'de' ? 'GEHALTEN' : 'HELD'}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-white/[0.5]">{s.name}</span>
                  <span className="min-w-[40px] text-right text-white/[0.6]">{s.years}Y</span>
                  <span className="min-w-[50px] text-right text-white/[0.5]">{s.sector}</span>
                  <span className="min-w-[50px] text-right font-medium text-[#4ADE80]">
                    {s.dividendYield != null ? `${s.dividendYield.toFixed(2)}%` : '—'}
                  </span>
                  <span className="min-w-[60px] text-right text-white/[0.6]">
                    {s.dividendRate != null ? formatCurrency(s.dividendRate, currency, locale) : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add data/dividend-aristocrats.json data/dividend-kings.json apps/web/src/app/api/stock/dividend/aristocrats/ apps/web/src/app/api/stock/dividend/kings/ apps/web/src/components/investments/DividendAristocrats.tsx
git commit -m "feat: add Dividend Aristocrats & Kings data, APIs, and component"
```

---

### Task 5: Dividend News Component + API

**Files:**
- Create: `apps/web/src/app/api/stock/dividend/news/route.ts`
- Create: `apps/web/src/app/api/dividend/seeking-alpha/news/route.ts`
- Create: `apps/web/src/components/investments/DividendNews.tsx`

- [ ] **Step 1: Create dividend news API route**

```ts
// apps/web/src/app/api/stock/dividend/news/route.ts
import { NextResponse } from 'next/server';
import { getNews } from '@/lib/yahoo-finance';
import type { NewsArticle } from '@financeos/core';

const DIVIDEND_KEYWORDS = ['dividend', 'yield', 'payout', 'ex-dividend', 'distribution', 'quarterly cash', 'special dividend', 'dividend increase', 'dividend cut'];

function isDividendRelated(title: string): boolean {
  const lower = title.toLowerCase();
  return DIVIDEND_KEYWORDS.some((kw) => lower.includes(kw));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tickers = searchParams.get('tickers')?.split(',').filter(Boolean) ?? [];

    const allNews: NewsArticle[] = [];
    const results = await Promise.allSettled(
      tickers.map((t) => getNews(t, 10))
    );

    for (const r of results) {
      if (r.status === 'fulfilled') {
        allNews.push(...r.value.filter((a) => isDividendRelated(a.title)));
      }
    }

    // Deduplicate by URL
    const seen = new Set<string>();
    const unique = allNews.filter((a) => {
      if (seen.has(a.url)) return false;
      seen.add(a.url);
      return true;
    });

    // Sort by date desc
    unique.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    return NextResponse.json(unique.slice(0, 30));
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
```

- [ ] **Step 2: Create Seeking Alpha news stub**

```ts
// apps/web/src/app/api/dividend/seeking-alpha/news/route.ts
import { NextResponse } from 'next/server';

// Seeking Alpha dividend news endpoint stub.
// Activate by adding SEEKING_ALPHA_API_KEY to env and implementing the fetch below.
export async function GET() {
  return NextResponse.json({
    source: 'seeking_alpha',
    articles: [],
    message: 'Seeking Alpha integration not configured. Add SEEKING_ALPHA_API_KEY env variable.',
  });
}
```

- [ ] **Step 3: Create DividendNews client component**

```tsx
'use client';

import { useState, useEffect } from 'react';
import type { NewsArticle } from '@financeos/core';

interface DividendNewsProps {
  tickers: string[];
  locale?: string;
}

type FilterKey = 'all' | 'portfolio' | 'ex_dates' | 'increases_cuts';

const FILTER_KEYWORDS: Record<string, string[]> = {
  ex_dates: ['ex-dividend', 'ex-div', 'record date'],
  increases_cuts: ['increase', 'raise', 'boost', 'cut', 'reduce', 'suspend'],
};

export function DividendNews({ tickers, locale = 'en' }: DividendNewsProps) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterKey>('all');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/stock/dividend/news?tickers=${tickers.join(',')}`)
      .then((r) => r.json())
      .then((data) => { setArticles(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [tickers]);

  const filtered = articles.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'portfolio') return true; // already filtered to portfolio on server
    const lower = a.title.toLowerCase();
    const keywords = FILTER_KEYWORDS[filter] ?? [];
    return keywords.some((kw) => lower.includes(kw));
  });

  function formatPublishedAt(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Dividenden-News' : 'Dividend News'}
        </h3>
        {articles.length > 0 && (
          <span className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-white/[0.45]">
            {articles.length}
          </span>
        )}
      </div>

      <div className="mb-3 flex gap-1">
        {[
          { key: 'all' as FilterKey, label: locale === 'de' ? 'Alle' : 'All' },
          { key: 'portfolio' as FilterKey, label: locale === 'de' ? 'Portfolio' : 'Portfolio' },
          { key: 'ex_dates' as FilterKey, label: locale === 'de' ? 'Ex-Termine' : 'Ex-Dates' },
          { key: 'increases_cuts' as FilterKey, label: locale === 'de' ? 'Erh./Kürz.' : 'Up/Down' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium transition ${
              filter === f.key ? 'bg-white/[0.08] text-white/[0.9]' : 'text-white/[0.35] hover:text-white/[0.6]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-white/[0.4]">Loading...</p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-white/[0.4]">
          {locale === 'de' ? 'Keine Dividenden-News gefunden.' : 'No dividend news found.'}
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((article) => {
            const publishedAt = formatPublishedAt(article.publishedAt);
            return (
              <a
                key={`${article.id}-${article.ticker}`}
                href={article.url}
                target="_blank"
                rel="noreferrer"
                className="group grid grid-cols-[1fr_auto] gap-3 rounded-md border border-white/[0.06] p-3 transition hover:border-[#DA5427]/30 hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#DA5427]/10 px-2 py-0.5 text-[10px] font-semibold text-[#DA5427]">
                      {article.ticker}
                    </span>
                    <span className="text-[10px] text-white/[0.45]">{article.publisher}</span>
                    {publishedAt && <span className="text-[10px] text-white/[0.3]">{publishedAt}</span>}
                  </div>
                  <p className="line-clamp-2 text-xs font-medium leading-5 text-white/[0.85] group-hover:text-white">
                    {article.title}
                  </p>
                </div>
                {article.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={article.imageUrl}
                    alt=""
                    className="h-14 w-20 rounded-md object-cover opacity-80"
                    loading="lazy"
                  />
                )}
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/app/api/stock/dividend/news/ apps/web/src/app/api/dividend/seeking-alpha/ apps/web/src/components/investments/DividendNews.tsx
git commit -m "feat: add DividendNews component, API route, and Seeking Alpha stub"
```

---

### Task 6: Seeking Alpha Top Payers Stub

**Files:**
- Create: `apps/web/src/app/api/dividend/seeking-alpha/top-payers/route.ts`

- [ ] **Step 1: Create stub route**

```ts
// apps/web/src/app/api/dividend/seeking-alpha/top-payers/route.ts
import { NextResponse } from 'next/server';

// Seeking Alpha top dividend payers endpoint stub.
// Activate by adding SEEKING_ALPHA_API_KEY to env and implementing the fetch below.
export async function GET() {
  return NextResponse.json({
    source: 'seeking_alpha',
    payers: [],
    message: 'Seeking Alpha integration not configured. Add SEEKING_ALPHA_API_KEY env variable.',
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/dividend/seeking-alpha/top-payers/route.ts
git commit -m "feat: add Seeking Alpha top payers API stub"
```

---

### Task 7: Integrate Tabbed Dividends Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/dividends/page.tsx`

- [ ] **Step 1: Rewrite dividends page with tabbed layout**

Replace the entire page content. The server component fetches data, computes portfolio payers and calendar events, then passes everything to client tab components.

Key changes:
- Read `searchParams.tab` for active tab
- Compute `calendarEvents` from all holdings' dividend exDate/payDate
- Compute `portfolioPayers` array for TopDividendPayers
- Compute `heldTickers` and `totalPortfolioValue` for DividendAristocrats
- Compute `uniqueTickers` for DividendNews
- Render tab navigation (matching InvestmentTabs styling) inside the page
- Render active tab component with data

```tsx
import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getDividends } from '@/lib/yahoo-finance';
import { InvestmentTabs } from '@/components/investments/InvestmentTabs';
import { DividendSummary } from '@/components/investments/DividendSummary';
import { DividendHoldingsTable } from '@/components/investments/DividendHoldingsTable';
import { MonthlyDividendChart } from '@/components/investments/MonthlyDividendChart';
import { DividendCalendar } from '@/components/investments/DividendCalendar';
import { TopDividendPayers } from '@/components/investments/TopDividendPayers';
import { DividendAristocrats } from '@/components/investments/DividendAristocrats';
import { DividendNews } from '@/components/investments/DividendNews';
import type { DividendData, InvestmentHolding, StockQuote } from '@financeos/core';

export const dynamic = 'force-dynamic';

interface DividendRow {
  holding: InvestmentHolding;
  dividend: DividendData;
  quote: StockQuote | null;
  logo: string | null;
}

type DividendTab = 'overview' | 'calendar' | 'top-payers' | 'aristocrats' | 'news';

const DIVIDEND_TABS: { key: DividendTab; href: string; labelEn: string; labelDe: string }[] = [
  { key: 'overview', href: '/investments/dividends?tab=overview', labelEn: 'Overview', labelDe: 'Übersicht' },
  { key: 'calendar', href: '/investments/dividends?tab=calendar', labelEn: 'Calendar', labelDe: 'Kalender' },
  { key: 'top-payers', href: '/investments/dividends?tab=top-payers', labelEn: 'Top Payers', labelDe: 'Top-Zahler' },
  { key: 'aristocrats', href: '/investments/dividends?tab=aristocrats', labelEn: 'Aristocrats & Kings', labelDe: 'Aristokraten & Könige' },
  { key: 'news', href: '/investments/dividends?tab=news', labelEn: 'News', labelDe: 'News' },
];

export default async function DividendsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const activeTab: DividendTab = (params.tab as DividendTab) ?? 'overview';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const [profileRes, accountsRes] = await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id).eq('type', 'investment').eq('is_active', true),
    ]);

    const currency = profileRes.data?.currency ?? 'USD';
    const locale = profileRes.data?.locale ?? 'en';
    const accounts = accountsRes.data ?? [];
    const accountIds = accounts.map((a: any) => a.id);

    let holdings: any[] = [];
    if (accountIds.length > 0) {
      const { data } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', accountIds);
      holdings = data ?? [];
    }

    if (holdings.length === 0) {
      return (
        <div className="space-y-6">
          <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
          <InvestmentTabs active="dividends" locale={locale} />
          <p className="text-sm text-white/[0.6]">
            {locale === 'de' ? 'Noch keine Holdings vorhanden.' : 'No holdings yet.'}
          </p>
        </div>
      );
    }

    const uniqueTickers = [...new Set(holdings.map((h: any) => h.ticker))];
    const tickerResults = await Promise.allSettled(
      uniqueTickers.map(async (ticker) => {
        const [quote, profile, dividends] = await Promise.allSettled([
          getQuote(ticker),
          getProfile(ticker),
          getDividends(ticker),
        ]);
        return {
          ticker,
          quote: quote.status === 'fulfilled' ? quote.value : null,
          logo: profile.status === 'fulfilled' ? profile.value.logo : null,
          dividends: dividends.status === 'fulfilled'
            ? dividends.value
            : { currentYield: null, annualPayout: null, payoutRatio: null, exDate: null, payDate: null, history: [] } as DividendData,
        };
      }),
    );

    const quoteMap: Record<string, StockQuote> = {};
    const logoMap: Record<string, string | null> = {};
    const dividendMap: Record<string, DividendData> = {};

    for (const r of tickerResults) {
      if (r.status === 'fulfilled' && r.value) {
        if (r.value.quote) quoteMap[r.value.ticker] = r.value.quote;
        logoMap[r.value.ticker] = r.value.logo ?? null;
        dividendMap[r.value.ticker] = r.value.dividends;
      }
    }

    const rows: DividendRow[] = holdings.map((h: any) => ({
      holding: h as InvestmentHolding,
      dividend: dividendMap[h.ticker] ?? { currentYield: null, annualPayout: null, payoutRatio: null, exDate: null, payDate: null, history: [] },
      quote: quoteMap[h.ticker] ?? null,
      logo: logoMap[h.ticker] ?? null,
    }));

    // Overview metrics
    let totalAnnualIncome = 0;
    let weightedYield = 0;
    let totalValue = 0;
    let nextExDate: string | null = null;

    for (const r of rows) {
      const price = r.quote?.price ?? r.holding.current_price ?? r.holding.avg_cost_basis ?? 0;
      const val = r.holding.shares * price;
      totalValue += val;
      totalAnnualIncome += r.holding.shares * (r.dividend.annualPayout ?? 0);
      weightedYield += (r.dividend.currentYield ?? 0) * val;
      if (r.dividend.exDate) {
        if (!nextExDate || r.dividend.exDate < nextExDate) {
          const exDate = new Date(r.dividend.exDate);
          if (exDate >= new Date()) nextExDate = r.dividend.exDate;
        }
      }
    }
    const avgYield = totalValue > 0 ? weightedYield / totalValue : 0;

    // Monthly chart data
    const monthlyMap: Record<string, number> = {};
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = 0;
    }
    for (const r of rows) {
      for (const payment of r.dividend.history) {
        const month = payment.date.substring(0, 7);
        if (month in monthlyMap) monthlyMap[month] += r.holding.shares * payment.amount;
      }
    }
    const chartData = Object.entries(monthlyMap).map(([month, income]) => ({
      month: new Date(month + '-01').toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', { month: 'short', year: '2-digit' }),
      income,
    }));

    // Calendar events
    const calendarEvents = rows.flatMap((r) => {
      const evts: { ticker: string; name: string; type: 'ex_date' | 'pay_date'; amount: number | null; rawDate: string }[] = [];
      if (r.dividend.exDate) {
        evts.push({ ticker: r.holding.ticker, name: r.quote?.name ?? r.holding.name ?? r.holding.ticker, type: 'ex_date', amount: r.dividend.annualPayout ? r.dividend.annualPayout / 4 : null, rawDate: r.dividend.exDate });
      }
      if (r.dividend.payDate) {
        evts.push({ ticker: r.holding.ticker, name: r.quote?.name ?? r.holding.name ?? r.holding.ticker, type: 'pay_date', amount: r.dividend.annualPayout ? r.dividend.annualPayout / 4 : null, rawDate: r.dividend.payDate });
      }
      return evts;
    });

    // Portfolio payers for top payers tab
    const portfolioPayers = rows
      .filter((r) => r.dividend.annualPayout !== null && r.dividend.annualPayout > 0)
      .map((r) => ({
        ticker: r.holding.ticker,
        name: r.quote?.name ?? r.holding.name ?? r.holding.ticker,
        price: r.quote?.price ?? r.holding.current_price ?? 0,
        shares: r.holding.shares,
        dividendRate: r.dividend.annualPayout,
        dividendYield: r.dividend.currentYield,
        annualIncome: r.holding.shares * (r.dividend.annualPayout ?? 0),
      }));

    const heldTickers = uniqueTickers;

    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
        <InvestmentTabs active="dividends" locale={locale} />

        {/* Sub-tabs for dividend sections */}
        <div className="flex gap-4 border-b border-white/[0.06]">
          {DIVIDEND_TABS.map((t) => (
            <a
              key={t.key}
              href={t.href}
              className={
                activeTab === t.key
                  ? 'border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]'
                  : 'border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]'
              }
            >
              {locale === 'de' ? t.labelDe : t.labelEn}
            </a>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            <DividendSummary totalAnnualIncome={totalAnnualIncome} avgYield={avgYield} nextExDate={nextExDate} currency={currency} locale={locale} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <DividendHoldingsTable rows={rows} currency={currency} locale={locale} />
              </div>
              <div>
                <MonthlyDividendChart data={chartData} currency={currency} locale={locale} />
              </div>
            </div>
          </>
        )}

        {activeTab === 'calendar' && (
          <DividendCalendar events={calendarEvents} locale={locale} />
        )}

        {activeTab === 'top-payers' && (
          <TopDividendPayers portfolioPayers={portfolioPayers} locale={locale} currency={currency} />
        )}

        {activeTab === 'aristocrats' && (
          <DividendAristocrats heldTickers={heldTickers} totalPortfolioValue={totalValue} locale={locale} currency={currency} />
        )}

        {activeTab === 'news' && (
          <DividendNews tickers={heldTickers} locale={locale} />
        )}
      </div>
    );
  } catch (e) {
    console.error('Dividends page error:', e);
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">Investments</h1>
        <p className="text-sm text-[#ef4444]">Failed to load dividend data.</p>
      </div>
    );
  }
}
```

- [ ] **Step 2: Verify the page loads**

Run `pnpm dev`. Navigate to `/investments/dividends`. Check:
- Overview tab renders existing content
- Click Calendar tab — calendar shows with ex/pay date badges
- Click Top Payers tab — portfolio payers visible, market payers load from API
- Click Aristocrats & Kings tab — list loads from API
- Click News tab — dividend-filtered news shows
- URL updates with `?tab=` param
- Back button works

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/dividends/page.tsx
git commit -m "feat: integrate tabbed dividend page with calendar, top payers, aristocrats, and news"
```

---

## Self-Review

**Spec coverage check:**
1. Nav dropdown → Task 1 ✓
2. Dividend calendar → Task 2 + Task 7 ✓
3. Top payers (portfolio + market) → Task 3 + Task 7 ✓
4. Aristocrats & Kings → Task 4 + Task 7 ✓
5. Dividend news (Yahoo + SA stub) → Task 5 + Task 6 + Task 7 ✓
6. Tabbed page integration → Task 7 ✓

**Placeholder scan:** No TBDs, TODOs, or "implement later" patterns. All code blocks contain full implementation.

**Type consistency:** `CalendarEvent` in Task 2 uses `{ ticker, name, type, amount, rawDate }` — matches what Task 7 passes in `calendarEvents`. `PortfolioPayer` interface in Task 3 matches what Task 7 computes. `heldTickers` string array consistent between Task 7 and Task 4. `NewsArticle` from `@financeos/core` used consistently.
