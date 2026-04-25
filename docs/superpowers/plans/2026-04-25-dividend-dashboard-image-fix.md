# Dividend Dashboard & Image Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix broken company logos across the investment tracker and add a new Dividends tab with portfolio-wide dividend dashboard.

**Architecture:** Reusable `CompanyLogo` component replaces all broken image instances. New `/investments/dividends` route fetches dividend data per holding via existing `getDividends()`. Shared `InvestmentTabs` component extracts the tab bar from all investment pages.

**Tech Stack:** Next.js 15 App Router (server components), Supabase, Recharts, Tailwind CSS

---

### Task 1: Create CompanyLogo component

**Files:**
- Create: `apps/web/src/components/investments/CompanyLogo.tsx`

- [ ] **Step 1: Create the CompanyLogo component**

```tsx
'use client';

import { useState } from 'react';

const COLORS = [
  'bg-[#DA5427]', 'bg-[#3b82f6]', 'bg-[#8b5cf6]', 'bg-[#f59e0b]',
  'bg-[#ef4444]', 'bg-[#6366f1]', 'bg-[#4ADE80]', 'bg-[#06b6d4]',
];

const SIZES = { sm: 24, md: 32, lg: 48 };

interface CompanyLogoProps {
  src: string | null | undefined;
  ticker: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({ src, ticker, alt, size = 'sm' }: CompanyLogoProps) {
  const [failed, setFailed] = useState(false);
  const px = SIZES[size];
  const fontSize = size === 'lg' ? 'text-lg' : size === 'md' ? 'text-xs' : 'text-[10px]';
  const radius = size === 'lg' ? 'rounded-lg' : 'rounded-sm';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt ?? ticker}
        width={px}
        height={px}
        className={radius}
        onError={() => setFailed(true)}
      />
    );
  }

  const colorIndex = ticker.charCodeAt(0) % COLORS.length;
  return (
    <div
      className={`${COLORS[colorIndex]} flex items-center justify-center ${fontSize} font-bold text-white ${radius}`}
      style={{ width: px, height: px }}
    >
      {ticker.charAt(0).toUpperCase()}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/CompanyLogo.tsx
git commit -m "feat: add CompanyLogo component with error fallback"
```

---

### Task 2: Replace images in HoldingsTable

**Files:**
- Modify: `apps/web/src/components/investments/HoldingsTable.tsx`

- [ ] **Step 1: Replace import and update HoldingsTable**

Remove the `import Image from 'next/image'` line. Add `import { CompanyLogo } from '@/components/investments/CompanyLogo'`.

Replace the desktop logo block (lines 62–75):

```tsx
// OLD:
{logoUrl ? (
  <Image
    src={logoUrl}
    alt={displayName}
    width={24}
    height={24}
    className="rounded-sm"
    unoptimized
  />
) : (
  <div className="flex h-6 w-6 items-center justify-center rounded-sm bg-[#DA5427]/20 text-[10px] font-bold text-[#DA5427]">
    {h.ticker.charAt(0)}
  </div>
)}

// NEW:
<CompanyLogo src={logoUrl} ticker={h.ticker} alt={displayName} size="sm" />
```

Replace the mobile logo block (lines 128–134):

```tsx
// OLD:
{logoUrl ? (
  <Image src={logoUrl} alt={displayName} width={32} height={32} className="rounded-sm" unoptimized />
) : (
  <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#DA5427]/20 text-xs font-bold text-[#DA5427]">
    {h.ticker.charAt(0)}
  </div>
)}

// NEW:
<CompanyLogo src={logoUrl} ticker={h.ticker} alt={displayName} size="sm" />
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/HoldingsTable.tsx
git commit -m "fix: use CompanyLogo in HoldingsTable for broken image fallback"
```

---

### Task 3: Replace images in CompanyOverview

**Files:**
- Modify: `apps/web/src/components/investments/CompanyOverview.tsx`

- [ ] **Step 1: Replace import and update CompanyOverview**

Remove `import Image from 'next/image'`. Add `import { CompanyLogo } from '@/components/investments/CompanyLogo'`.

Replace the logo block (lines 12–18):

```tsx
// OLD:
{profile.logo ? (
  <Image src={profile.logo} alt={profile.name} width={40} height={40} className="rounded-md" unoptimized />
) : (
  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#DA5427]/20 text-sm font-bold text-[#DA5427]">
    {profile.ticker.charAt(0)}
  </div>
)}

// NEW:
<CompanyLogo src={profile.logo} ticker={profile.ticker} alt={profile.name} size="md" />
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/CompanyOverview.tsx
git commit -m "fix: use CompanyLogo in CompanyOverview for broken image fallback"
```

