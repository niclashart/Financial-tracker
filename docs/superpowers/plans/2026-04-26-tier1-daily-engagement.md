# Tier 1: Daily Engagement — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add budgets, recurring tracker, notifications, and savings goals to drive daily engagement.

**Architecture:** New Supabase tables with RLS, new API routes following existing pattern (NextRequest + server client), server component pages with client component forms, dashboard widgets integrated into existing `/` page.

**Tech Stack:** Next.js 15 App Router, Supabase, Tailwind, Radix UI, Recharts, Vitest (new)

**Spec:** `docs/superpowers/specs/2026-04-26-roadmap-design.md` — Tier 1 sections 1.1–1.4

---

## File Structure

### New files

```
supabase/migrations/
  00006_tier1_engagement_tables.sql

packages/core/src/
  recurringDetection.ts          # Detection algorithm
  budgetCalculator.ts            # Budget math (progress %, status)
  __tests__/
    recurringDetection.test.ts
    budgetCalculator.test.ts

apps/web/src/app/(dashboard)/
  budgets/page.tsx               # Budget management page
  subscriptions/page.tsx         # Recurring items page
  goals/page.tsx                 # Savings goals page

apps/web/src/app/api/
  budgets/route.ts               # CRUD for budgets
  recurring/route.ts             # CRUD for recurring items
  recurring/detect/route.ts      # Run detection
  notifications/route.ts         # List + mark read
  goals/route.ts                 # CRUD for savings goals

apps/web/src/components/budgets/
  BudgetCard.tsx                 # Single budget progress card
  BudgetForm.tsx                 # Create/edit budget modal
  BudgetOverview.tsx             # Dashboard widget

apps/web/src/components/recurring/
  RecurringCard.tsx              # Single recurring item card
  RecurringSummary.tsx           # Monthly total widget

apps/web/src/components/goals/
  GoalCard.tsx                   # Goal with progress ring
  GoalForm.tsx                   # Create/edit goal modal
  GoalProgress.tsx               # Dashboard widget

apps/web/src/components/notifications/
  NotificationBell.tsx           # Bell icon + dropdown
```

### Modified files

```
packages/core/src/types.ts       # Add new types
packages/core/src/index.ts       # Re-export new modules
apps/web/src/components/shared/Nav.tsx  # Add nav items
apps/web/src/app/(dashboard)/page.tsx   # Add dashboard widgets
```

---

## Task 1: Vitest Setup

**Files:**
- Create: `vitest.config.ts` (root)
- Create: `packages/core/vitest.config.ts`
- Create: `packages/core/src/__tests__/setup.ts`

- [ ] **Step 1: Install vitest**

```bash
pnpm add -Dw vitest @vitest/coverage-v8
pnpm --filter @financeos/core add -D vitest
```

- [ ] **Step 2: Create root vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
  },
});
```

- [ ] **Step 3: Create packages/core/vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 4: Add test script to packages/core/package.json**

Add to `scripts`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Verify setup**

```bash
pnpm --filter @financeos/core test
```

Expected: passes (no tests yet, exits 0)

- [ ] **Step 6: Commit**

```bash
git add vitest.config.ts packages/core/vitest.config.ts packages/core/package.json
git commit -m "chore: add vitest setup for core package"
```

---

## Task 2: Database Migration

**Files:**
- Create: `supabase/migrations/00006_tier1_engagement_tables.sql`

- [ ] **Step 1: Write migration**

```sql
-- Budgets: monthly category envelopes
CREATE TABLE budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  monthly_limit NUMERIC(12,2) NOT NULL,
  month DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX budgets_user_category_month ON budgets(user_id, category, month);
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own budgets" ON budgets FOR ALL USING (auth.uid() = user_id);

-- Recurring items: detected subscriptions/bills
CREATE TABLE recurring_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  vendor_name TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  category TEXT,
  period TEXT NOT NULL CHECK (period IN ('weekly', 'monthly', 'yearly')),
  next_due_date DATE,
  last_seen_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE recurring_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own recurring items" ON recurring_items FOR ALL USING (auth.uid() = user_id);

-- Notifications: in-app alerts
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX notifications_user_unread ON notifications(user_id, read) WHERE read = false;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notifications" ON notifications FOR ALL USING (auth.uid() = user_id);

-- Savings goals: user targets
CREATE TABLE savings_goals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  target_amount NUMERIC(12,2) NOT NULL,
  current_amount NUMERIC(12,2) DEFAULT 0,
  deadline DATE,
  emoji TEXT DEFAULT '🎯',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE savings_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own goals" ON savings_goals FOR ALL USING (auth.uid() = user_id);
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/00006_tier1_engagement_tables.sql
git commit -m "feat(db): add budgets, recurring_items, notifications, savings_goals tables"
```

---

## Task 3: Core Types

**Files:**
- Modify: `packages/core/src/types.ts`

- [ ] **Step 1: Add new types to end of types.ts**

```typescript
// --- Tier 1: Daily Engagement ---

export type RecurringPeriod = 'weekly' | 'monthly' | 'yearly';
export type NotificationType = 'budget_threshold' | 'bill_reminder' | 'unusual_spending' | 'goal_milestone';

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  month: string;
  created_at: string;
}

