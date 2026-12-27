-- 1. Price cache: the old policy applied to every role, so anyone holding the
--    public anon key could forge prices. service_role bypasses RLS and needs none.
DROP POLICY IF EXISTS "Service role can manage cache" ON public.stock_data_cache;
DELETE FROM public.stock_data_cache; -- may contain forged rows; refills on demand

-- 2. Dividend dedup: ON CONFLICT cannot infer a partial index. NULL holding_ids
--    stay distinct, so ordinary transactions are unaffected.
DROP INDEX IF EXISTS public.idx_dividend_txns_dedup;
CREATE UNIQUE INDEX idx_dividend_txns_dedup
  ON public.transactions (holding_id, dividend_pay_date);

-- 3. New users get profile and default categories. No trial subscription any more:
--    the app is for personal use and has no billing.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  PERFORM public.seed_default_categories(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- SECURITY DEFINER with a caller-supplied user id must not be reachable via RPC.
REVOKE EXECUTE ON FUNCTION public.seed_default_categories(UUID) FROM PUBLIC, anon, authenticated;

-- Repair users who signed up while seeding was missing.
SELECT public.seed_default_categories(p.id)
FROM public.profiles p
WHERE NOT EXISTS (SELECT 1 FROM public.categories c WHERE c.user_id = p.id);

-- 4. Snapshots are upserted once per day, which also needs UPDATE.
DROP POLICY IF EXISTS "Users can update own snapshots" ON public.net_worth_snapshots;
CREATE POLICY "Users can update own snapshots" ON public.net_worth_snapshots
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 5. Per-user daily limit for the paid AI endpoints.
CREATE TABLE public.ai_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  request_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, usage_date)
);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY; -- no policies: function only

CREATE FUNCTION public.consume_ai_quota(daily_limit INTEGER)
RETURNS BOOLEAN AS $$
DECLARE
  used INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO public.ai_usage AS u (user_id, request_count)
  VALUES (auth.uid(), 1)
  ON CONFLICT (user_id, usage_date)
  DO UPDATE SET request_count = u.request_count + 1
  RETURNING request_count INTO used;
  RETURN used <= daily_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.consume_ai_quota(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(INTEGER) TO authenticated;
