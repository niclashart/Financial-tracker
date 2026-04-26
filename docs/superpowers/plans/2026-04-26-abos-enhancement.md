# Abos Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance the subscriptions page with manual entry, suggested subscriptions, inline editing, and company logos.

**Architecture:** Extend existing recurring items infrastructure. Reuse `CompanyLogo` from investments for logo resolution. Follow goals page inline form pattern for add/edit. New preset data file provides suggested subscriptions client-side.

**Tech Stack:** Next.js App Router, Supabase, TypeScript, Tailwind CSS

---

## File Structure

| Action | File | Responsibility |
|--------|------|----------------|
| Create | `supabase/migrations/00009_recurring_items_logo_url.sql` | Add logo_url column |
| Modify | `packages/core/src/types.ts` | Add logo_url to RecurringItem |
| Modify | `apps/web/src/app/api/recurring/route.ts` | Accept logo_url in POST/PATCH |
| Create | `apps/web/src/data/subscription-presets.ts` | Preset subscription data |
| Create | `apps/web/src/components/recurring/SubscriptionForm.tsx` | Reusable add/edit form |
| Create | `apps/web/src/components/recurring/SubscriptionCard.tsx` | Card with logo, edit/delete actions |
| Create | `apps/web/src/components/recurring/SuggestedSubscriptions.tsx` | Collapsible suggestions section |
| Modify | `apps/web/src/app/(dashboard)/subscriptions/page.tsx` | Wire new components together |
| Delete | `apps/web/src/components/recurring/RecurringCard.tsx` | Replaced by SubscriptionCard |

---

### Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/00009_recurring_items_logo_url.sql`

- [ ] **Step 1: Create migration file**

```sql
ALTER TABLE recurring_items ADD COLUMN logo_url TEXT;
```

- [ ] **Step 2: Run migration**

Run: `npx supabase db push` or apply migration via Supabase dashboard.
Expected: Column `logo_url` added to `recurring_items` table.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/00009_recurring_items_logo_url.sql
git commit -m "feat: add logo_url column to recurring_items table"
```

---

### Task 2: Update Types

**Files:**
- Modify: `packages/core/src/types.ts` (RecurringItem interface around line 30)

- [ ] **Step 1: Add logo_url to RecurringItem**

Find the `RecurringItem` interface and add `logo_url` after `is_active`:

```typescript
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
  logo_url: string | null;
  created_at: string;
}
```

- [ ] **Step 2: Verify types compile**

Run: `cd packages/core && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add packages/core/src/types.ts
git commit -m "feat: add logo_url to RecurringItem type"
```

---

### Task 3: Update API Route

**Files:**
- Modify: `apps/web/src/app/api/recurring/route.ts`

- [ ] **Step 1: Update POST handler to accept logo_url**

In the POST function, destructure `logo_url` from body alongside existing fields:

```typescript
const { vendor_name, amount, category, period, next_due_date, logo_url } = body;
```

Update the insert call:

```typescript
const { data, error } = await supabase
  .from('recurring_items')
  .insert({ user_id: user.id, vendor_name, amount, category, period, next_due_date, logo_url })
  .select()
  .single();
```

No changes needed to PATCH — it already spreads `...updates` from the body, so `logo_url` passes through automatically.

No changes needed to GET or DELETE.

- [ ] **Step 2: Verify API compiles**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/api/recurring/route.ts
git commit -m "feat: accept logo_url in recurring items API POST"
```

---

### Task 4: Subscription Presets Data

**Files:**
- Create: `apps/web/src/data/subscription-presets.ts`

- [ ] **Step 1: Create preset data file**

