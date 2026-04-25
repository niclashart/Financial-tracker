# Ticker Search Fix & Glass Dropdown Rework

## Problem

1. **TickerSearch broken**: Dev server runs Node 18.19.1 (system) but yahoo-finance2 v3.14.0 requires Node >= 22. API route `/api/stock/lookup` returns 500.
2. **Native `<select>` dropdowns invisible**: Account and Asset Type selects use `bg-white/[0.03]` and `text-white` which don't render properly in native browser dropdowns (options popup uses system colors, white text on white background).

## Solution

### 1. Pin Node 22 via .nvmrc

Add `.nvmrc` with `22` at project root. User has Node 22 installed via nvm and set as default — the `.nvmrc` ensures `nvm use` auto-switches in the project directory.

### 2. Fix yahoo-finance.ts chart() TS error

The `chart()` call uses `period` which yahoo-finance2 v3 renamed to `period1`/`period2`. Fix to match the new API. This resolves the TypeScript build error and ensures clean builds on Node 22.

### 3. GlassSelect component

New reusable `GlassSelect` component at `components/shared/GlassSelect.tsx`:

- Props: `value: string`, `onChange: (value: string) => void`, `options: {value: string, label: string}[]`, `placeholder?: string`
- Button trigger showing current selection with chevron icon
- Dropdown panel: `backdrop-blur-xl`, `bg-white/[0.03]`, `border-white/[0.08]`, `z-50`
- Click-outside to close
- Same visual pattern as existing `TickerSearch` dropdown

### 4. Update AddHoldingForm

Replace both native `<select>` elements (Account, Asset Type) with `GlassSelect`. No state management changes — same `accountId`/`assetType` state, different rendering.

## Files Changed

- `.nvmrc` (new) — pin Node 22
- `apps/web/src/lib/yahoo-finance.ts` — fix chart() `period` -> `period1`/`period2`
- `apps/web/src/components/shared/GlassSelect.tsx` (new) — reusable glass dropdown
- `apps/web/src/components/investments/AddHoldingForm.tsx` — use GlassSelect

## Out of Scope

- Downgrading yahoo-finance2
- Changing TickerSearch component (it works correctly once Node 22 is used)
- Any other page/component styling changes