---

### Task 4: Replace images in stock detail page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/[ticker]/page.tsx`

- [ ] **Step 1: Add import and replace logo block**

Add at top: `import { CompanyLogo } from '@/components/investments/CompanyLogo';`

Replace the header logo block (lines 77–83):

```tsx
// OLD:
{profile?.logo ? (
  <img src={profile.logo} alt={profile.name ?? ticker} width={48} height={48} className="rounded-lg" />
) : (
  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#DA5427]/20 text-lg font-bold text-[#DA5427]">
    {ticker.charAt(0)}
  </div>
)}

// NEW:
<CompanyLogo src={profile?.logo} ticker={ticker} alt={profile?.name ?? ticker} size="lg" />
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/\[ticker\]/page.tsx
git commit -m "fix: use CompanyLogo in stock detail page for broken image fallback"
```

---

### Task 5: Create InvestmentTabs shared component

**Files:**
- Create: `apps/web/src/components/investments/InvestmentTabs.tsx`

- [ ] **Step 1: Create the InvestmentTabs component**

```tsx
interface InvestmentTabsProps {
  active: 'portfolio' | 'dividends' | 'import';
  locale?: string;
}

export function InvestmentTabs({ active, locale = 'en' }: InvestmentTabsProps) {
  const tabs = [
    { key: 'portfolio' as const, href: '/investments', label: locale === 'de' ? 'Portfolio' : 'Portfolio' },
    { key: 'dividends' as const, href: '/investments/dividends', label: locale === 'de' ? 'Dividenden' : 'Dividends' },
    { key: 'import' as const, href: '/investments/import', label: locale === 'de' ? 'Import' : 'Import' },
  ];

  return (
    <div className="flex gap-4 border-b border-white/[0.06]">
      {tabs.map((tab) => (
        <a
          key={tab.key}
          href={tab.href}
          className={
            active === tab.key
              ? 'border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]'
              : 'border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]'
          }
        >
          {tab.label}
        </a>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/InvestmentTabs.tsx
git commit -m "feat: add shared InvestmentTabs component"
```

---

### Task 6: Refactor existing pages to use InvestmentTabs

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/page.tsx`
- Modify: `apps/web/src/app/(dashboard)/investments/import/page.tsx`

- [ ] **Step 1: Update investments page**

In `apps/web/src/app/(dashboard)/investments/page.tsx`:

Add import: `import { InvestmentTabs } from '@/components/investments/InvestmentTabs';`

Replace the tab bar (lines 102–115) with:

```tsx
<InvestmentTabs active="portfolio" locale={locale} />
```

- [ ] **Step 2: Update import page**

In `apps/web/src/app/(dashboard)/investments/import/page.tsx`:

Add import: `import { InvestmentTabs } from '@/components/investments/InvestmentTabs';`

Replace the tab bar (lines 29–42) with:

```tsx
<InvestmentTabs active="import" locale={locale} />
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/page.tsx apps/web/src/app/\(dashboard\)/investments/import/page.tsx
git commit -m "refactor: use shared InvestmentTabs in portfolio and import pages"
```

---

### Task 7: Create DividendSummary component

**Files:**
- Create: `apps/web/src/components/investments/DividendSummary.tsx`

- [ ] **Step 1: Create the DividendSummary component**

```tsx
import { formatCurrency } from '@/lib/format';

interface DividendSummaryProps {
  totalAnnualIncome: number;
  avgYield: number;
  nextExDate: string | null;
  currency?: string;
  locale?: string;
}

function MetricCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{label}</p>
      <p className={`mt-1 font-mono text-[28px] font-extrabold tracking-tight ${color ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

export function DividendSummary({ totalAnnualIncome, avgYield, nextExDate, currency = 'USD', locale = 'en' }: DividendSummaryProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricCard
        label={locale === 'de' ? 'Jahresdividende' : 'Annual Dividend Income'}
        value={formatCurrency(totalAnnualIncome, currency, locale)}
        color="text-[#4ADE80]"
      />
      <MetricCard
        label={locale === 'de' ? 'Durchschn. Rendite' : 'Avg Yield'}
        value={`${avgYield.toFixed(2)}%`}
      />
      <MetricCard
        label={locale === 'de' ? 'Nächster Ex-Tag' : 'Next Ex-Div Date'}
        value={nextExDate ?? (locale === 'de' ? 'Keine bekannt' : 'None upcoming')}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/DividendSummary.tsx
git commit -m "feat: add DividendSummary component"
```

---

### Task 8: Create DividendHoldingsTable component

**Files:**
- Create: `apps/web/src/components/investments/DividendHoldingsTable.tsx`

- [ ] **Step 1: Create the DividendHoldingsTable component**

```tsx
import type { DividendData, InvestmentHolding, StockQuote } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { formatCurrency } from '@/lib/format';

interface DividendRow {
  holding: InvestmentHolding;
  dividend: DividendData;
  quote: StockQuote | null;
  logo: string | null;
}

interface DividendHoldingsTableProps {
  rows: DividendRow[];
  currency?: string;
  locale?: string;
}

export function DividendHoldingsTable({ rows, currency = 'USD', locale = 'en' }: DividendHoldingsTableProps) {
  const filtered = rows.filter((r) => r.dividend.annualPayout !== null && r.dividend.annualPayout > 0);

  if (filtered.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl">
        <p className="text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Keine Holdings mit Dividendenzahlungen gefunden.'
            : 'No holdings with dividend payments found.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
      <div className="border-t border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Dividenden-Holdings' : 'Dividend Holdings'}</h3>
      </div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.18em] text-white/[0.35]">
              <th className="px-5 py-2 font-medium">Company</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Jährl. Ausschüttung' : 'Annual/Share'}</th>
              <th className="px-5 py-2 font-medium text-right">Yield</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Jährl. Einkommen' : 'Annual Income'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Letzte Zahlung' : 'Last Payment'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {filtered.map((r) => {
              const displayName = r.quote?.name ?? r.holding.name ?? r.holding.ticker;
              const annualIncome = r.holding.shares * (r.dividend.annualPayout ?? 0);
              const lastPayment = r.dividend.history.length > 0 ? r.dividend.history[0].date : '—';

              return (
                <tr key={r.holding.id} className="group cursor-pointer hover:bg-white/[0.02]">
                  <td className="px-5 py-2.5">
                    <a href={`/investments/${r.holding.ticker}`} className="flex items-center gap-2.5">
                      <CompanyLogo src={r.logo} ticker={r.holding.ticker} alt={displayName} size="sm" />
                      <div>
                        <div className="font-semibold text-white/[0.9] group-hover:text-[#DA5427]">{r.holding.ticker}</div>
                        <div className="max-w-[120px] truncate text-white/[0.6]">{displayName}</div>
                      </div>
                    </a>
                  </td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">{r.holding.shares}</td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">
                    {r.dividend.annualPayout != null ? formatCurrency(r.dividend.annualPayout, currency, locale) : '—'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-white/[0.9]">
                    {r.dividend.currentYield != null ? `${r.dividend.currentYield.toFixed(2)}%` : '—'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-[#4ADE80]">
                    {formatCurrency(annualIncome, currency, locale)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">{lastPayment}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <div className="space-y-2 p-3 sm:hidden">
        {filtered.map((r) => {
          const displayName = r.quote?.name ?? r.holding.name ?? r.holding.ticker;
          const annualIncome = r.holding.shares * (r.dividend.annualPayout ?? 0);
          const lastPayment = r.dividend.history.length > 0 ? r.dividend.history[0].date : '—';

          return (
            <a
              key={r.holding.id}
              href={`/investments/${r.holding.ticker}`}
              className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 hover:bg-white/[0.06]"
            >
              <CompanyLogo src={r.logo} ticker={r.holding.ticker} alt={displayName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white/[0.9]">{r.holding.ticker}</span>
                  <span className="font-medium text-[#4ADE80]">{formatCurrency(annualIncome, currency, locale)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-white/[0.6]">
                  <span className="truncate">{displayName}</span>
                  {r.dividend.currentYield != null && (
                    <span>{r.dividend.currentYield.toFixed(2)}%</span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-white/[0.4]">
                  {locale === 'de' ? 'Letzte Zahlung' : 'Last'}: {lastPayment}
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/DividendHoldingsTable.tsx
git commit -m "feat: add DividendHoldingsTable component"
```

---

### Task 9: Create MonthlyDividendChart component

**Files:**
- Create: `apps/web/src/components/investments/MonthlyDividendChart.tsx`

- [ ] **Step 1: Create the MonthlyDividendChart component**

```tsx
'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';

interface MonthlyDividendChartProps {
  data: { month: string; income: number }[];
  currency?: string;
  locale?: string;
}

export function MonthlyDividendChart({ data, currency = 'USD', locale = 'en' }: MonthlyDividendChartProps) {
  if (data.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Monatliches Dividendeneinkommen' : 'Monthly Dividend Income'}</h3>
        <p className="text-xs text-white/[0.4]">{locale === 'de' ? 'Noch keine Dividendendaten.' : 'No dividend data yet.'}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Monatliches Dividendeneinkommen' : 'Monthly Dividend Income'}</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
          <XAxis
            dataKey="month"
            tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatCurrency(v, currency, locale)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(15,15,15,0.95)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              fontSize: '12px',
              color: '#fff',
            }}
            formatter={(value: number) => [formatCurrency(value, currency, locale), locale === 'de' ? 'Einkommen' : 'Income']}
          />
          <Bar dataKey="income" fill="#4ADE80" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/MonthlyDividendChart.tsx
git commit -m "feat: add MonthlyDividendChart component"
```

---

### Task 10: Create Dividends page

**Files:**
- Create: `apps/web/src/app/(dashboard)/investments/dividends/page.tsx`

- [ ] **Step 1: Create the dividends page**

```tsx
import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getDividends } from '@/lib/yahoo-finance';
import { InvestmentTabs } from '@/components/investments/InvestmentTabs';
import { DividendSummary } from '@/components/investments/DividendSummary';
import { DividendHoldingsTable } from '@/components/investments/DividendHoldingsTable';
import { MonthlyDividendChart } from '@/components/investments/MonthlyDividendChart';
import type { DividendData, InvestmentHolding, StockQuote } from '@financeos/core';

export const dynamic = 'force-dynamic';

interface DividendRow {
  holding: InvestmentHolding;
  dividend: DividendData;
  quote: StockQuote | null;
  logo: string | null;
}

export default async function DividendsPage() {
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

    // Fetch quotes, logos, and dividend data for each unique ticker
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

    // Build rows
    const rows: DividendRow[] = holdings.map((h: any) => ({
      holding: h as InvestmentHolding,
      dividend: dividendMap[h.ticker] ?? { currentYield: null, annualPayout: null, payoutRatio: null, exDate: null, payDate: null, history: [] },
      quote: quoteMap[h.ticker] ?? null,
      logo: logoMap[h.ticker] ?? null,
    }));

    // Aggregate metrics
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
          if (exDate >= new Date()) {
            nextExDate = r.dividend.exDate;
          }
        }
      }
    }

    const avgYield = totalValue > 0 ? weightedYield / totalValue : 0;

    // Build monthly chart data (last 12 months)
    const monthlyMap: Record<string, number> = {};
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = 0;
    }

    for (const r of rows) {
      for (const payment of r.dividend.history) {
        const month = payment.date.substring(0, 7); // YYYY-MM
        if (month in monthlyMap) {
          monthlyMap[month] += r.holding.shares * payment.amount;
        }
      }
    }

    const chartData = Object.entries(monthlyMap).map(([month, income]) => ({
      month: new Date(month + '-01').toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', { month: 'short', year: '2-digit' }),
      income,
    }));

    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
        <InvestmentTabs active="dividends" locale={locale} />

        <DividendSummary
          totalAnnualIncome={totalAnnualIncome}
          avgYield={avgYield}
          nextExDate={nextExDate}
          currency={currency}
          locale={locale}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <DividendHoldingsTable rows={rows} currency={currency} locale={locale} />
          </div>
          <div>
            <MonthlyDividendChart data={chartData} currency={currency} locale={locale} />
          </div>
        </div>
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

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/dividends/page.tsx
git commit -m "feat: add dividends dashboard page with summary, table, and chart"
```

---

### Task 11: Build and verify

- [ ] **Step 1: Run the Next.js build to verify no type or compilation errors**

```bash
cd apps/web && npx next build
```

Expected: Build succeeds with no errors.

- [ ] **Step 2: Fix any issues if build fails, then re-run**

If there are type errors or missing imports, fix them and re-run the build.

- [ ] **Step 3: Final commit if any fixes were needed**

```bash
git add -A && git commit -m "fix: resolve build issues for dividend dashboard"
```