```typescript
export interface SubscriptionPreset {
  name: string;
  domain: string;
  defaultAmount: number;
  period: 'weekly' | 'monthly' | 'yearly';
  category: string;
}

export const SUBSCRIPTION_PRESETS: SubscriptionPreset[] = [
  { name: 'Netflix', domain: 'netflix.com', defaultAmount: 12.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Spotify', domain: 'spotify.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Apple Music', domain: 'music.apple.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'YouTube Premium', domain: 'youtube.com', defaultAmount: 13.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Disney+', domain: 'disneyplus.com', defaultAmount: 8.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Amazon Prime', domain: 'amazon.com', defaultAmount: 8.99, period: 'monthly', category: 'Shopping' },
  { name: 'iCloud+', domain: 'icloud.com', defaultAmount: 0.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'Google One', domain: 'one.google.com', defaultAmount: 1.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'Dropbox', domain: 'dropbox.com', defaultAmount: 11.99, period: 'monthly', category: 'Cloud Storage' },
  { name: 'ChatGPT Plus', domain: 'chatgpt.com', defaultAmount: 20.00, period: 'monthly', category: 'AI Tools' },
  { name: 'Claude Pro', domain: 'claude.ai', defaultAmount: 18.00, period: 'monthly', category: 'AI Tools' },
  { name: 'Microsoft 365', domain: 'microsoft.com', defaultAmount: 9.99, period: 'monthly', category: 'Productivity' },
  { name: 'Adobe Creative Cloud', domain: 'adobe.com', defaultAmount: 54.99, period: 'monthly', category: 'Productivity' },
  { name: 'Figma', domain: 'figma.com', defaultAmount: 12.00, period: 'monthly', category: 'Productivity' },
  { name: 'GitHub Copilot', domain: 'github.com', defaultAmount: 10.00, period: 'monthly', category: 'Development' },
  { name: 'Notion', domain: 'notion.so', defaultAmount: 8.00, period: 'monthly', category: 'Productivity' },
  { name: 'Tidal', domain: 'tidal.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Deezer', domain: 'deezer.com', defaultAmount: 10.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Dazn', domain: 'dazn.com', defaultAmount: 13.99, period: 'monthly', category: 'Entertainment' },
  { name: 'Warp+ VPN', domain: 'cloudflare.com', defaultAmount: 4.99, period: 'monthly', category: 'Utilities' },
];
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/data/subscription-presets.ts
git commit -m "feat: add subscription presets data file"
```

---

### Task 5: SubscriptionForm Component

**Files:**
- Create: `apps/web/src/components/recurring/SubscriptionForm.tsx`

- [ ] **Step 1: Create SubscriptionForm component**

This is a reusable inline form used both for adding and editing. Follows the `GoalForm` pattern with `rounded-[20px]` glass card styling.

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RecurringItem, RecurringPeriod } from '@financeos/core';

interface SubscriptionFormPrefill {
  vendor_name: string;
  amount: number;
  period: RecurringPeriod;
  category: string;
}

interface SubscriptionFormProps {
  locale?: string;
  initialData?: RecurringItem;
  prefill?: SubscriptionFormPrefill;
  onCancel?: () => void;
}