export interface BudgetWithSpend extends Budget {
  current_spend: number;
}

export interface RecurringItem {
  id: string;
  user_id: string;
  vendor_name: string;
  amount: number;
  category: string | null;
  period: RecurringPeriod;
  next_due_date: string | null;
  last_seen_date: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  emoji: string;
  created_at: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add packages/core/src/types.ts
git commit -m "feat(core): add types for budgets, recurring, notifications, goals"
```

---

## Task 4: Budget Calculator (core logic + tests)

**Files:**
- Create: `packages/core/src/budgetCalculator.ts`
- Create: `packages/core/src/__tests__/budgetCalculator.test.ts`
- Modify: `packages/core/src/index.ts`

- [ ] **Step 1: Write failing test**

```typescript
// packages/core/src/__tests__/budgetCalculator.test.ts
import { describe, it, expect } from 'vitest';
import { getBudgetProgress, getBudgetStatus, getBudgetColor } from '../budgetCalculator';

describe('getBudgetProgress', () => {
  it('returns 0 when no spending', () => {
    expect(getBudgetProgress(1000, 0)).toBe(0);
  });

  it('returns correct percentage', () => {
    expect(getBudgetProgress(1000, 750)).toBe(75);
  });

  it('caps at 100+ for over-budget', () => {
    expect(getBudgetProgress(1000, 1200)).toBe(120);
  });
});

describe('getBudgetStatus', () => {
  it('returns "healthy" under 75%', () => {
    expect(getBudgetStatus(74)).toBe('healthy');
  });

  it('returns "warning" at 75-99%', () => {
    expect(getBudgetStatus(75)).toBe('warning');
    expect(getBudgetStatus(99)).toBe('warning');
  });

  it('returns "over" at 100%+', () => {
    expect(getBudgetStatus(100)).toBe('over');
  });
});

describe('getBudgetColor', () => {
  it('returns green for healthy', () => {
    expect(getBudgetColor('healthy')).toBe('#22c55e');
  });

  it('returns yellow for warning', () => {
    expect(getBudgetColor('warning')).toBe('#eab308');
  });

  it('returns red for over', () => {
    expect(getBudgetColor('over')).toBe('#ef4444');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @financeos/core test
```

Expected: FAIL — module not found

- [ ] **Step 3: Implement budgetCalculator.ts**

```typescript
// packages/core/src/budgetCalculator.ts
export type BudgetStatus = 'healthy' | 'warning' | 'over';

export function getBudgetProgress(limit: number, spent: number): number {
  if (limit === 0) return spent > 0 ? Infinity : 0;
  return Math.round((spent / limit) * 100);
}

export function getBudgetStatus(progressPercent: number): BudgetStatus {
  if (progressPercent >= 100) return 'over';
  if (progressPercent >= 75) return 'warning';
  return 'healthy';
}

export function getBudgetColor(status: BudgetStatus): string {
  switch (status) {
    case 'healthy': return '#22c55e';
    case 'warning': return '#eab308';
    case 'over': return '#ef4444';
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm --filter @financeos/core test
```

Expected: PASS

- [ ] **Step 5: Export from index.ts**

Add to `packages/core/src/index.ts`:

```typescript
export * from './budgetCalculator';
```

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/budgetCalculator.ts packages/core/src/__tests__/budgetCalculator.test.ts packages/core/src/index.ts
git commit -m "feat(core): add budget calculator with tests"
```

---

## Task 5: Recurring Detection Algorithm (core logic + tests)

**Files:**
- Create: `packages/core/src/recurringDetection.ts`
- Create: `packages/core/src/__tests__/recurringDetection.test.ts`
- Modify: `packages/core/src/index.ts`

- [ ] **Step 1: Write failing test**

```typescript
// packages/core/src/__tests__/recurringDetection.test.ts
import { describe, it, expect } from 'vitest';
import { detectRecurring, groupByVendor } from '../recurringDetection';
import type { Transaction } from '../types';

const makeTx = (overrides: Partial<Transaction> & { vendor: string; amount: number; date: string }): Transaction => ({
  id: Math.random().toString(36),
  account_id: 'acc-1',
  amount: overrides.amount,
  category: overrides.category ?? null,
  vendor: overrides.vendor,
  description: null,
  date: overrides.date,
  is_recurring: false,
  source: 'manual',
  created_at: overrides.date,
});

describe('groupByVendor', () => {
  it('groups transactions by normalized vendor name', () => {
    const txs = [
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-01-15' }),
      makeTx({ vendor: 'NETFLIX.COM', amount: -15.99, date: '2026-02-15' }),
      makeTx({ vendor: 'Spotify', amount: -9.99, date: '2026-01-10' }),
    ];
    const groups = groupByVendor(txs);
    expect(groups.size).toBe(2);
  });
});

describe('detectRecurring', () => {
  it('detects monthly subscription', () => {
    const txs = [
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-01-15' }),
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-02-15' }),
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-03-15' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(1);
    expect(results[0].vendor_name).toBe('Netflix');
    expect(results[0].period).toBe('monthly');
    expect(results[0].amount).toBe(15.99);
  });

  it('ignores single transactions', () => {
    const txs = [
      makeTx({ vendor: 'OneOff Store', amount: -45.00, date: '2026-01-15' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(0);
  });

  it('detects yearly payment', () => {
    const txs = [
      makeTx({ vendor: 'Amazon Prime', amount: -119.00, date: '2025-04-01' }),
      makeTx({ vendor: 'Amazon Prime', amount: -119.00, date: '2026-04-01' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(1);
    expect(results[0].period).toBe('yearly');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm --filter @financeos/core test
```

Expected: FAIL — module not found

- [ ] **Step 3: Implement recurringDetection.ts**

```typescript
// packages/core/src/recurringDetection.ts
import type { Transaction, RecurringPeriod } from './types';

interface DetectedRecurring {
  vendor_name: string;
  amount: number;
  category: string | null;
  period: RecurringPeriod;
  next_due_date: string;
  last_seen_date: string;
  transaction_count: number;
}

function normalizeVendor(vendor: string): string {
  return vendor.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function groupByVendor(transactions: Transaction[]): Map<string, Transaction[]> {
  const groups = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    if (!tx.vendor) continue;
    const key = normalizeVendor(tx.vendor);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(tx);
  }
  return groups;
}

function roundAmount(amount: number): number {
  return Math.round(Math.abs(amount) * 100) / 100;
}

function estimatePeriod(dates: string[]): RecurringPeriod | null {
  if (dates.length < 2) return null;
  const sorted = dates.map(d => new Date(d).getTime()).sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push(sorted[i] - sorted[i - 1]);
  }
  const avgGapDays = (gaps.reduce((a, b) => a + b, 0) / gaps.length) / (1000 * 60 * 60 * 24);

  if (avgGapDays >= 300) return 'yearly';
  if (avgGapDays >= 25 && avgGapDays <= 35) return 'monthly';
  if (avgGapDays >= 5 && avgGapDays <= 9) return 'weekly';
  return null;
}

function estimateNextDue(lastDate: string, period: RecurringPeriod): string {
  const d = new Date(lastDate);
  switch (period) {
    case 'weekly': d.setDate(d.getDate() + 7); break;
    case 'monthly': d.setMonth(d.getMonth() + 1); break;
    case 'yearly': d.setFullYear(d.getFullYear() + 1); break;
  }
  return d.toISOString().split('T')[0];
}

export function detectRecurring(transactions: Transaction[]): DetectedRecurring[] {
  const groups = groupByVendor(transactions);
  const results: DetectedRecurring[] = [];

  for (const [, txs] of groups) {
    if (txs.length < 2) continue;

    const amounts = txs.map(tx => roundAmount(tx.amount));
    const amountsMatch = new Set(amounts).size <= 2;
    if (!amountsMatch) continue;

    const period = estimatePeriod(txs.map(tx => tx.date));
    if (!period) continue;

    const sorted = [...txs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastTx = sorted[0];

    results.push({
      vendor_name: lastTx.vendor!,
      amount: roundAmount(lastTx.amount),
      category: lastTx.category,
      period,
      next_due_date: estimateNextDue(lastTx.date, period),
      last_seen_date: lastTx.date,
      transaction_count: txs.length,
    });
  }

  return results.sort((a, b) => b.transaction_count - a.transaction_count);
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm --filter @financeos/core test
```

Expected: PASS

- [ ] **Step 5: Export from index.ts**

Add to `packages/core/src/index.ts`:

```typescript
export * from './recurringDetection';
```

- [ ] **Step 6: Commit**

```bash
git add packages/core/src/recurringDetection.ts packages/core/src/__tests__/recurringDetection.test.ts packages/core/src/index.ts
git commit -m "feat(core): add recurring detection algorithm with tests"
```

---

## Task 6: Budget API Route

**Files:**
- Create: `apps/web/src/app/api/budgets/route.ts`

- [ ] **Step 1: Implement CRUD route**

Follow exact pattern from `apps/web/src/app/api/holdings/route.ts`.

```typescript
// apps/web/src/app/api/budgets/route.ts
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');

  let query = supabase
    .from('budgets')
    .select(`*, transactions:transactions!transactions_category_fkey(amount)`)
    .eq('user_id', user.id)
    .order('category');

  if (month) query = query.eq('month', month);

  const { data: budgets, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const budgetsWithSpend = await Promise.all((budgets ?? []).map(async (budget) => {
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount')
      .eq('user_id', user.id)
      .eq('category', budget.category)
      .gte('date', `${budget.month}-01`)
      .lt('date', `${budget.month}-32`);
    const spent = (txs ?? []).reduce((sum, t) => sum + Math.abs(t.amount), 0);
    return { ...budget, current_spend: spent };
  }));

  return NextResponse.json(budgetsWithSpend);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { category, monthly_limit, month } = body;
  if (!category || !monthly_limit || !month) {
    return NextResponse.json({ error: 'category, monthly_limit, month required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('budgets')
    .insert({ user_id: user.id, category, monthly_limit, month })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Budget already exists for this category and month' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, monthly_limit } = body;
  if (!id || !monthly_limit) {
    return NextResponse.json({ error: 'id and monthly_limit required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('budgets')
    .update({ monthly_limit })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/budgets/route.ts
git commit -m "feat(api): add budgets CRUD endpoint"
```

---

## Task 7: Budget Components

**Files:**
- Create: `apps/web/src/components/budgets/BudgetCard.tsx`
- Create: `apps/web/src/components/budgets/BudgetForm.tsx`

- [ ] **Step 1: Create BudgetCard**

```tsx
// apps/web/src/components/budgets/BudgetCard.tsx
'use client';

import { useRouter } from 'next/navigation';
import { getBudgetProgress, getBudgetStatus, getBudgetColor } from '@financeos/core';

interface BudgetCardProps {
  category: string;
  monthlyLimit: number;
  currentSpend: number;
  month: string;
  locale?: string;
}

export function BudgetCard({ category, monthlyLimit, currentSpend, month, locale = 'en' }: BudgetCardProps) {
  const router = useRouter();
  const progress = getBudgetProgress(monthlyLimit, currentSpend);
  const status = getBudgetStatus(progress);
  const color = getBudgetColor(status);
  const clampedProgress = Math.min(progress, 100);

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR', // TODO: use user currency
  });

  return (
    <button
      onClick={() => router.push(`/transactions?category=${encodeURIComponent(category)}&month=${month}`)}
      className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 text-left hover:bg-white/[0.06] transition-colors w-full"
    >
      <div className="flex justify-between items-start mb-3">
        <span className="text-sm font-medium text-white/70">{category}</span>
        <span className="text-xs text-white/40">{progress}%</span>
      </div>

      <div className="w-full h-2 rounded-full bg-white/10 mb-3">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${clampedProgress}%`, backgroundColor: color }}
        />
      </div>

      <div className="flex justify-between text-xs text-white/50">
        <span>{fmt(currentSpend)}</span>
        <span>{fmt(monthlyLimit)}</span>
      </div>
    </button>
  );
}
```

- [ ] **Step 2: Create BudgetForm**

```tsx
// apps/web/src/components/budgets/BudgetForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const CATEGORIES = [
  'Groceries', 'Dining', 'Transport', 'Utilities', 'Entertainment',
  'Shopping', 'Healthcare', 'Education', 'Housing', 'Insurance',
  'Subscriptions', 'Travel', 'Income', 'Other',
];

interface BudgetFormProps {
  locale?: string;
  currency?: string;
}

export function BudgetForm({ locale = 'en' }: BudgetFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [limit, setLimit] = useState('');
  const [loading, setLoading] = useState(false);

  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, monthly_limit: parseFloat(limit), month }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }
      setOpen(false);
      setLimit('');
      router.refresh();
    } catch {
      alert('Failed to create budget');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-[16px] border border-dashed border-white/20 bg-white/[0.02] p-5 text-white/40 hover:text-white/60 hover:border-white/30 transition-colors w-full"
      >
        + {locale === 'de' ? 'Budget hinzufügen' : 'Add Budget'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
      >
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input
        type="number"
        step="0.01"
        min="0"
        value={limit}
        onChange={(e) => setLimit(e.target.value)}
        placeholder={locale === 'de' ? 'Monatslimit' : 'Monthly limit'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {locale === 'de' ? 'Erstellen' : 'Create'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/budgets/BudgetCard.tsx apps/web/src/components/budgets/BudgetForm.tsx
git commit -m "feat(ui): add BudgetCard and BudgetForm components"
```

---

## Task 8: Budget Page

**Files:**
- Create: `apps/web/src/app/(dashboard)/budgets/page.tsx`

- [ ] **Step 1: Create budgets page**

Follow page pattern from `apps/web/src/app/(dashboard)/investments/page.tsx`.

```tsx
// apps/web/src/app/(dashboard)/budgets/page.tsx
import { createClient } from '@/lib/supabase/server';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { BudgetForm } from '@/components/budgets/BudgetForm';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';
  const currency = profile?.currency ?? 'EUR';

  const { data: budgets } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .eq('month', month)
    .order('category');

  const budgetsWithSpend = await Promise.all((budgets ?? []).map(async (b) => {
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount')
      .eq('user_id', user.id)
      .eq('category', b.category)
      .gte('date', `${month}-01`)
      .lt('date', `${month}-32`);
    const spent = (txs ?? []).reduce((sum: number, t: { amount: number }) => sum + Math.abs(t.amount), 0);
    return { ...b, current_spend: spent };
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h1>
      <p className="text-sm text-white/50">
        {locale === 'de' ? `Monat: ${month}` : `Month: ${month}`}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgetsWithSpend.map((b) => (
          <BudgetCard
            key={b.id}
            category={b.category}
            monthlyLimit={b.monthly_limit}
            currentSpend={b.current_spend}
            month={b.month}
            locale={locale}
          />
        ))}
        <BudgetForm locale={locale} currency={currency} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/budgets/page.tsx
git commit -m "feat: add budgets page"
```

---

## Task 9: Recurring Items API Routes

**Files:**
- Create: `apps/web/src/app/api/recurring/route.ts`
- Create: `apps/web/src/app/api/recurring/detect/route.ts`

- [ ] **Step 1: Create CRUD route**

```typescript
// apps/web/src/app/api/recurring/route.ts
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('recurring_items')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('next_due_date');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { vendor_name, amount, category, period, next_due_date } = body;
  if (!vendor_name || !amount || !period) {
    return NextResponse.json({ error: 'vendor_name, amount, period required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('recurring_items')
    .insert({ user_id: user.id, vendor_name, amount, category, period, next_due_date })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, ...updates } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { data, error } = await supabase
    .from('recurring_items')
    .update(updates)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('recurring_items')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create detection endpoint**

```typescript
// apps/web/src/app/api/recurring/detect/route.ts
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { detectRecurring } from '@financeos/core';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', user.id)
    .gte('date', ninetyDaysAgo.toISOString().split('T')[0])
    .order('date', { ascending: false });

  const detected = detectRecurring(transactions ?? []);

  const { data: existing } = await supabase
    .from('recurring_items')
    .select('vendor_name')
    .eq('user_id', user.id);

  const existingNames = new Set((existing ?? []).map(e => e.vendor_name.toLowerCase()));
  const newItems = detected.filter(d => !existingNames.has(d.vendor_name.toLowerCase()));

  return NextResponse.json(newItems);
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/api/recurring/route.ts apps/web/src/app/api/recurring/detect/route.ts
git commit -m "feat(api): add recurring items CRUD and detection endpoints"
```

---

## Task 10: Recurring Components + Page

**Files:**
- Create: `apps/web/src/components/recurring/RecurringCard.tsx`
- Create: `apps/web/src/components/recurring/RecurringSummary.tsx`
- Create: `apps/web/src/app/(dashboard)/subscriptions/page.tsx`

- [ ] **Step 1: Create RecurringCard**

```tsx
// apps/web/src/components/recurring/RecurringCard.tsx
'use client';

import { useRouter } from 'next/navigation';
import type { RecurringItem } from '@financeos/core';

interface RecurringCardProps {
  item: RecurringItem;
  locale?: string;
}

export function RecurringCard({ item, locale = 'en' }: RecurringCardProps) {
  const router = useRouter();

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  const yearlyTotal = item.period === 'weekly' ? item.amount * 52
    : item.period === 'monthly' ? item.amount * 12
    : item.amount;

  const handleDismiss = async () => {
    await fetch(`/api/recurring?id=${item.id}`, { method: 'DELETE' });
    router.refresh();
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-sm font-medium text-white">{item.vendor_name}</h3>
          <p className="text-xs text-white/40 mt-0.5">
            {item.period} · {fmt(item.amount)}
          </p>
        </div>
        <button onClick={handleDismiss} className="text-white/30 hover:text-white/60 text-xs">
          ✕
        </button>
      </div>
      <div className="mt-3 flex justify-between text-xs text-white/50">
        <span>{locale === 'de' ? 'Jährlich' : 'Yearly'}: {fmt(yearlyTotal)}</span>
        {item.next_due_date && (
          <span>{locale === 'de' ? 'Nächste' : 'Next'}: {item.next_due_date}</span>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create RecurringSummary**

```tsx
// apps/web/src/components/recurring/RecurringSummary.tsx
import type { RecurringItem } from '@financeos/core';

interface RecurringSummaryProps {
  items: RecurringItem[];
  locale?: string;
}

export function RecurringSummary({ items, locale = 'en' }: RecurringSummaryProps) {
  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  const monthlyTotal = items.reduce((sum, item) => {
    if (item.period === 'weekly') return sum + item.amount * 4.33;
    if (item.period === 'monthly') return sum + item.amount;
    return sum + item.amount / 12;
  }, 0);

  return (
    <div className="rounded-[20px] border border-[#DA5427]/20 bg-[#DA5427]/5 p-5">
      <p className="text-xs text-[#DA5427] mb-1">
        {locale === 'de' ? 'Monatliche Abonnements' : 'Monthly Subscriptions'}
      </p>
      <p className="text-2xl font-semibold text-white">{fmt(monthlyTotal)}</p>
      <p className="text-xs text-white/40 mt-1">
        {items.length} {locale === 'de' ? 'Aktive' : 'active'}
      </p>
    </div>
  );
}
```

- [ ] **Step 3: Create subscriptions page**

```tsx
// apps/web/src/app/(dashboard)/subscriptions/page.tsx
import { createClient } from '@/lib/supabase/server';
import { RecurringCard } from '@/components/recurring/RecurringCard';
import { RecurringSummary } from '@/components/recurring/RecurringSummary';
import { DetectButton } from '@/components/recurring/DetectButton';

export const dynamic = 'force-dynamic';

export default async function SubscriptionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';

  const { data: items } = await supabase
    .from('recurring_items')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('next_due_date');

  const recurringItems = (items ?? []) as import('@financeos/core').RecurringItem[];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-white">
          {locale === 'de' ? 'Abonnements' : 'Subscriptions'}
        </h1>
        <DetectButton locale={locale} />
      </div>

      <RecurringSummary items={recurringItems} locale={locale} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {recurringItems.map((item) => (
          <RecurringCard key={item.id} item={item} locale={locale} />
        ))}
      </div>

      {recurringItems.length === 0 && (
        <div className="text-center py-12 text-white/40">
          <p>{locale === 'de' ? 'Keine Abonnements gefunden' : 'No subscriptions detected yet'}</p>
          <p className="text-sm mt-1">{locale === 'de' ? 'Klicke auf "Erkennen" um zu starten' : 'Click "Detect" to scan your transactions'}</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Create DetectButton (client component)**

```tsx
// apps/web/src/components/recurring/DetectButton.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface DetectButtonProps {
  locale?: string;
}

export function DetectButton({ locale = 'en' }: DetectButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const handleDetect = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/recurring/detect', { method: 'POST' });
      const detected = await res.json();

      if (detected.length === 0) {
        alert(locale === 'de' ? 'Keine neuen Abonnements gefunden' : 'No new subscriptions detected');
        return;
      }

      for (const item of detected) {
        await fetch('/api/recurring', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
      }
      router.refresh();
    } catch {
      alert('Detection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDetect}
      disabled={loading}
      className="rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
    >
      {loading
        ? (locale === 'de' ? 'Scanne...' : 'Scanning...')
        : (locale === 'de' ? 'Erkennen' : 'Detect')}
    </button>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/recurring/ apps/web/src/app/\(dashboard\)/subscriptions/page.tsx
git commit -m "feat: add subscriptions page with detection and display"
```

---

## Task 11: Notifications API + Components

**Files:**
- Create: `apps/web/src/app/api/notifications/route.ts`
- Create: `apps/web/src/components/notifications/NotificationBell.tsx`

- [ ] **Step 1: Create notifications API**

```typescript
// apps/web/src/app/api/notifications/route.ts
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, mark_all } = body;

  if (mark_all) {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create NotificationBell component**

```tsx
// apps/web/src/components/notifications/NotificationBell.tsx
'use client';

import { useState, useEffect, useRef } from 'react';
import type { Notification } from '@financeos/core';

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/notifications')
      .then(res => res.json())
      .then(setNotifications);
  }, [open]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = notifications.filter(n => !n.read).length;

  const markRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mark_all: true }),
    });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 text-white/60 hover:text-white/80 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 text-[10px] font-bold text-white bg-[#DA5427] rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto rounded-[16px] border border-white/[0.08] bg-[#0f0f0f] backdrop-blur-xl shadow-xl z-50">
          <div className="flex justify-between items-center p-3 border-b border-white/[0.08]">
            <span className="text-sm font-medium text-white">Notifications</span>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs text-[#DA5427] hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="p-4 text-sm text-white/40 text-center">No notifications</p>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {notifications.map(n => (
                <button
                  key={n.id}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`w-full text-left p-3 hover:bg-white/[0.03] transition-colors ${!n.read ? 'bg-white/[0.02]' : ''}`}
                >
                  <p className={`text-sm ${!n.read ? 'text-white font-medium' : 'text-white/60'}`}>
                    {n.title}
                  </p>
                  <p className="text-xs text-white/40 mt-0.5">{n.message}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/api/notifications/route.ts apps/web/src/components/notifications/NotificationBell.tsx
git commit -m "feat: add notifications API and bell dropdown component"
```

---

## Task 12: Savings Goals API + Components + Page

**Files:**
- Create: `apps/web/src/app/api/goals/route.ts`
- Create: `apps/web/src/components/goals/GoalCard.tsx`
- Create: `apps/web/src/components/goals/GoalForm.tsx`
- Create: `apps/web/src/app/(dashboard)/goals/page.tsx`

- [ ] **Step 1: Create goals API route**

```typescript
// apps/web/src/app/api/goals/route.ts
import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { name, target_amount, deadline, emoji } = body;
  if (!name || !target_amount) {
    return NextResponse.json({ error: 'name and target_amount required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('savings_goals')
    .insert({ user_id: user.id, name, target_amount, deadline, emoji })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, current_amount, ...updates } = body;
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { data, error } = await supabase
    .from('savings_goals')
    .update({ ...updates, ...(current_amount !== undefined && { current_amount }) })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create GoalCard**

```tsx
// apps/web/src/components/goals/GoalCard.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SavingsGoal } from '@financeos/core';

interface GoalCardProps {
  goal: SavingsGoal;
  locale?: string;
}

export function GoalCard({ goal, locale = 'en' }: GoalCardProps) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [addAmount, setAddAmount] = useState('');

  const progress = goal.target_amount > 0
    ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100)
    : 0;

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  const daysLeft = goal.deadline
    ? Math.max(0, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addAmount) return;
    await fetch('/api/goals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: goal.id, current_amount: goal.current_amount + parseFloat(addAmount) }),
    });
    setAdding(false);
    setAddAmount('');
    router.refresh();
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{goal.emoji}</span>
          <h3 className="text-sm font-medium text-white">{goal.name}</h3>
        </div>
        <span className="text-xs text-white/40">{progress}%</span>
      </div>

      <div className="w-full h-2 rounded-full bg-white/10 mb-3">
        <div
          className="h-full rounded-full bg-[#DA5427] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-white/50">
        <span>{fmt(goal.current_amount)}</span>
        <span>{fmt(goal.target_amount)}</span>
      </div>

      {daysLeft !== null && (
        <p className="text-xs text-white/30 mt-2">
          {daysLeft} {locale === 'de' ? 'Tage remaining' : 'days remaining'}
        </p>
      )}

      {progress < 100 && (
        adding ? (
          <form onSubmit={handleAdd} className="mt-3 flex gap-2">
            <input
              type="number"
              step="0.01"
              min="0"
              value={addAmount}
              onChange={(e) => setAddAmount(e.target.value)}
              placeholder="0.00"
              className="flex-1 rounded-[8px] border border-white/[0.08] bg-white/[0.05] px-3 py-1.5 text-xs text-white"
              autoFocus
            />
            <button type="submit" className="rounded-[8px] bg-[#DA5427] px-3 py-1.5 text-xs text-white">
              +
            </button>
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-3 text-xs text-[#DA5427] hover:underline"
          >
            {locale === 'de' ? 'Hinzufügen' : 'Add funds'}
          </button>
        )
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create GoalForm**

```tsx
// apps/web/src/components/goals/GoalForm.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const EMOJIS = ['🎯', '🏠', '🚗', '✈️', '💍', '🎓', '💰', '🏖️', '📱', '💻'];

interface GoalFormProps {
  locale?: string;
}

export function GoalForm({ locale = 'en' }: GoalFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          target_amount: parseFloat(target),
          deadline: deadline || null,
          emoji,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }
      setOpen(false);
      setName('');
      setTarget('');
      setDeadline('');
      router.refresh();
    } catch {
      alert('Failed to create goal');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-[16px] border border-dashed border-white/20 bg-white/[0.02] p-5 text-white/40 hover:text-white/60 hover:border-white/30 transition-colors w-full"
      >
        + {locale === 'de' ? 'Ziel hinzufügen' : 'Add Goal'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <div className="flex gap-2 flex-wrap">
        {EMOJIS.map(e => (
          <button
            key={e}
            type="button"
            onClick={() => setEmoji(e)}
            className={`text-xl p-1 rounded-lg ${emoji === e ? 'bg-white/10' : ''}`}
          >
            {e}
          </button>
        ))}
      </div>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={locale === 'de' ? 'Zielname' : 'Goal name'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <input
        type="number"
        step="0.01"
        min="0"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
        placeholder={locale === 'de' ? 'Zielbetrag' : 'Target amount'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <input
        type="date"
        value={deadline}
        onChange={(e) => setDeadline(e.target.value)}
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {locale === 'de' ? 'Erstellen' : 'Create'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
```

- [ ] **Step 4: Create goals page**

```tsx
// apps/web/src/app/(dashboard)/goals/page.tsx
import { createClient } from '@/lib/supabase/server';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalForm } from '@/components/goals/GoalForm';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';

  const { data: goals } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const savingsGoals = (goals ?? []) as import('@financeos/core').SavingsGoal[];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Sparziele' : 'Savings Goals'}
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {savingsGoals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} locale={locale} />
        ))}
        <GoalForm locale={locale} />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/api/goals/route.ts apps/web/src/components/goals/ apps/web/src/app/\(dashboard\)/goals/page.tsx
git commit -m "feat: add savings goals with API, components, and page"
```

---

## Task 13: Navigation Updates

**Files:**
- Modify: `apps/web/src/components/shared/Nav.tsx`

- [ ] **Step 1: Add nav items for new pages**

Find the `NAV_ITEMS` constant in `Nav.tsx`. Add three new items after existing entries:

```typescript
{ label: { en: 'Budgets', de: 'Budgets' }, path: '/budgets', icon: 'pie' },
{ label: { en: 'Goals', de: 'Ziele' }, path: '/goals', icon: 'target' },
{ label: { en: 'Subs', de: 'Abos' }, path: '/subscriptions', icon: 'repeat' },
```

If `Nav.tsx` uses icon components rather than strings, add appropriate Lucide or SVG icons matching the existing pattern.

- [ ] **Step 2: Add NotificationBell to nav**

Find the user menu section (likely contains Settings/Logout dropdown). Add `<NotificationBell />` before the user dropdown:

```tsx
import { NotificationBell } from '@/components/notifications/NotificationBell';

// In the nav JSX, before the user dropdown:
<NotificationBell />
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/shared/Nav.tsx
git commit -m "feat(nav): add budgets, goals, subs nav items + notification bell"
```

---

## Task 14: Dashboard Widgets

**Files:**
- Create: `apps/web/src/components/budgets/BudgetOverview.tsx`
- Create: `apps/web/src/components/goals/GoalProgress.tsx`
- Create: `apps/web/src/components/recurring/UpcomingBills.tsx`
- Modify: `apps/web/src/app/(dashboard)/page.tsx`

- [ ] **Step 1: Create BudgetOverview widget**

```tsx
// apps/web/src/components/budgets/BudgetOverview.tsx
import { BudgetCard } from './BudgetCard';

interface BudgetOverviewProps {
  budgets: Array<{
    id: string;
    category: string;
    monthly_limit: number;
    current_spend: number;
    month: string;
  }>;
  locale?: string;
}

export function BudgetOverview({ budgets, locale = 'en' }: BudgetOverviewProps) {
  if (budgets.length === 0) return null;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h3>
      <div className="space-y-3">
        {budgets.slice(0, 5).map((b) => (
          <BudgetCard
            key={b.id}
            category={b.category}
            monthlyLimit={b.monthly_limit}
            currentSpend={b.current_spend}
            month={b.month}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create GoalProgress widget**

```tsx
// apps/web/src/components/goals/GoalProgress.tsx
import type { SavingsGoal } from '@financeos/core';

interface GoalProgressProps {
  goals: SavingsGoal[];
  locale?: string;
}

export function GoalProgress({ goals, locale = 'en' }: GoalProgressProps) {
  if (goals.length === 0) return null;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Sparziele' : 'Savings Goals'}
      </h3>
      <div className="space-y-3">
        {goals.slice(0, 3).map((g) => {
          const progress = g.target_amount > 0
            ? Math.min(Math.round((g.current_amount / g.target_amount) * 100), 100)
            : 0;
          return (
            <div key={g.id} className="flex items-center gap-3">
              <span className="text-lg">{g.emoji}</span>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-white/70">{g.name}</span>
                  <span className="text-white/40">{progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#DA5427]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create UpcomingBills widget**

```tsx
// apps/web/src/components/recurring/UpcomingBills.tsx
import type { RecurringItem } from '@financeos/core';

interface UpcomingBillsProps {
  items: RecurringItem[];
  locale?: string;
}

export function UpcomingBills({ items, locale = 'en' }: UpcomingBillsProps) {
  const upcoming = items
    .filter(i => i.next_due_date)
    .sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime())
    .slice(0, 5);

  if (upcoming.length === 0) return null;

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Kommende Rechnungen' : 'Upcoming Bills'}
      </h3>
      <div className="space-y-2">
        {upcoming.map((item) => {
          const daysUntil = Math.ceil((new Date(item.next_due_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          return (
            <div key={item.id} className="flex justify-between items-center text-xs">
              <span className="text-white/60">{item.vendor_name}</span>
              <div className="flex items-center gap-2">
                <span className="text-white/40">{fmt(item.amount)}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                  daysUntil <= 3 ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-white/40'
                }`}>
                  {daysUntil}d
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Integrate widgets into dashboard page**

Add to `apps/web/src/app/(dashboard)/page.tsx`. After existing data fetches, add:

```typescript
// Fetch Tier 1 data
const now = new Date();
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const [{ data: rawBudgets }, { data: rawGoals }, { data: rawRecurring }] = await Promise.all([
  supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', month).order('category'),
  supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
  supabase.from('recurring_items').select('*').eq('user_id', user.id).eq('is_active', true).order('next_due_date'),
]);

const budgets = rawBudgets ?? [];
const goals = (rawGoals ?? []) as import('@financeos/core').SavingsGoal[];
const recurring = (rawRecurring ?? []) as import('@financeos/core').RecurringItem[];

// Compute budget spend
const budgetsWithSpend = await Promise.all(budgets.map(async (b: any) => {
  const { data: txs } = await supabase
    .from('transactions')
    .select('amount')
    .eq('user_id', user.id)
    .eq('category', b.category)
    .gte('date', `${month}-01`)
    .lt('date', `${month}-32`);
  const spent = (txs ?? []).reduce((sum: number, t: any) => sum + Math.abs(t.amount), 0);
  return { ...b, current_spend: spent };
}));
```

Add imports at top of file:

```typescript
import { BudgetOverview } from '@/components/budgets/BudgetOverview';
import { GoalProgress } from '@/components/goals/GoalProgress';
import { UpcomingBills } from '@/components/recurring/UpcomingBills';
```

Add to JSX, after existing widgets:

```tsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
  <BudgetOverview budgets={budgetsWithSpend} locale={locale} />
  <UpcomingBills items={recurring} locale={locale} />
  <GoalProgress goals={goals} locale={locale} />
</div>
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/budgets/BudgetOverview.tsx apps/web/src/components/goals/GoalProgress.tsx apps/web/src/components/recurring/UpcomingBills.tsx apps/web/src/app/\(dashboard\)/page.tsx
git commit -m "feat(dashboard): add budget overview, upcoming bills, and goal progress widgets"
```

---

## Task 15: Verify Build

- [ ] **Step 1: Run full build**

```bash
pnpm build
```

Expected: Build succeeds with no type errors.

- [ ] **Step 2: Run tests**

```bash
pnpm --filter @financeos/core test
```

Expected: All tests pass.

- [ ] **Step 3: Verify dev server starts**

```bash
pnpm dev
```

Expected: Server starts, all new pages accessible at `/budgets`, `/subscriptions`, `/goals`.
