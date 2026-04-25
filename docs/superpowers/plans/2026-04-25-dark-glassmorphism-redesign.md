# Dark Glassmorphism Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the entire FinanceOS app from the current teal/light theme to a dark glassmorphism aesthetic matching bridgemind.ai.

**Architecture:** CSS-only visual overhaul — no logic changes. Replace color system, fonts, and component styles across all pages. Dark-only theme (remove light mode and next-themes). All card surfaces become frosted glass with backdrop-blur. Grid pattern and radial glow overlays added to dashboard layout.

**Tech Stack:** Next.js 15, Tailwind CSS 3, Plus Jakarta Sans + JetBrains Mono (via next/font/google), existing Recharts and Radix UI.

**Spec:** `docs/superpowers/specs/2026-04-25-dark-glassmorphism-redesign.md`

---

## Task 1: Foundation — globals.css

**Files:**
- Modify: `apps/web/src/app/globals.css`

- [ ] **Step 1: Replace entire globals.css with new design tokens**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #0f0f0f;
  --foreground: rgba(255, 255, 255, 0.9);
  --card: rgba(255, 255, 255, 0.03);
  --card-foreground: rgba(255, 255, 255, 0.9);
  --card-border: rgba(255, 255, 255, 0.08);
  --card-border-hover: rgba(255, 255, 255, 0.14);
  --card-hover: rgba(255, 255, 255, 0.06);
  --muted: rgba(255, 255, 255, 0.35);
  --muted-foreground: rgba(255, 255, 255, 0.6);
  --accent: #DA5427;
  --accent-hover: #f26b42;
  --accent-foreground: #ffffff;
  --positive: #4ADE80;
  --negative: #ef4444;
  --border: rgba(255, 255, 255, 0.06);
  --ring: rgba(255, 255, 255, 0.2);
  --input: rgba(255, 255, 255, 0.03);
  --input-border: rgba(255, 255, 255, 0.08);
}

body {
  color: var(--foreground);
  background: var(--background);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/globals.css
git commit -m "feat: replace color system with dark glassmorphism tokens"
```

---

## Task 2: Foundation — Tailwind Config

**Files:**
- Modify: `apps/web/tailwind.config.ts`

- [ ] **Step 1: Replace entire tailwind.config.ts**

```typescript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        accent: {
          DEFAULT: '#DA5427',
          hover: '#f26b42',
        },
        positive: '#4ADE80',
        negative: '#ef4444',
        surface: {
          DEFAULT: 'rgba(255, 255, 255, 0.03)',
          hover: 'rgba(255, 255, 255, 0.06)',
        },
        'glass-border': {
          DEFAULT: 'rgba(255, 255, 255, 0.08)',
          hover: 'rgba(255, 255, 255, 0.14)',
        },
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/tailwind.config.ts
git commit -m "feat: update Tailwind config for dark glassmorphism theme"
```

---

## Task 3: Foundation — Root Layout (Fonts + Remove ThemeProvider)

**Files:**
- Modify: `apps/web/src/app/layout.tsx`

- [ ] **Step 1: Replace root layout with fonts, remove ThemeProvider**

```typescript
import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['300', '400', '500', '600', '700', '800'],
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['300', '400', '500'],
});

