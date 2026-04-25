-- Trading 212 Integration

-- Add 'broker' to account_type enum
ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'broker';

-- Add broker columns to investment_holdings
ALTER TABLE public.investment_holdings
  ADD COLUMN IF NOT EXISTS broker TEXT,
  ADD COLUMN IF NOT EXISTS broker_account_id TEXT;

-- Add broker columns to transactions
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS broker TEXT,
  ADD COLUMN IF NOT EXISTS broker_transaction_id TEXT;

-- Create broker_sync_log table
CREATE TABLE public.broker_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  broker TEXT NOT NULL,
  sync_type TEXT NOT NULL CHECK (sync_type IN ('csv_upload', 'api_sync')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'partial', 'failed')),
  records_processed INTEGER NOT NULL DEFAULT 0,
  records_imported INTEGER NOT NULL DEFAULT 0,
  records_skipped INTEGER NOT NULL DEFAULT 0,
  file_name TEXT,
  error_details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_broker_sync_log_user_id ON public.broker_sync_log(user_id);
CREATE INDEX idx_broker_sync_log_account_id ON public.broker_sync_log(account_id);

-- RLS for broker_sync_log
ALTER TABLE public.broker_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sync logs" ON public.broker_sync_log
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sync logs" ON public.broker_sync_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own sync logs" ON public.broker_sync_log
  FOR DELETE USING (auth.uid() = user_id);

-- Index for dedup lookups
CREATE INDEX idx_investment_holdings_broker_lookup
  ON public.investment_holdings(account_id, ticker, broker);
CREATE INDEX idx_transactions_broker_dedup
  ON public.transactions(account_id, broker_transaction_id)
  WHERE broker_transaction_id IS NOT NULL;
