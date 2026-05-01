CREATE TABLE public.capital_gains_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  shares_sold NUMERIC(15,4) NOT NULL,
  sale_price NUMERIC(15,2) NOT NULL,
  cost_basis NUMERIC(15,2) NOT NULL,
  realized_gain NUMERIC(15,2) NOT NULL,
  sale_date DATE NOT NULL,
  holding_id UUID REFERENCES public.investment_holdings(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_capital_gains_user ON public.capital_gains_events(user_id);
CREATE INDEX idx_capital_gains_date ON public.capital_gains_events(sale_date);
ALTER TABLE public.capital_gains_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own capital gains" ON public.capital_gains_events
  FOR ALL USING (auth.uid() = user_id);
