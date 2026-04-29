# Subscription Paywall Design

**Date:** 2026-04-27
**Status:** Approved

## Overview

Trial + paid SaaS subscription gated by Stripe. Users get a 7-day free trial on signup, then must subscribe to continue using the app. Two pricing tiers via Stripe Checkout. Middleware enforces access control.

## Pricing

| Tier | Price | Features |
|------|-------|----------|
| Basic | €5/month | Transactions, budgets, goals, basic AI insights, accounts |
| Pro | €12/month | Everything in Basic + insurance management, advanced AI analysis, investment tracking |

7-day free trial on signup, full Pro feature access during trial.

## Architecture

### Data Layer

**New `subscriptions` table:**

```sql
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'trial',  -- 'trial' | 'basic' | 'pro'
  status TEXT NOT NULL DEFAULT 'trial', -- 'trial' | 'active' | 'past_due' | 'canceled' | 'expired'
  trial_ends_at TIMESTAMPTZ NOT NULL,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Auto-create subscription on user signup (7-day trial)
CREATE OR REPLACE FUNCTION handle_new_user() RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, email, display_name, currency, risk_profile, locale)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)), 'EUR', 'moderate', 'en');
  INSERT INTO subscriptions (user_id, trial_ends_at)
  VALUES (NEW.id, now() + interval '7 days');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**RLS on subscriptions:**

```sql
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own subscription" ON subscriptions FOR SELECT USING (user_id = auth.uid());
```

### Middleware Enforcement

Next.js middleware checks subscription status on all `/dashboard/*` routes:

1. Get user session (Supabase Auth)
2. Query `subscriptions` table for user
3. If `status = 'trial'` and `trial_ends_at > now()` → allow, treat as Pro
4. If `status = 'active'` → allow, apply plan-based feature gating
5. Otherwise → redirect to `/pricing`

Feature gating within dashboard: helper function `getSubscription()` returns `{ plan, status, trialActive }` used by page components to conditionally render Pro-only features.

### Stripe Integration

**Stripe Products & Prices** created in Stripe Dashboard:
- `financeos_basic_monthly` — €5/month recurring
- `financeos_pro_monthly` — €12/month recurring

**Checkout flow:**
1. User visits `/pricing` page
2. Clicks plan → `POST /api/checkout` creates Stripe Checkout Session
3. Redirects to Stripe hosted checkout
4. On success → redirect to `/dashboard?checkout=success`
5. On cancel → redirect to `/pricing?checkout=canceled`

**Webhook endpoint** (`POST /api/webhooks/stripe`):
- `checkout.session.completed` → create subscription record
- `customer.subscription.updated` → sync plan, status, period dates
- `customer.subscription.deleted` → set status to 'expired'
- `invoice.payment_failed` → set status to 'past_due'
- `customer.subscription.trial_will_end` → send reminder notification

**Customer Portal** (`/api/portal`):
- Creates Stripe Customer Portal session for plan changes, cancellations, invoice history
- Accessed from `/dashboard/settings`

### Pages & Components

**`/pricing`** — Marketing pricing page:
- Two plan cards (Basic, Pro)
- Feature comparison table
- "Start 7-day free trial" CTA → signup flow
- "Subscribe" buttons for logged-in users → Stripe Checkout
- Trial countdown if user is in trial

**`/dashboard/settings`** — Add billing section:
- Current plan display
- Trial status/countdown
- "Manage subscription" → Stripe Customer Portal
- "Upgrade" / "Change plan" buttons

**Feature gating in dashboard:**
- Insurance page: Pro only
- Investment page: Pro only
- Advanced AI insights: Pro only
- Basic transactions/budgets/goals: available on both plans

### Error States

| Scenario | Behavior |
|----------|----------|
| Trial expired, no subscription | Redirect to `/pricing` |
| Subscription past_due | Show banner, allow 7-day grace period, then redirect to pricing |
| Subscription canceled (period end) | Show banner with expiration date |
| Webhook fails | Log error, retry via Stripe (configured for 3 retries with backoff) |
| Payment failed | Stripe handles dunning emails, webhook updates status |

### Environment Variables

```
STRIPE_SECRET_KEY=sk_...
STRIPE_PUBLISHABLE_KEY=pk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
```

## Implementation Scope

1. Supabase migration (subscriptions table + trigger update)
2. Stripe setup utilities (create products/prices via script)
3. API routes (checkout, webhook, portal)
4. Middleware subscription check
5. Pricing page
6. Settings billing section
7. Feature gating helpers + dashboard integration
8. Trial expiration banner component