export function SubscriptionForm({ locale = 'en', initialData, onCancel }: SubscriptionFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [vendorName, setVendorName] = useState(initialData?.vendor_name ?? prefill?.vendor_name ?? '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() ?? prefill?.amount?.toString() ?? '');
  const [category, setCategory] = useState(initialData?.category ?? prefill?.category ?? '');
  const [period, setPeriod] = useState<RecurringPeriod>(initialData?.period ?? prefill?.period ?? 'monthly');
  const [nextDueDate, setNextDueDate] = useState(initialData?.next_due_date ?? '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        ...(isEdit ? { id: initialData!.id } : {}),
        vendor_name: vendorName,
        amount: parseFloat(amount),
        category: category || null,
        period,
        next_due_date: nextDueDate || null,
      };

      const res = await fetch('/api/recurring', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }

      if (onCancel) onCancel();
      router.refresh();
    } catch {
      alert(isEdit ? 'Failed to update' : 'Failed to create');
    } finally {
      setLoading(false);
    }
  };

  const periods: { value: RecurringPeriod; label: string }[] = [
    { value: 'weekly', label: locale === 'de' ? 'Wöchentlich' : 'Weekly' },
    { value: 'monthly', label: locale === 'de' ? 'Monatlich' : 'Monthly' },
    { value: 'yearly', label: locale === 'de' ? 'Jährlich' : 'Yearly' },
  ];

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          value={vendorName}
          onChange={(e) => setVendorName(e.target.value)}
          placeholder={locale === 'de' ? 'Anbieter' : 'Vendor name'}
          required
          className="col-span-2 rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={locale === 'de' ? 'Betrag' : 'Amount'}
          required
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as RecurringPeriod)}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
        >
          {periods.map((p) => (
            <option key={p.value} value={p.value} className="bg-[#1a1a2e]">{p.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder={locale === 'de' ? 'Kategorie' : 'Category'}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <input
          type="date"
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {isEdit
            ? (locale === 'de' ? 'Speichern' : 'Save')
            : (locale === 'de' ? 'Hinzufügen' : 'Add')}
        </button>
        <button type="button" onClick={onCancel} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Verify component compiles**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/recurring/SubscriptionForm.tsx
git commit -m "feat: add SubscriptionForm component for add/edit"
```

---

### Task 6: SubscriptionCard Component

**Files:**
- Create: `apps/web/src/components/recurring/SubscriptionCard.tsx`

- [ ] **Step 1: Create SubscriptionCard component**

Replaces `RecurringCard`. Adds `CompanyLogo`, edit/delete action icons, inline edit mode. Uses `SubscriptionForm` for editing.

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RecurringItem } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { SubscriptionForm } from './SubscriptionForm';

interface SubscriptionCardProps {
  item: RecurringItem;
  locale?: string;
}

export function SubscriptionCard({ item, locale = 'en' }: SubscriptionCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  const yearlyTotal = item.period === 'weekly' ? item.amount * 52
    : item.period === 'monthly' ? item.amount * 12
    : item.amount;

  const handleDelete = async () => {
    await fetch(`/api/recurring?id=${item.id}`, { method: 'DELETE' });
    router.refresh();
  };

  if (editing) {
    return (
      <SubscriptionForm
        locale={locale}
        initialData={item}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex items-start gap-3">
        <CompanyLogo
          src={item.logo_url}
          ticker={item.vendor_name}
          alt={item.vendor_name}
          size="md"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-white truncate">{item.vendor_name}</h3>
          <p className="text-xs text-white/40 mt-0.5">
            {item.period === 'weekly' ? (locale === 'de' ? 'Wöchentlich' : 'Weekly')
              : item.period === 'monthly' ? (locale === 'de' ? 'Monatlich' : 'Monthly')
              : (locale === 'de' ? 'Jährlich' : 'Yearly')} · {fmt(item.amount)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEditing(true)}
            className="text-white/30 hover:text-white/60 p-1"
            title={locale === 'de' ? 'Bearbeiten' : 'Edit'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              <path d="m15 5 4 4"/>
            </svg>
          </button>
          <button
            onClick={handleDelete}
            className="text-white/30 hover:text-red-400 p-1"
            title={locale === 'de' ? 'Löschen' : 'Delete'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </button>
        </div>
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

- [ ] **Step 2: Verify component compiles**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/recurring/SubscriptionCard.tsx
git commit -m "feat: add SubscriptionCard with logo, edit, delete"
```

---

### Task 7: SuggestedSubscriptions Component

**Files:**
- Create: `apps/web/src/components/recurring/SuggestedSubscriptions.tsx`

- [ ] **Step 1: Create SuggestedSubscriptions component**

Collapsible section with preset chips grid. Each chip shows logo, name, price. Clicking opens the add form with pre-filled values.

```typescript
'use client';

import { useState } from 'react';
import type { RecurringPeriod } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { SUBSCRIPTION_PRESETS, type SubscriptionPreset } from '@/data/subscription-presets';
import { SubscriptionForm } from './SubscriptionForm';

interface SuggestedSubscriptionsProps {
  existingVendors: string[];
  locale?: string;
}

export function SuggestedSubscriptions({ existingVendors, locale = 'en' }: SuggestedSubscriptionsProps) {
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<SubscriptionPreset | null>(null);

  const existingLower = new Set(existingVendors.map((v) => v.toLowerCase()));
  const filtered = SUBSCRIPTION_PRESETS.filter(
    (p) => !existingLower.has(p.name.toLowerCase())
  );

  if (filtered.length === 0) return null;

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-sm text-white/50 hover:text-white/70 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6"/>
        </svg>
        {locale === 'de' ? 'Vorschläge' : 'Suggestions'} ({filtered.length})
      </button>

      {open && !selectedPreset && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {filtered.map((preset) => (
            <button
              key={preset.name}
              onClick={() => setSelectedPreset(preset)}
              className="flex items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.03] p-3 text-left hover:border-white/20 transition-colors"
            >
              <CompanyLogo
                src={`https://www.google.com/s2/favicons?domain=${preset.domain}&sz=64`}
                ticker={preset.name}
                alt={preset.name}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-white truncate">{preset.name}</p>
                <p className="text-[10px] text-white/40">
                  {preset.defaultAmount.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
                    style: 'currency',
                    currency: 'EUR',
                  })}
                  {preset.period === 'monthly' ? (locale === 'de' ? '/Mo.' : '/mo')
                    : preset.period === 'yearly' ? (locale === 'de' ? '/Jr.' : '/yr')
                    : (locale === 'de' ? '/Wo.' : '/wk')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && selectedPreset && (
        <div className="mt-3">
          <SubscriptionForm
            locale={locale}
            prefill={{
              vendor_name: selectedPreset.name,
              amount: selectedPreset.defaultAmount,
              period: selectedPreset.period,
              category: selectedPreset.category,
            }}
            onCancel={() => setSelectedPreset(null)}
          />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify component compiles**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/recurring/SuggestedSubscriptions.tsx
git commit -m "feat: add SuggestedSubscriptions collapsible component"
```

---

### Task 8: Update Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/subscriptions/page.tsx`

- [ ] **Step 1: Rewrite subscriptions page**

Replace the entire page content. Import new components, add SuggestedSubscriptions section, add expandable add form, use SubscriptionCard instead of RecurringCard.

```typescript
import { createClient } from '@/lib/supabase/server';
import { SubscriptionCard } from '@/components/recurring/SubscriptionCard';
import { RecurringSummary } from '@/components/recurring/RecurringSummary';
import { SubscriptionForm } from '@/components/recurring/SubscriptionForm';
import { SuggestedSubscriptions } from '@/components/recurring/SuggestedSubscriptions';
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

      <SuggestedSubscriptions
        existingVendors={recurringItems.map((i) => i.vendor_name)}
        locale={locale}
      />

      <SubscriptionForm locale={locale} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {recurringItems.map((item) => (
          <SubscriptionCard key={item.id} item={item} locale={locale} />
        ))}
      </div>

      {recurringItems.length === 0 && (
        <div className="text-center py-12 text-white/40">
          <p>{locale === 'de' ? 'Keine Abonnements gefunden' : 'No subscriptions yet'}</p>
          <p className="text-sm mt-1">{locale === 'de' ? 'Füge eins hinzu oder erkenne aus Transaktionen' : 'Add one manually or detect from transactions'}</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify page compiles**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/subscriptions/page.tsx
git commit -m "feat: wire new subscription components into page"
```

---

### Task 9: Cleanup Old RecurringCard

**Files:**
- Delete: `apps/web/src/components/recurring/RecurringCard.tsx`

- [ ] **Step 1: Delete old RecurringCard**

```bash
rm apps/web/src/components/recurring/RecurringCard.tsx
```

- [ ] **Step 2: Verify no imports of RecurringCard remain**

Run: `grep -r "RecurringCard" apps/web/src/`
Expected: No results (page.tsx now uses SubscriptionCard).

- [ ] **Step 3: Commit**

```bash
git add -u apps/web/src/components/recurring/RecurringCard.tsx
git commit -m "refactor: remove old RecurringCard (replaced by SubscriptionCard)"
```

---

### Task 10: Manual Verification

- [ ] **Step 1: Start dev server**

Run: `cd /home/niclas/Schreibtisch/Projects/Financial-tracker && pnpm dev`

- [ ] **Step 2: Navigate to subscriptions page in browser**

Open: `http://localhost:3000/subscriptions`

- [ ] **Step 3: Verify the following**
- Page loads without errors
- SubscriptionForm (add) visible with dashed border expand button
- SuggestedSubscriptions section visible, collapsible
- Existing subscriptions show with CompanyLogo
- Edit button on cards opens inline form
- Delete button removes subscription
- Clicking a preset suggestion pre-fills the form
- German translations work if locale is 'de'