export const metadata: Metadata = {
  title: 'FinanceOS — Unified Financial Tracker',
  description: 'Track spending, investments, and insurance in one place',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${mono.variable} font-sans min-h-screen bg-[#0f0f0f] antialiased`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 2: Uninstall next-themes**

```bash
cd apps/web && pnpm remove next-themes
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/layout.tsx apps/web/package.json apps/web/pnpm-lock.yaml
git commit -m "feat: add Plus Jakarta Sans + JetBrains Mono, remove next-themes"
```

---

## Task 4: Dashboard Layout — Grid Overlay + Radial Glow

**Files:**
- Modify: `apps/web/src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: Replace dashboard layout with background overlays**

```typescript
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Nav } from '@/components/shared/Nav';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const currency = profile?.currency ?? 'USD';
  const locale = profile?.locale ?? 'en';

  return (
    <div className="relative min-h-screen bg-[#0f0f0f]">
      {/* Grid overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '4rem 4rem',
        }}
      />
      {/* Radial accent glow */}
      <div
        className="pointer-events-none fixed z-0"
        style={{
          top: -100,
          right: -100,
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(218,84,39,0.15), transparent 70%)',
        }}
      />
      <div className="relative z-10">
        <Nav userEmail={user.email ?? ''} locale={locale} />
        <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 sm:pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/layout.tsx
git commit -m "feat: add grid overlay and radial glow to dashboard layout"
```

---

## Task 5: Nav Component — Dark Top Bar

**Files:**
- Modify: `apps/web/src/components/shared/Nav.tsx`

- [ ] **Step 1: Restyle the entire Nav component**

Replace the full file content. The logic stays the same — only classes change.

Key changes:
- Header: `border-b border-white/[0.06] bg-transparent` (was `border-slate-200 bg-white`)
- Logo: orange square mark instead of text-only
- Nav links: `text-white/[0.4] hover:text-white/[0.7]` for inactive, `text-white/[0.9]` for active (was teal)
- Avatar: `bg-white/[0.08] border-white/[0.1]` (was teal)
- Dropdown: `bg-[#0f0f0f] border-white/[0.08]` with `text-white/[0.5]` items
- Mobile nav: `bg-[#0f0f0f]/80 backdrop-blur-sm border-t border-white/[0.06]`

```typescript
'use client';

import { createClient } from '@/lib/supabase/client';
import { useRouter, usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

const NAV_ITEMS: Record<string, { href: string; label: string; icon: string }[]> = {
  de: [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/transactions', label: 'Transaktionen', icon: '💳' },
    { href: '/investments', label: 'Investments', icon: '📈' },
    { href: '/insurance', label: 'Versicherungen', icon: '🛡️' },
  ],
  en: [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/transactions', label: 'Transactions', icon: '💳' },
    { href: '/investments', label: 'Investments', icon: '📈' },
    { href: '/insurance', label: 'Insurance', icon: '🛡️' },
  ],
};

export function Nav({ userEmail, locale = 'en' }: { userEmail: string; locale?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const initials = userEmail.charAt(0).toUpperCase();
  const items = NAV_ITEMS[locale] ?? NAV_ITEMS.en;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/auth/login');
  }

  return (
    <header className="border-b border-white/[0.06]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DA5427] text-xs font-bold text-white">
              F
            </div>
            <span className="text-[15px] font-bold tracking-tight text-white">FinanceOS</span>
          </div>
          <nav className="hidden gap-1 sm:flex">
            {items.map((item) => {
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              return (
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
              );
            })}
          </nav>
        </div>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.08] text-xs font-bold text-white/[0.6] hover:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-white/[0.2]"
              aria-label={locale === 'de' ? 'Benutzermenü' : 'User menu'}
            >
              {initials}
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 min-w-[180px] rounded-none border border-white/[0.08] bg-[#0f0f0f] p-1 shadow-xl"
            >
              <div className="px-3 py-2 text-[11px] text-white/[0.35]">{userEmail}</div>

              <DropdownMenu.Separator className="my-1 h-px bg-white/[0.06]" />

              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-sm text-white/[0.6] outline-none hover:bg-white/[0.04] hover:text-white/[0.9] focus:bg-white/[0.04]"
                onSelect={() => router.push('/settings')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                {locale === 'de' ? 'Einstellungen' : 'Settings'}
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 h-px bg-white/[0.06]" />

              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-none px-3 py-2 text-sm text-[#ef4444] outline-none hover:bg-white/[0.04] focus:bg-white/[0.04]"
                onSelect={handleLogout}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                {locale === 'de' ? 'Ausloggen' : 'Log out'}
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 flex border-t border-white/[0.06] bg-[#0f0f0f]/80 backdrop-blur-sm sm:hidden">
        {items.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center py-2 text-[10px] font-medium ${
                isActive ? 'text-white/[0.9]' : 'text-white/[0.35]'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/shared/Nav.tsx
git commit -m "feat: restyle Nav to dark glassmorphism top bar"
```

---

## Task 6: Dashboard Components — MetricCard

**Files:**
- Modify: `apps/web/src/components/dashboard/MetricCard.tsx`

- [ ] **Step 1: Replace MetricCard with glassmorphism card**

```typescript
interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
}

export function MetricCard({ title, value, subtitle, trend, trendDirection = 'neutral' }: MetricCardProps) {
  const trendColor = trendDirection === 'up'
    ? 'text-[#4ADE80]'
    : trendDirection === 'down'
      ? 'text-[#ef4444]'
      : 'text-white/[0.35]';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06]">
      <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{title}</p>
      <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-white">{value}</p>
      {trend && (
        <p className={`mt-2 text-[11px] font-medium ${trendColor}`}>{trend}</p>
      )}
      {subtitle && (
        <p className="mt-1 text-[11px] text-white/[0.35]">{subtitle}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/dashboard/MetricCard.tsx
git commit -m "feat: restyle MetricCard as glassmorphism card"
```

---

## Task 7: Dashboard Components — NetWorthChart

**Files:**
- Modify: `apps/web/src/components/dashboard/NetWorthChart.tsx`

- [ ] **Step 1: Restyle chart colors and container**

Replace the component. Chart logic stays the same — colors and container styling change:

- Container: glass card (`rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5`)
- Chart stroke: `#DA5427` (was `#14b8a6`)
- Gradient fill: `#DA5427` with opacity
- Grid lines: `rgba(255,255,255,0.04)` (was `#e2e8f0`)
- Tick text: `rgba(255,255,255,0.35)` (was `#94a3b8`)
- Heading: label style `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`

```typescript
'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency } from '@/lib/format';

interface DataPoint {
  date: string;
  netWorth: number;
}

interface NetWorthChartProps {
  data: DataPoint[];
  currency?: string;
  locale?: string;
}

export function NetWorthChart({ data, currency = 'USD', locale = 'en' }: NetWorthChartProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Noch keine Vermögensdaten. Beginne zu tracken, um deine Entwicklung zu sehen.'
            : 'No net worth data yet. Start tracking to see your progress.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-4 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Vermögensentwicklung' : 'Net Worth Over Time'}
      </p>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#DA5427" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#DA5427" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: string) => {
              const d = new Date(val);
              return d.toLocaleDateString(dateLocale, { month: 'short' });
            }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: number) => formatCurrency(val, currency, locale)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f0f0f',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '0px',
              color: 'white',
              fontSize: 12,
            }}
            formatter={(value: number) => [formatCurrency(value, currency, locale), locale === 'de' ? 'Vermögen' : 'Net Worth']}
            labelFormatter={(label: string) =>
              new Date(label).toLocaleDateString(dateLocale, { month: 'long', day: 'numeric', year: 'numeric' })
            }
          />
          <Area
            type="monotone"
            dataKey="netWorth"
            stroke="#DA5427"
            strokeWidth={2}
            fill="url(#netWorthGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/dashboard/NetWorthChart.tsx
git commit -m "feat: restyle NetWorthChart with orange accent and glass container"
```

---

## Task 8: Dashboard Page — Wire Up New MetricCard Props

**Files:**
- Modify: `apps/web/src/app/(dashboard)/page.tsx`

- [ ] **Step 1: Update MetricCard usage to use new prop names**

The MetricCard now uses `trendDirection` instead of `accentColor`. Update the three MetricCard instances in the dashboard page:

- First card (Net Worth): remove `accentColor="teal"`, add `trendDirection={netWorthChange !== null ? (netWorthChange >= 0 ? 'up' : 'down') : 'neutral'}`
- Second card (Cash Flow): remove `accentColor="amber"`, add `trendDirection={cashFlow >= 0 ? 'up' : 'down'}`
- Third card (Coverage Gap): remove `accentColor={coverageGap > 0 ? 'red' : 'teal'}`, add `trendDirection={coverageGap > 0 ? 'down' : 'neutral'}`

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/page.tsx
git commit -m "feat: update dashboard page to use new MetricCard props"
```

---

## Task 9: Dashboard Components — InsightsPanel

**Files:**
- Modify: `apps/web/src/components/dashboard/InsightsPanel.tsx`

- [ ] **Step 1: Restyle InsightsPanel**

Apply glassmorphism card style. Replace light card classes:
- Container: `rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl`
- Heading: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Items: remove colored backgrounds, use `border-t border-white/[0.04]` dividers
- Severity dots: keep green/amber/red colors but as small circles only
- Text: `text-sm text-white/[0.6]` for body, `text-white/[0.9]` for titles

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/dashboard/InsightsPanel.tsx
git commit -m "feat: restyle InsightsPanel with glassmorphism"
```

---

## Task 10: Transaction Components — SmartInputBar

**Files:**
- Modify: `apps/web/src/components/transactions/SmartInputBar.tsx`

- [ ] **Step 1: Restyle SmartInputBar**

Apply glassmorphism card style:
- Container: `rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl`
- Input: `bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2]`
- Submit button: `bg-white text-black rounded-none font-semibold hover:bg-white/90`
- Label: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/transactions/SmartInputBar.tsx
git commit -m "feat: restyle SmartInputBar with glassmorphism"
```

---

## Task 11: Transaction Components — TransactionList + TransactionForm

**Files:**
- Modify: `apps/web/src/components/transactions/TransactionList.tsx`
- Modify: `apps/web/src/components/transactions/TransactionForm.tsx`

- [ ] **Step 1: Restyle TransactionList**

Apply table styling:
- Container: glass card
- Headers: `text-[10px] uppercase tracking-[0.18em] text-white/[0.35]`
- Row dividers: `border-t border-white/[0.04]`
- Row hover: `hover:bg-white/[0.02]`
- Amounts: `font-mono`, green for positive, red for negative
- Category badges: `rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]`

- [ ] **Step 2: Restyle TransactionForm**

Apply form styling:
- Container: glass card
- Labels: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Inputs: `bg-white/[0.03] border border-white/[0.08] rounded-none text-white`
- Submit button: `bg-white text-black rounded-none font-semibold`

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/transactions/TransactionList.tsx apps/web/src/components/transactions/TransactionForm.tsx
git commit -m "feat: restyle TransactionList and TransactionForm with dark glass"
```

---

## Task 12: Auth Pages — Login + Signup

**Files:**
- Modify: `apps/web/src/app/auth/login/page.tsx`
- Modify: `apps/web/src/app/auth/signup/page.tsx`

- [ ] **Step 1: Restyle LoginPage**

Apply dark glass card centered on dark background:
- Outer: `flex min-h-screen items-center justify-center bg-[#0f0f0f] px-4`
- Card: `w-full max-w-sm`
- Heading: `text-2xl font-bold text-white tracking-tight`
- Subtitle: `text-sm text-white/[0.4]`
- Labels: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Inputs: `bg-white/[0.03] border border-white/[0.08] rounded-none text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2]`
- Submit button: `bg-white text-black rounded-none font-semibold hover:bg-white/90`
- Error: `bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444]`
- Link: `text-[#DA5427] hover:text-[#f26b42]`

- [ ] **Step 2: Restyle SignupPage**

Same pattern as login. Apply the same classes.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/auth/login/page.tsx apps/web/src/app/auth/signup/page.tsx
git commit -m "feat: restyle auth pages with dark glassmorphism"
```

---

## Task 13: Investments Page + Components

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/page.tsx`
- Modify: `apps/web/src/components/investments/PortfolioSummary.tsx`
- Modify: `apps/web/src/components/investments/HoldingsTable.tsx`
- Modify: `apps/web/src/components/investments/AddHoldingForm.tsx`
- Modify: `apps/web/src/components/investments/AllocationChart.tsx`
- Modify: `apps/web/src/components/investments/SentimentCard.tsx`
- Modify: `apps/web/src/components/investments/TickerSearch.tsx`

- [ ] **Step 1: Restyle all investment components**

Apply the standard patterns:
- All cards: `rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl`
- Headings/labels: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Tables: white/[0.04] dividers, white/[0.35] headers, white/[0.6] body text
- Form inputs: `bg-white/[0.03] border border-white/[0.08] rounded-none text-white`
- Accent color for positive gains: `#4ADE80`
- Accent color for negative: `#ef4444`
- Buttons: `bg-white text-black rounded-none` for primary, `border border-white/[0.08]` for secondary
- Chart colors: `#DA5427` primary, use distinct opacity-separated colors for pie chart segments
- Search results: `bg-white/[0.03] border border-white/[0.08] hover:bg-white/[0.06]`

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/ apps/web/src/components/investments/
git commit -m "feat: restyle investments page and components with dark glass"
```

---

## Task 14: Ticker Detail Page + Components

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/[ticker]/page.tsx`
- Modify: `apps/web/src/components/investments/StockPriceChart.tsx`
- Modify: `apps/web/src/components/investments/CompanyOverview.tsx`
- Modify: `apps/web/src/components/investments/DividendInfo.tsx`
- Modify: `apps/web/src/components/investments/KeyStatistics.tsx`
- Modify: `apps/web/src/components/investments/UpcomingEvents.tsx`

- [ ] **Step 1: Restyle ticker detail page and sub-components**

Same patterns as Task 13. Apply to:
- Back link: `text-white/[0.4] hover:text-white/[0.7]`
- Company header: white text, mono font for ticker symbol
- Position card: glass card style
- Price chart: `#DA5427` stroke, dark tooltip, white/[0.04] grid
- Stats grid: glass cards with label-style headers
- All borders, text colors, and backgrounds follow the established dark glass pattern

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/\[ticker\]/ apps/web/src/components/investments/StockPriceChart.tsx apps/web/src/components/investments/CompanyOverview.tsx apps/web/src/components/investments/DividendInfo.tsx apps/web/src/components/investments/KeyStatistics.tsx apps/web/src/components/investments/UpcomingEvents.tsx
git commit -m "feat: restyle ticker detail page with dark glass"
```

---

## Task 15: Insurance Page + Components

**Files:**
- Modify: `apps/web/src/app/(dashboard)/insurance/page.tsx`
- Modify: `apps/web/src/components/insurance/PolicyList.tsx`
- Modify: `apps/web/src/components/insurance/RiskScoreCard.tsx`
- Modify: `apps/web/src/components/insurance/PolicyAnalyzer.tsx`

- [ ] **Step 1: Restyle insurance components**

Apply standard patterns:
- Risk score: glass card, circular progress stays but colors update (orange accent for ring, white/[0.08] for track)
- Policy list: glass cards per policy, insurance type icons stay
- Policy analyzer: glass card, dark input textarea, `bg-[#DA5427]` analyze button
- All text follows the opacity hierarchy (0.9/0.6/0.35)

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/insurance/ apps/web/src/components/insurance/
git commit -m "feat: restyle insurance page and components with dark glass"
```

---

## Task 16: Settings Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/settings/page.tsx`
- Modify: `apps/web/src/components/settings/SettingsForm.tsx`

- [ ] **Step 1: Restyle settings page and form**

Apply standard patterns:
- Page sections: glass cards
- Form labels: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Inputs: `bg-white/[0.03] border border-white/[0.08] rounded-none text-white`
- Select dropdowns: same as inputs
- Save button: `bg-white text-black rounded-none font-semibold`
- Remove the ThemeToggle component reference (no longer needed)

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/settings/ apps/web/src/components/settings/
git commit -m "feat: restyle settings page with dark glass"
```

---

## Task 17: Transactions Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/transactions/page.tsx`

- [ ] **Step 1: Restyle transactions page container**

The page itself mostly composes TransactionList, SmartInputBar, and TransactionForm which are already restyled. Update any remaining page-level styling:
- Remove any `bg-white`, `border-slate-*`, `text-slate-*` classes
- Section headings: `text-[10px] uppercase tracking-[0.2em] text-white/[0.35]`
- Filter tabs/chips: `border border-white/[0.08] bg-white/[0.03] text-white/[0.5] hover:bg-white/[0.06]`, active state with `border-[#DA5427] text-white`

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/transactions/page.tsx
git commit -m "feat: restyle transactions page with dark glass"
```

---

## Task 18: Cleanup

**Files:**
- Delete: `apps/web/src/components/settings/ThemeToggle.tsx` (if it exists)
- Verify: all pages render without errors

- [ ] **Step 1: Remove unused ThemeToggle component**

```bash
rm -f apps/web/src/components/settings/ThemeToggle.tsx
```

- [ ] **Step 2: Run build to verify no errors**

```bash
cd /home/niclas/Schreibtisch/Projects/Financial-tracker && pnpm build
```

Expected: build succeeds with no type errors or missing imports.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: remove ThemeToggle, verify build"
```
