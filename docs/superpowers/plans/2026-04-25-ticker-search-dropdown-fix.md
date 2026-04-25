# Ticker Search Fix & Glass Dropdown Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the broken ticker search (Node version mismatch) and replace native `<select>` dropdowns with custom glass-styled dropdown components.

**Architecture:** Pin Node 22 via `.nvmrc`, fix the yahoo-finance2 chart API call to use `period1`/`period2` instead of `period`, and create a reusable `GlassSelect` component that replaces native `<select>` elements in the AddHoldingForm.

**Tech Stack:** React, Next.js, Tailwind CSS, yahoo-finance2, nvm

---

### Task 1: Add .nvmrc to pin Node 22

**Files:**
- Create: `.nvmrc`

- [ ] **Step 1: Create .nvmrc file**

````
22
````

- [ ] **Step 2: Commit**

```bash
git add .nvmrc
git commit -m "chore: add .nvmrc to pin Node 22 for yahoo-finance2 compatibility"
```

---

### Task 2: Fix yahoo-finance.ts chart() TypeScript error

**Files:**
- Modify: `apps/web/src/lib/yahoo-finance.ts:109-137`

The yahoo-finance2 v3 API uses `period1`/`period2` (date-based) instead of `period` (string-based). Replace the period map with a function that computes `period1`/`period2` dates from the range.

- [ ] **Step 1: Replace the period/interval maps and chart() call**

Replace lines 109–137 in `apps/web/src/lib/yahoo-finance.ts` (the `intervalMap`, `periodMap`, and the `yahooFinance.chart()` call) with:

```typescript
  const intervalMap: Record<ChartRange, string> = {
    '1D': '5m',
    '5D': '15m',
    '1M': '1h',
    '3M': '1h',
    '6M': '1d',
    '1Y': '1d',
    '5Y': '1wk',
    MAX: '1mo',
  };

  const now = new Date();
  const period1Map: Record<ChartRange, Date> = {
    '1D': new Date(now.getTime() - 24 * 60 * 60 * 1000),
    '5D': new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    '1M': new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()),
    '3M': new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()),
    '6M': new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()),
    '1Y': new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
    '5Y': new Date(now.getFullYear() - 5, now.getMonth(), now.getDate()),
    MAX: new Date(1970, 0, 1),
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (await withRetry(() =>
    yahooFinance.chart(ticker, {
      period1: period1Map[range],
      period2: now,
      interval: intervalMap[range] as any,
    }),
  )) as any;
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd apps/web && npx tsc --noEmit 2>&1 | head -5`
Expected: No errors (the chart() overload error should be gone)

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/yahoo-finance.ts
git commit -m "fix: update chart() to use period1/period2 for yahoo-finance2 v3 API"
```

---

### Task 3: Create GlassSelect component

**Files:**
- Create: `apps/web/src/components/shared/GlassSelect.tsx`

This is a custom dropdown matching the dark glass theme (`bg-white/[0.03]`, `border-white/[0.08]`, `backdrop-blur-xl`). Follows the same pattern as `TickerSearch` — button trigger, dropdown panel, click-outside-to-close.

- [ ] **Step 1: Create the component**

```tsx
'use client';

import { useState, useRef, useEffect } from 'react';

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  label?: string;
}

export function GlassSelect({ value, onChange, options, placeholder = 'Select...', label }: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mt-1 flex w-full items-center justify-between bg-white/[0.03] border border-white/[0.08] px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2]"
      >
        <span className={selected ? 'text-white/[0.9]' : 'text-white/[0.3]'}>
          {selected?.label ?? placeholder}
        </span>
        <svg
          className={`h-4 w-4 text-white/[0.4] transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full overflow-auto rounded-md border border-white/[0.08] bg-[#1a1a2e]/95 backdrop-blur-xl shadow-lg max-h-60">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`flex w-full items-center px-3 py-2 text-left text-sm hover:bg-white/[0.06] ${
                opt.value === value ? 'text-[#DA5427] font-medium' : 'text-white/[0.8]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/shared/GlassSelect.tsx
git commit -m "feat: add GlassSelect component for dark glass dropdown menus"
```

---

### Task 4: Replace native selects in AddHoldingForm with GlassSelect

**Files:**
- Modify: `apps/web/src/components/investments/AddHoldingForm.tsx:7` (add import)
- Modify: `apps/web/src/components/investments/AddHoldingForm.tsx:214-238` (replace both `<select>` blocks)

- [ ] **Step 1: Add GlassSelect import**

At line 7, after the existing `TickerSearch` import, add:

```typescript
import { GlassSelect } from '../shared/GlassSelect';
```

- [ ] **Step 2: Replace Account select (lines 214-225)**

Replace the Account `<select>` block (lines 214–226) with:

```tsx
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Konto' : 'Account'}</label>
          <GlassSelect
            value={accountId}
            onChange={setAccountId}
            options={accounts.map((a) => ({ value: a.id, label: a.name }))}
          />
        </div>
```

- [ ] **Step 3: Replace Asset Type select (lines 227-238)**

Replace the Asset Type `<select>` block (lines 227–238) with:

```tsx
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Anlageart' : 'Asset Type'}</label>
          <GlassSelect
            value={assetType}
            onChange={(v) => setAssetType(v as AssetType)}
            options={(ASSET_TYPES[locale] ?? ASSET_TYPES.en)}
          />
        </div>
```

- [ ] **Step 4: Verify build**

Run: `cd apps/web && npx tsc --noEmit`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/components/investments/AddHoldingForm.tsx
git commit -m "feat: replace native selects with GlassSelect in AddHoldingForm"
```

---

### Task 5: Final verification

- [ ] **Step 1: Run full TypeScript check**

Run: `cd apps/web && npx tsc --noEmit`
Expected: Zero errors

- [ ] **Step 2: Verify .nvmrc works**

Run: `source ~/.nvm/nvm.sh && nvm use && node --version`
Expected: `v22.22.2`

- [ ] **Step 3: Restart dev server on Node 22 and verify ticker search**

Run: `cd apps/web && npx next dev`
Then open the investments page in browser, type "AAPL" in the ticker search, verify suggestions appear in the dropdown.
