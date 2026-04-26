-- Add dividend_sync to transaction_source enum
ALTER TYPE transaction_source ADD VALUE 'dividend_sync';

-- Add columns for linking transactions to holdings and deduplication
ALTER TABLE transactions
  ADD COLUMN holding_id UUID REFERENCES investment_holdings(id) ON DELETE SET NULL,
  ADD COLUMN dividend_pay_date DATE;

-- Unique partial index prevents double-creation per holding + pay-date
CREATE UNIQUE INDEX idx_dividend_txns_dedup
  ON transactions (holding_id, dividend_pay_date)
  WHERE source = 'dividend_sync';