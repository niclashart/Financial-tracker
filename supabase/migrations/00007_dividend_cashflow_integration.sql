-- Add dividend_sync to transaction_source enum
-- Must run in separate statement from index that references it
ALTER TYPE transaction_source ADD VALUE 'dividend_sync';

-- Add columns for linking transactions to holdings and deduplication
ALTER TABLE transactions
  ADD COLUMN holding_id UUID REFERENCES investment_holdings(id) ON DELETE SET NULL,
  ADD COLUMN dividend_pay_date DATE;
