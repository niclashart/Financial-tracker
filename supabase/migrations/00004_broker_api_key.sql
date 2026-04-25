-- Store encrypted broker API keys
ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS broker_api_key_encrypted TEXT;
