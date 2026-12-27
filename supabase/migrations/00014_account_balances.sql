-- accounts.balance was never maintained. Keep it in step with transactions.
-- Investment/broker accounts are valued through their holdings instead.
CREATE FUNCTION public.apply_transaction_to_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    UPDATE public.accounts SET balance = balance - OLD.amount
    WHERE id = OLD.account_id AND type::text NOT IN ('investment', 'broker');
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    UPDATE public.accounts SET balance = balance + NEW.amount
    WHERE id = NEW.account_id AND type::text NOT IN ('investment', 'broker');
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE TRIGGER on_transaction_change
  AFTER INSERT OR DELETE OR UPDATE OF amount, account_id ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.apply_transaction_to_balance();

-- Debts are negative, so that a purchase increases them and a repayment reduces them.
UPDATE public.accounts SET balance = -balance
WHERE type::text IN ('credit', 'loan') AND balance > 0;

-- Starting point for existing accounts; balances already set by hand are kept.
UPDATE public.accounts a
SET balance = t.total
FROM (SELECT account_id, SUM(amount) AS total FROM public.transactions GROUP BY account_id) t
WHERE t.account_id = a.id
  AND a.balance = 0
  AND a.type::text NOT IN ('investment', 'broker');
