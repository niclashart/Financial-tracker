# Dividend → Cashflow Integration

## Goal

Auto-generate transaction records from investment holding dividends so they appear in monthly cashflow, transaction list, and all reporting.

## Decisions

- **Method**: Auto-transactions (real DB records, not virtual overlay)
- **Timing**: Create on pay-date (when cash arrives), not ex-date
- **Trigger**: On page load (dashboard/investments), fire-and-forget
- **Approach**: Sync API endpoint, no background workers

## Changes

### 1. Database migration

Add columns and enum value to support dividend transaction deduplication:

```sql
ALTER TYPE transaction_source ADD VALUE 'dividend_sync';
ALTER TABLE transactions ADD COLUMN holding_id UUID REFERENCES investment_holdings(id);
ALTER TABLE transactions ADD COLUMN dividend_pay_date DATE;
CREATE UNIQUE INDEX idx_dividend_txns_dedup
  ON transactions (holding_id, dividend_pay_date)
  WHERE source = 'dividend_sync';
```

- `holding_id` links transaction back to the investment holding
- `dividend_pay_date` stores the actual pay-date for dedup
- Unique partial index prevents double-creation per holding+pay-date

### 2. API route: `POST /api/dividends/sync`

**Flow:**

1. Get all holdings for current user (via Supabase)
2. For each holding, fetch dividend history from Yahoo Finance (existing `yahoo-finance.ts` cache, 60min TTL)
3. Filter to pay-dates <= today (no future transactions)
4. For each dividend event: check if transaction exists by `holding_id + dividend_pay_date`
5. Insert missing transactions with:
   - `amount = shares × dividend_per_share` (positive, income)
   - `category = 'Dividend'`
   - `source = 'dividend_sync'`
   - `holding_id` = the holding UUID
   - `dividend_pay_date` = the pay-date
   - `date` = the pay-date
   - `vendor` = ticker symbol
   - `description` = `Dividend: {ticker} ({shares} shares × ${amount}/share)`
   - `account_id` = holding's account_id
6. Return `{ created: number }`

**Deduplication:** The unique partial index on `(holding_id, dividend_pay_date) WHERE source = 'dividend_sync'` guarantees idempotency. On conflict, skip.

**Error handling:** If Yahoo Finance call fails for a ticker, skip that holding (don't block others). Log error, continue.

**Auth:** Require authenticated user. Filter holdings by user's accounts.

### 3. Client integration

Dashboard page calls `POST /api/dividends/sync` on mount, fire-and-forget (no loading state). Existing cashflow calculation already includes `category='Dividend'` in the income categories set:

```typescript
const incomeCategories = new Set(['Income', 'Dividend']);
```

New dividend transactions automatically appear in cashflow, transaction list, and all existing views. No new UI components needed.

### 4. No new components

All visualization already exists. Dividends show in:
- Transaction list (same as any income)
- Monthly cashflow metric card (income side)
- Dividend summary/chart components (unchanged)

## Scope exclusions

- No cashflow forecasting (future enhancement)
- No dividend reinvestment tracking
- No manual dividend entry UI (auto-sync only)
- No notification on new dividend detected
