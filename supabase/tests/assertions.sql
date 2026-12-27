\set ON_ERROR_STOP on
INSERT INTO auth.users (id, email) VALUES ('00000000-0000-0000-0000-000000000001', 'a@example.com');
DO $$
DECLARE
  u UUID := '00000000-0000-0000-0000-000000000001';
  bank UUID; inv UUID; h UUID; n INT;
BEGIN
  ASSERT (SELECT count(*) FROM categories WHERE user_id = u) = 15, 'default categories seeded';

  INSERT INTO accounts (user_id, name, type, balance) VALUES (u, 'Bank', 'bank', 1000) RETURNING id INTO bank;
  INSERT INTO accounts (user_id, name, type) VALUES (u, 'Depot', 'investment') RETURNING id INTO inv;
  INSERT INTO transactions (account_id, amount, date) VALUES (bank, -40, '2026-01-01'), (inv, -500, '2026-01-01');
  ASSERT (SELECT balance FROM accounts WHERE id = bank) = 960, 'insert moves balance';
  ASSERT (SELECT balance FROM accounts WHERE id = inv) = 0, 'investment balance untouched';
  UPDATE transactions SET amount = -60 WHERE account_id = bank;
  ASSERT (SELECT balance FROM accounts WHERE id = bank) = 940, 'update moves balance';
  DELETE FROM transactions WHERE account_id = bank;
  ASSERT (SELECT balance FROM accounts WHERE id = bank) = 1000, 'delete restores balance';

  INSERT INTO investment_holdings (account_id, ticker, shares, asset_type) VALUES (inv, 'AAPL', 1, 'stock') RETURNING id INTO h;
  FOR n IN 1..2 LOOP
    INSERT INTO transactions (account_id, amount, date, source, holding_id, dividend_pay_date)
    VALUES (inv, 1, '2026-02-01', 'dividend_sync', h, '2026-02-01')
    ON CONFLICT (holding_id, dividend_pay_date) DO NOTHING;
  END LOOP;
  ASSERT (SELECT count(*) FROM transactions WHERE holding_id = h) = 1, 'dividend stored once';
END $$;

SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    INSERT INTO stock_data_cache (ticker, data_type, data, expires_at) VALUES ('X', 'quote', '{}', now());
    RAISE EXCEPTION 'cache write was allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM seed_default_categories('00000000-0000-0000-0000-000000000001');
    RAISE EXCEPTION 'seeding via RPC was allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  ASSERT consume_ai_quota(2) AND consume_ai_quota(2) AND NOT consume_ai_quota(2), 'AI quota stops at the limit';
END $$;
RESET ROLE;
SELECT 'all database assertions passed' AS result;
