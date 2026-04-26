-- FinanceOS Initial Schema
-- Enums

CREATE TYPE account_type AS ENUM ('bank', 'investment', 'insurance', 'credit', 'loan', 'cash');
CREATE TYPE insurance_type AS ENUM ('health', 'auto', 'home', 'life', 'umbrella', 'disability', 'travel');
CREATE TYPE asset_type AS ENUM ('stock', 'bond', 'etf', 'crypto', 'mutual_fund', 'gold', 'silver', 'copper', 'art', 'collectible', 'other');
CREATE TYPE insight_type AS ENUM ('spending', 'risk', 'insurance', 'investment', 'general');
CREATE TYPE insight_severity AS ENUM ('info', 'warning', 'critical');
CREATE TYPE transaction_source AS ENUM ('manual', 'ai_parse', 'csv_import');
CREATE TYPE risk_profile AS ENUM ('conservative', 'moderate', 'aggressive');

-- Users table (extends Supabase Auth)

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  risk_profile risk_profile NOT NULL DEFAULT 'moderate',
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Accounts

CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type account_type NOT NULL,
  balance NUMERIC(15,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_accounts_user_id ON public.accounts(user_id);
CREATE INDEX idx_accounts_type ON public.accounts(type);

-- Transactions

CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  amount NUMERIC(15,2) NOT NULL,
  category TEXT,
  vendor TEXT,
  description TEXT,
  date DATE NOT NULL,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  source transaction_source NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_transactions_account_id ON public.transactions(account_id);
CREATE INDEX idx_transactions_date ON public.transactions(date);
CREATE INDEX idx_transactions_category ON public.transactions(category);

-- Insurance Policies

CREATE TABLE public.insurance_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  type insurance_type NOT NULL,
  coverage_limit NUMERIC(15,2),
  premium_monthly NUMERIC(10,2),
  deductible NUMERIC(10,2),
  raw_text_summary JSONB,
  exclusions TEXT[],
  renewal_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_insurance_policies_user_id ON public.insurance_policies(user_id);
CREATE INDEX idx_insurance_policies_type ON public.insurance_policies(type);

-- Investment Holdings

CREATE TABLE public.investment_holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  name TEXT,
  shares NUMERIC(15,4) NOT NULL,
  avg_cost_basis NUMERIC(15,2),
  current_price NUMERIC(15,2),
  asset_type asset_type NOT NULL,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_investment_holdings_account_id ON public.investment_holdings(account_id);
CREATE INDEX idx_investment_holdings_ticker ON public.investment_holdings(ticker);

-- AI Insights

CREATE TABLE public.ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  insight_text TEXT NOT NULL,
  type insight_type NOT NULL,
  severity insight_severity NOT NULL DEFAULT 'info',
  data JSONB,
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_insights_user_id ON public.ai_insights(user_id);
CREATE INDEX idx_ai_insights_type ON public.ai_insights(type);

-- Net Worth Snapshots

CREATE TABLE public.net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_assets NUMERIC(15,2) NOT NULL,
  total_liabilities NUMERIC(15,2) NOT NULL,
  net_worth NUMERIC(15,2) NOT NULL,
  snapshot_date DATE NOT NULL
);

CREATE UNIQUE INDEX idx_net_worth_snapshots_user_date ON public.net_worth_snapshots(user_id, snapshot_date);

-- ========================================
-- Row-Level Security (RLS) Policies
-- ========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.insurance_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investment_holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.net_worth_snapshots ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only read/update their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Accounts
CREATE POLICY "Users can view own accounts" ON public.accounts
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own accounts" ON public.accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own accounts" ON public.accounts
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own accounts" ON public.accounts
  FOR DELETE USING (auth.uid() = user_id);

-- Transactions
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can insert own transactions" ON public.transactions
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can update own transactions" ON public.transactions
  FOR UPDATE USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can delete own transactions" ON public.transactions
  FOR DELETE USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );

-- Insurance Policies
CREATE POLICY "Users can view own insurance policies" ON public.insurance_policies
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own insurance policies" ON public.insurance_policies
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own insurance policies" ON public.insurance_policies
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own insurance policies" ON public.insurance_policies
  FOR DELETE USING (auth.uid() = user_id);

-- Investment Holdings
CREATE POLICY "Users can view own holdings" ON public.investment_holdings
  FOR SELECT USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can insert own holdings" ON public.investment_holdings
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can update own holdings" ON public.investment_holdings
  FOR UPDATE USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );
CREATE POLICY "Users can delete own holdings" ON public.investment_holdings
  FOR DELETE USING (
    auth.uid() = (SELECT user_id FROM public.accounts WHERE id = account_id)
  );

-- AI Insights
CREATE POLICY "Users can view own insights" ON public.ai_insights
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own insights" ON public.ai_insights
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own insights" ON public.ai_insights
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own insights" ON public.ai_insights
  FOR DELETE USING (auth.uid() = user_id);

-- Net Worth Snapshots
CREATE POLICY "Users can view own snapshots" ON public.net_worth_snapshots
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own snapshots" ON public.net_worth_snapshots
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ========================================
-- Auto-create profile on signup
-- ========================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
