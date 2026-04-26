-- Unique partial index prevents double-creation per holding + pay-date
-- Separate from 00007 because PostgreSQL cannot reference new enum value
-- in same transaction as ALTER TYPE ADD VALUE
CREATE UNIQUE INDEX idx_dividend_txns_dedup
  ON transactions (holding_id, dividend_pay_date)
  WHERE source = 'dividend_sync';
