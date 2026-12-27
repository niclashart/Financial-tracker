-- Currency of avg_cost_basis and current_price. NULL = profile currency, which is
-- what manual entries use; Trading 212 positions get theirs on the next sync.
ALTER TABLE public.investment_holdings ADD COLUMN currency TEXT;

-- The app never asked for an account currency and stored 'USD' for everyone.
UPDATE public.accounts a
SET currency = p.currency
FROM public.profiles p
WHERE p.id = a.user_id
  AND a.currency = 'USD'
  AND p.currency <> 'USD'
  AND a.type::text <> 'broker';

-- Snapshots in an old profile currency must not end up in the same chart.
ALTER TABLE public.net_worth_snapshots ADD COLUMN currency TEXT;
UPDATE public.net_worth_snapshots s
SET currency = p.currency
FROM public.profiles p
WHERE p.id = s.user_id;
ALTER TABLE public.net_worth_snapshots ALTER COLUMN currency SET NOT NULL;
