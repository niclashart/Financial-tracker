-- FinanceOS Investment Enhancements

ALTER TABLE public.investment_holdings
  ADD COLUMN IF NOT EXISTS purchase_date DATE,
  ADD COLUMN IF NOT EXISTS notes TEXT;

-- Stock data cache for yfinance responses
CREATE TABLE public.stock_data_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker TEXT NOT NULL,
  data_type TEXT NOT NULL,
  data JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX idx_stock_cache_ticker_type
  ON public.stock_data_cache(ticker, data_type);

ALTER TABLE public.stock_data_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can read cache" ON public.stock_data_cache
  FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Service role can manage cache" ON public.stock_data_cache
  FOR ALL USING (true) WITH CHECK (true);
