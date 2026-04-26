# Abos (Subscriptions) Page Enhancement

**Date:** 2026-04-26
**Status:** Approved
**Approach:** Reuse existing patterns (Approach A)

## Goal

Enhance the subscriptions page with manual entry, suggested subscriptions, inline editing, and company logos.

## Data Model

Add `logo_url` column to `recurring_items`:

```sql
ALTER TABLE recurring_items ADD COLUMN logo_url TEXT;
```

Update `RecurringItem` type in `packages/core/src/types.ts` to include `logo_url: string | null`.

No other schema changes. Existing fields (vendor_name, amount, category, period, next_due_date) cover all editable fields.

Suggested subscriptions are client-side only — hardcoded preset array of ~20 popular services combined with detected items from transaction history.

## Page Layout (top to bottom)

1. **Header** — title + "Add Subscription" expandable button
2. **RecurringSummary** — monthly total card (existing, unchanged)
3. **Suggestions Section** — collapsible, default collapsed:
   - **Preset chips** — small cards in 3-col grid with logo + name + default price. Click pre-fills add form
   - **Detected suggestions** — from existing detect API, shown as similar chips with "from transactions" label
4. **Add Form** — inline expandable card with dashed border (goals page pattern). Fields: vendor name, amount, category, period dropdown, next due date. Logo auto-resolved. Expands on "Add Subscription" click or preset chip click
5. **Card Grid** — 3-col grid of SubscriptionCards with CompanyLogo, edit/delete action row, inline edit mode

## New Components

### SubscriptionForm
Reusable inline form for add/edit.
- Fields: vendor_name (text), amount (number), category (text/select), period (dropdown: weekly/monthly/yearly), next_due_date (date picker)
- Add mode: POST to `/api/recurring`
- Edit mode: PATCH to `/api/recurring`
- Logo auto-resolved via CompanyLogo fallback chain

### SuggestedSubscriptions
Collapsible section wrapper.
- **PresetGrid** — maps hardcoded preset array to small clickable cards (logo + name + price)
- **DetectedList** — maps detected recurring items from detect API to similar chips
- Preset data lives in `apps/web/src/data/subscription-presets.ts` as typed array with name, default amount, period, category, and domain for logo resolution
- ~20 services: Netflix, Spotify, iCloud, YouTube Premium, Amazon Prime, Disney+, Apple Music, etc.

### SubscriptionCard
Replaces current RecurringCard.
- Left: CompanyLogo component
- Center: vendor name, amount, period, next due date
- Right/bottom: action row with edit (pencil) + delete (trash) icon buttons
- Edit mode: card content replaced with SubscriptionForm inline
- Delete: existing DELETE API call with confirmation

## Modified Components

- **RecurringSummary** — unchanged
- **DetectButton** — unchanged, still available for full scan
- **page.tsx** — restructured to include suggestions section and add form

## Modified API

- `POST /api/recurring` — accepts all fields including logo_url
- `PATCH /api/recurring` — accepts all fields for editing
- GET/DELETE unchanged

## Logo Resolution

Reuse existing `CompanyLogo` component from investments (`apps/web/src/components/investments/CompanyLogo.tsx`).

Resolution chain:
1. Manual `logo_url` if provided by user/preset
2. Google favicon API — `https://www.google.com/s2/favicons?domain={domain}&sz=64`
3. DuckDuckGo icon API — `https://icons.duckduckgo.com/ip3/{domain}.ico`
4. Fallback — colored circle with first letter of vendor name

Presets include known domain names for accurate logo fetch. Manually entered vendors derive domain from vendor name; user can override via edit.

## Migration

New migration file `00009_recurring_items_logo_url.sql`:
```sql
ALTER TABLE recurring_items ADD COLUMN logo_url TEXT;
```
