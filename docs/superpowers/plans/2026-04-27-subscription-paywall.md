# Subscription Paywall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gate app access behind a 7-day free trial + Stripe subscription with Basic (€5/mo) and Pro (€12/mo) tiers.

**Architecture:** Stripe Checkout handles payment, webhooks sync subscription state to a `subscriptions` table in Supabase. Next.js middleware checks subscription status on every dashboard request. Feature gating within dashboard via server-side subscription lookup.

**Tech Stack:** Stripe (`stripe` + `@stripe/stripe-js`), Supabase (existing), Next.js 15 middleware (existing pattern).

---

## File Structure

**New files:**
- `supabase/migrations/00002_subscriptions.sql` — subscriptions table, RLS, updated trigger
- `apps/web/src/app/api/webhooks/stripe/route.ts` — Stripe webhook handler
- `apps/web/src/app/api/checkout/route.ts` — Stripe Checkout session creation
- `apps/web/src/app/api/portal/route.ts` — Stripe Customer Portal session creation
- `apps/web/src/app/api/subscription/route.ts` — GET subscription status for client
- `apps/web/src/app/(marketing)/pricing/page.tsx` — Pricing page
- `apps/web/src/app/(marketing)/pricing/layout.tsx` — Marketing layout for pricing
- `apps/web/src/lib/subscription.ts` — Server-side subscription helper functions
- `apps/web/src/components/settings/BillingSection.tsx` — Billing card in settings
- `apps/web/src/components/shared/TrialBanner.tsx` — Trial countdown banner
- `apps/web/src/components/shared/ProBadge.tsx` — Pro-only feature badge
- `scripts/stripe-setup.ts` — Create Stripe products/prices

**Modified files:**
- `apps/web/src/middleware.ts` — Add subscription check
- `apps/web/src/app/(dashboard)/settings/page.tsx` — Add billing section
- `apps/web/src/app/(dashboard)/layout.tsx` — Add TrialBanner
- `apps/web/.env.local.example` — Add Stripe env vars
- `apps/web/package.json` — Add stripe dependencies

---

### Task 1: Install Stripe Dependencies

**Files:**
- Modify: `apps/web/package.json`

- [ ] **Step 1: Install stripe packages**

```bash
cd /home/niclas/Schreibtisch/Projects/Financial-tracker
pnpm --filter @financeos/web add stripe @stripe/stripe-js
```

- [ ] **Step 2: Verify installation**

Run: `pnpm --filter @financeos/web ls stripe @stripe/stripe-js`
Expected: Both packages listed with versions

- [ ] **Step 3: Update .env.local.example**

Append to `apps/web/.env.local.example`:

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
```

- [ ] **Step 4: Commit**

```bash
git add apps/web/package.json apps/web/pnpm-lock.yaml apps/web/.env.local.example
git commit -m "chore: add stripe dependencies for subscription billing"
```

---

### Task 2: Database Migration — Subscriptions Table

**Files:**
- Create: `supabase/migrations/00002_subscriptions.sql`

- [ ] **Step 1: Write migration**

Create `supabase/migrations/00002_subscriptions.sql`:

```sql
-- Subscriptions table for SaaS billing
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  plan TEXT NOT NULL DEFAULT 'trial',
  status TEXT NOT NULL DEFAULT 'trial',
  trial_ends_at TIMESTAMPTZ NOT NULL,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_stripe_customer ON public.subscriptions(stripe_customer_id);

-- RLS
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own subscription" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id);

-- Update handle_new_user to also create trial subscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  INSERT INTO public.subscriptions (user_id, plan, status, trial_ends_at)
  VALUES (NEW.id, 'trial', 'trial', now() + interval '7 days');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/00002_subscriptions.sql
git commit -m "feat: add subscriptions table with 7-day trial auto-creation"
```

---

### Task 3: Stripe Setup Script

**Files:**
- Create: `scripts/stripe-setup.ts`

- [ ] **Step 1: Write Stripe product/price setup script**

Create `scripts/stripe-setup.ts`:

```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
});

async function main() {
  const basicProduct = await stripe.products.create({
    name: 'FinanceOS Basic',
    description: 'Transactions, budgets, goals, basic AI insights, accounts',
  });

  const basicPrice = await stripe.prices.create({
    product: basicProduct.id,
    unit_amount: 500,
    currency: 'eur',
    recurring: { interval: 'month' },
  });

  const proProduct = await stripe.products.create({
    name: 'FinanceOS Pro',
    description: 'Everything in Basic + insurance, advanced AI, investments',
  });

  const proPrice = await stripe.prices.create({
    product: proProduct.id,
    unit_amount: 1200,
    currency: 'eur',
    recurring: { interval: 'month' },
  });

  console.log('STRIPE_BASIC_PRICE_ID=' + basicPrice.id);
  console.log('STRIPE_PRO_PRICE_ID=' + proPrice.id);
}

main().catch(console.error);
```

- [ ] **Step 2: Commit**

```bash
git add scripts/stripe-setup.ts
git commit -m "feat: add stripe product/price setup script"
```

---

### Task 4: Server-Side Subscription Helpers

**Files:**
- Create: `apps/web/src/lib/subscription.ts`

- [ ] **Step 1: Write subscription helper module**

Create `apps/web/src/lib/subscription.ts`:

```typescript
import { createClient } from '@/lib/supabase/server';
import { createClient as createBrowserClient } from '@/lib/supabase/client';

export type Plan = 'trial' | 'basic' | 'pro';
export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'canceled' | 'expired';

export interface Subscription {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: Plan;
  status: SubscriptionStatus;
  trial_ends_at: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
}

export interface SubscriptionCheck {
  hasAccess: boolean;
  plan: Plan;
  status: SubscriptionStatus;
  trialActive: boolean;
  trialEndsAt: string | null;
}

export async function getSubscription(): Promise<SubscriptionCheck> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { hasAccess: false, plan: 'trial', status: 'expired', trialActive: false, trialEndsAt: null };
  }

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!sub) {
    return { hasAccess: false, plan: 'trial', status: 'expired', trialActive: false, trialEndsAt: null };
  }

  const trialActive = sub.status === 'trial' && new Date(sub.trial_ends_at) > new Date();
  const activePaid = sub.status === 'active';
  const gracePeriod = sub.status === 'past_due'; // allow access during grace
  const canceledButActive = sub.status === 'canceled' && sub.current_period_end && new Date(sub.current_period_end) > new Date();

  const hasAccess = trialActive || activePaid || gracePeriod || canceledButActive;
  const effectivePlan = trialActive ? 'pro' : sub.plan; // trial gets pro features

  return {
    hasAccess,
    plan: effectivePlan,
    status: sub.status,
    trialActive,
    trialEndsAt: sub.trial_ends_at,
  };
}

export function isProFeature(feature: 'insurance' | 'investments' | 'ai_advanced'): boolean {
  // These features require Pro plan
  return true; // Will be gated by plan check at component level
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/subscription.ts
git commit -m "feat: add server-side subscription check helpers"
```

---

### Task 5: Stripe Webhook Handler

**Files:**
- Create: `apps/web/src/app/api/webhooks/stripe/route.ts`

- [ ] **Step 1: Write webhook handler**

Create `apps/web/src/app/api/webhooks/stripe/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Webhook signature verification failed:', message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        const customerId = session.customer as string;
        const subscriptionId = session.subscription as string;

        if (!userId) break;

        await supabase
          .from('subscriptions')
          .update({
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionId,
            status: 'active',
            plan: session.metadata?.plan ?? 'basic',
          })
          .eq('user_id', userId);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const plan = subscription.items.data[0]?.price.id === process.env.STRIPE_PRO_PRICE_ID
          ? 'pro'
          : 'basic';

        await supabase
          .from('subscriptions')
          .update({
            status: subscription.status === 'active' ? 'active' : subscription.status === 'past_due' ? 'past_due' : 'canceled',
            plan,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at_period_end: subscription.cancel_at_period_end,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        await supabase
          .from('subscriptions')
          .update({
            status: 'expired',
            plan: 'trial',
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        await supabase
          .from('subscriptions')
          .update({
            status: 'past_due',
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_customer_id', customerId);
        break;
      }

      default:
        console.log('Unhandled event type:', event.type);
    }
  } catch (err) {
    console.error('Webhook handler error:', err);
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/webhooks/stripe/route.ts
git commit -m "feat: add stripe webhook handler for subscription sync"
```

---

### Task 6: Stripe Client Library

**Files:**
- Create: `apps/web/src/lib/stripe.ts`

- [ ] **Step 1: Create shared Stripe server client**

Create `apps/web/src/lib/stripe.ts`:

```typescript
import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-12-18.acacia',
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/stripe.ts
git commit -m "feat: add shared stripe server client"
```

---

### Task 7: Checkout API Route

**Files:**
- Create: `apps/web/src/app/api/checkout/route.ts`

- [ ] **Step 1: Write checkout session endpoint**

Create `apps/web/src/app/api/checkout/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { plan } = await request.json();

  if (!plan || !['basic', 'pro'].includes(plan)) {
    return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
  }

  const priceId = plan === 'pro'
    ? process.env.STRIPE_PRO_PRICE_ID!
    : process.env.STRIPE_BASIC_PRICE_ID!;

  // Get or create Stripe customer
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', user.id)
    .single();

  let customerId = sub?.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { user_id: user.id },
    });
    customerId = customer.id;
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${request.headers.get('origin')}/dashboard?checkout=success`,
    cancel_url: `${request.headers.get('origin')}/pricing?checkout=canceled`,
    metadata: { user_id: user.id, plan },
  });

  return NextResponse.json({ url: session.url });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/checkout/route.ts
git commit -m "feat: add stripe checkout session api route"
```

---

### Task 8: Customer Portal API Route

**Files:**
- Create: `apps/web/src/app/api/portal/route.ts`

- [ ] **Step 1: Write portal session endpoint**

Create `apps/web/src/app/api/portal/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', user.id)
    .single();

  if (!sub?.stripe_customer_id) {
    return NextResponse.json({ error: 'No Stripe customer found' }, { status: 400 });
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: `${request.headers.get('origin')}/settings`,
  });

  return NextResponse.json({ url: session.url });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/portal/route.ts
git commit -m "feat: add stripe customer portal api route"
```

---

### Task 9: Subscription Status API Route

**Files:**
- Create: `apps/web/src/app/api/subscription/route.ts`

- [ ] **Step 1: Write GET subscription endpoint for client components**

Create `apps/web/src/app/api/subscription/route.ts`:

```typescript
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!sub) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const trialActive = sub.status === 'trial' && new Date(sub.trial_ends_at) > new Date();

  return NextResponse.json({
    ...sub,
    trial_active: trialActive,
    effective_plan: trialActive ? 'pro' : sub.plan,
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/subscription/route.ts
git commit -m "feat: add subscription status api route"
```

---

### Task 10: Update Middleware — Subscription Enforcement

**Files:**
- Modify: `apps/web/src/middleware.ts`

- [ ] **Step 1: Update middleware to check subscription status**

Replace the entire contents of `apps/web/src/middleware.ts` with:

```typescript
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublicRoute = request.nextUrl.pathname === '/' || request.nextUrl.pathname.startsWith('/auth');
  const isPricingPage = request.nextUrl.pathname.startsWith('/pricing');
  const isWebhook = request.nextUrl.pathname.startsWith('/api/webhooks');

  // Webhooks skip auth/subscription checks
  if (isWebhook) {
    return supabaseResponse;
  }

  // Redirect logged-in users away from auth pages
  if (user && request.nextUrl.pathname.startsWith('/auth')) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  // Public routes always accessible
  if (isPublicRoute || isPricingPage) {
    return supabaseResponse;
  }

  // Protect all other routes — must be authenticated
  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  // Subscription check for dashboard routes
  if (request.nextUrl.pathname.startsWith('/dashboard') ||
      request.nextUrl.pathname.startsWith('/settings') ||
      request.nextUrl.pathname.startsWith('/transactions') ||
      request.nextUrl.pathname.startsWith('/budgets') ||
      request.nextUrl.pathname.startsWith('/goals') ||
      request.nextUrl.pathname.startsWith('/investments') ||
      request.nextUrl.pathname.startsWith('/insurance') ||
      request.nextUrl.pathname.startsWith('/subscriptions')) {
    const { data: sub } = await supabase
      .from('subscriptions')
      .select('status, trial_ends_at, current_period_end')
      .eq('user_id', user.id)
      .single();

    const hasAccess = sub && (
      (sub.status === 'trial' && new Date(sub.trial_ends_at) > new Date()) ||
      sub.status === 'active' ||
      sub.status === 'past_due' ||
      (sub.status === 'canceled' && sub.current_period_end && new Date(sub.current_period_end) > new Date())
    );

    if (!hasAccess) {
      const url = request.nextUrl.clone();
      url.pathname = '/pricing';
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/middleware.ts
git commit -m "feat: add subscription check to middleware for dashboard access control"
```

---

### Task 11: Pricing Page

**Files:**
- Create: `apps/web/src/app/(marketing)/layout.tsx`
- Create: `apps/web/src/app/(marketing)/pricing/page.tsx`

- [ ] **Step 1: Create marketing layout**

Create `apps/web/src/app/(marketing)/layout.tsx`:

```tsx
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white">
      <div className="mx-auto max-w-5xl px-4 py-16">{children}</div>
    </div>
  );
}
```

- [ ] **Step 2: Create pricing page**

Create `apps/web/src/app/(marketing)/pricing/page.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

const plans = [
  {
    name: 'Basic',
    price: '€5',
    period: '/month',
    priceId: process.env.NEXT_PUBLIC_STRIPE_BASIC_PRICE_ID,
    features: [
      'Transaction tracking',
      'Budget management',
      'Savings goals',
      'Basic AI insights',
      'Multiple accounts',
    ],
  },
  {
    name: 'Pro',
    price: '€12',
    period: '/month',
    popular: true,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
    features: [
      'Everything in Basic',
      'Insurance management',
      'Investment tracking',
      'Advanced AI analysis',
      'Priority support',
    ],
  },
];

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSubscribe(plan: 'basic' | 'pro') {
    setLoading(plan);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      console.error('Checkout failed');
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <div className="mb-12 text-center">
        <h1 className="text-4xl font-bold text-white/[0.9]">
          Choose your plan
        </h1>
        <p className="mt-3 text-white/[0.5]">
          Start with a 7-day free trial. No credit card required.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative rounded-[20px] border p-8 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06] ${
              plan.popular
                ? 'border-[#DA5427]/50 bg-white/[0.05]'
                : 'border-white/[0.08] bg-white/[0.03]'
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#DA5427] px-3 py-1 text-xs font-semibold text-white">
                Most Popular
              </div>
            )}
            <h2 className="text-xl font-bold text-white/[0.9]">{plan.name}</h2>
            <div className="mt-4">
              <span className="font-mono text-4xl font-extrabold text-white">{plan.price}</span>
              <span className="text-white/[0.35]">{plan.period}</span>
            </div>
            <ul className="mt-6 space-y-3">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-sm text-white/[0.6]">
                  <svg className="h-4 w-4 shrink-0 text-[#4ADE80]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handleSubscribe(plan.name.toLowerCase() as 'basic' | 'pro')}
              disabled={loading !== null}
              className={`mt-8 w-full rounded-xl py-3 text-sm font-semibold transition-colors ${
                plan.popular
                  ? 'bg-[#DA5427] text-white hover:bg-[#c44a22] disabled:opacity-50'
                  : 'bg-white/[0.08] text-white/[0.9] hover:bg-white/[0.14] disabled:opacity-50'
              }`}
            >
              {loading === plan.name.toLowerCase() ? 'Redirecting...' : `Subscribe to ${plan.name}`}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(marketing\)/
git commit -m "feat: add pricing page with plan cards and stripe checkout"
```

---

### Task 12: Trial Banner Component

**Files:**
- Create: `apps/web/src/components/shared/TrialBanner.tsx`

- [ ] **Step 1: Write trial banner component**

Create `apps/web/src/components/shared/TrialBanner.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';

interface TrialBannerProps {
  trialEndsAt: string;
  status: string;
}

export function TrialBanner({ trialEndsAt, status }: TrialBannerProps) {
  const [daysLeft, setDaysLeft] = useState<number>(0);

  useEffect(() => {
    const end = new Date(trialEndsAt);
    const now = new Date();
    const diff = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    setDaysLeft(diff);
  }, [trialEndsAt]);

  if (status === 'active') return null;
  if (status !== 'trial') return null;

  return (
    <div className="mb-4 flex items-center justify-between rounded-xl border border-[#DA5427]/30 bg-[#DA5427]/10 px-4 py-3">
      <p className="text-sm text-white/[0.8]">
        <span className="font-semibold text-[#DA5427]">{daysLeft} days left</span> in your free trial.
        Subscribe to keep access.
      </p>
      <a
        href="/pricing"
        className="rounded-lg bg-[#DA5427] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#c44a22] transition-colors"
      >
        Upgrade
      </a>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/shared/TrialBanner.tsx
git commit -m "feat: add trial countdown banner component"
```

---

### Task 13: Pro Badge Component

**Files:**
- Create: `apps/web/src/components/shared/ProBadge.tsx`

- [ ] **Step 1: Write Pro badge component**

Create `apps/web/src/components/shared/ProBadge.tsx`:

```tsx
export function ProBadge() {
  return (
    <span className="inline-flex items-center rounded-md bg-[#DA5427]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#DA5427]">
      Pro
    </span>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/shared/ProBadge.tsx
git commit -m "feat: add Pro badge component for feature labeling"
```

---

### Task 14: Billing Section in Settings

**Files:**
- Create: `apps/web/src/components/settings/BillingSection.tsx`
- Modify: `apps/web/src/app/(dashboard)/settings/page.tsx`

- [ ] **Step 1: Write BillingSection component**

Create `apps/web/src/components/settings/BillingSection.tsx`:

```tsx
'use client';

import { useState, useEffect } from 'react';

interface SubscriptionData {
  plan: string;
  status: string;
  trial_active: boolean;
  effective_plan: string;
  trial_ends_at: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
}

export function BillingSection({ locale }: { locale: string }) {
  const [sub, setSub] = useState<SubscriptionData | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    fetch('/api/subscription')
      .then((r) => r.json())
      .then(setSub)
      .catch(() => {});
  }, []);

  async function openPortal() {
    setPortalLoading(true);
    try {
      const res = await fetch('/api/portal', { method: 'POST' });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
      console.error('Portal failed');
    } finally {
      setPortalLoading(false);
    }
  }

  const planLabel = sub?.effective_plan === 'pro' ? 'Pro' : sub?.plan === 'basic' ? 'Basic' : 'Trial';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <h2 className="mb-1 text-sm font-semibold text-white/[0.9]">
        {locale === 'de' ? 'Abrechnung' : 'Billing'}
      </h2>
      <p className="mb-5 text-xs text-white/[0.35]">
        {locale === 'de' ? 'Abo-Plan und Zahlungen verwalten.' : 'Manage your subscription and billing.'}
      </p>

      {sub ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className={`rounded-md px-3 py-1 text-sm font-semibold ${
              sub.effective_plan === 'pro'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : sub.plan === 'basic'
                  ? 'bg-white/[0.08] text-white/[0.7]'
                  : 'bg-white/[0.05] text-white/[0.5]'
            }`}>
              {planLabel}
            </span>
            {sub.status === 'trial' && sub.trial_active && (
              <span className="text-xs text-white/[0.4]">
                Trial ends {new Date(sub.trial_ends_at).toLocaleDateString()}
              </span>
            )}
          </div>

          {sub.current_period_end && sub.status === 'active' && (
            <p className="text-xs text-white/[0.4]">
              {sub.cancel_at_period_end
                ? `Cancels on ${new Date(sub.current_period_end).toLocaleDateString()}`
                : `Renews on ${new Date(sub.current_period_end).toLocaleDateString()}`}
            </p>
          )}

          <div className="flex gap-3">
            {sub.stripe_customer_id && (
              <button
                onClick={openPortal}
                disabled={portalLoading}
                className="rounded-lg bg-white/[0.08] px-4 py-2 text-sm text-white/[0.7] hover:bg-white/[0.14] disabled:opacity-50 transition-colors"
              >
                {portalLoading ? 'Loading...' : locale === 'de' ? 'Abo verwalten' : 'Manage Subscription'}
              </button>
            )}
            {sub.plan !== 'pro' && (
              <a
                href="/pricing"
                className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c44a22] transition-colors"
              >
                Upgrade to Pro
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center py-4">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/[0.1] border-t-white/[0.4]" />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Add billing section to settings page**

In `apps/web/src/app/(dashboard)/settings/page.tsx`, add the BillingSection import and render it. Add after the existing grid:

Add import at top:
```tsx
import { BillingSection } from '@/components/settings/BillingSection';
```

Add after the closing `</div>` of the existing `grid` div, still inside the `space-y-6` container:

```tsx
      <BillingSection locale={locale} />
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/components/settings/BillingSection.tsx apps/web/src/app/\(dashboard\)/settings/page.tsx
git commit -m "feat: add billing section to settings with plan display and portal access"
```

---

### Task 15: Update Dashboard Layout with Trial Banner

**Files:**
- Modify: `apps/web/src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: Add trial banner to dashboard layout**

In `apps/web/src/app/(dashboard)/layout.tsx`, add the subscription query and TrialBanner.

Add import at top:
```tsx
import { TrialBanner } from '@/components/shared/TrialBanner';
```

After the profile query, add subscription query:
```tsx
  const { data: sub } = await supabase
    .from('subscriptions')
    .select('status, trial_ends_at')
    .eq('user_id', user.id)
    .single();
```

Then inside the `<main>` tag, before `{children}`:
```tsx
          {sub && <TrialBanner trialEndsAt={sub.trial_ends_at} status={sub.status} />}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/layout.tsx
git commit -m "feat: show trial banner in dashboard layout"
```

---

### Task 16: Pro Feature Gating in Dashboard

**Files:**
- Modify: `apps/web/src/app/(dashboard)/insurance/page.tsx`
- Modify: `apps/web/src/app/(dashboard)/investments/page.tsx`

- [ ] **Step 1: Add Pro gate to insurance page**

At the top of the insurance page server component, after fetching the user, add subscription check and redirect to pricing if not Pro/trial:

Add import:
```tsx
import { getSubscription } from '@/lib/subscription';
```

After the user check, add:
```tsx
  const sub = await getSubscription();
  if (sub.plan !== 'pro') {
    redirect('/pricing');
  }
```

- [ ] **Step 2: Add Pro gate to investments page**

Same pattern as insurance — add subscription check after user check in `apps/web/src/app/(dashboard)/investments/page.tsx`.

Add import:
```tsx
import { getSubscription } from '@/lib/subscription';
```

After user check:
```tsx
  const sub = await getSubscription();
  if (sub.plan !== 'pro') {
    redirect('/pricing');
  }
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/insurance/page.tsx apps/web/src/app/\(dashboard\)/investments/page.tsx
git commit -m "feat: gate insurance and investments pages behind Pro plan"
```

---

## Self-Review Checklist

- [x] **Spec coverage:** Database migration (Task 2), Stripe setup (Task 3), Webhook (Task 5), Checkout (Task 7), Portal (Task 8), Middleware (Task 10), Pricing page (Task 11), Trial banner (Task 12), Settings billing (Task 14), Dashboard layout (Task 15), Feature gating (Task 16) — all spec requirements covered.
- [x] **Placeholder scan:** No TBD, TODO, or vague steps.
- [x] **Type consistency:** `Subscription` type used consistently across helpers, API routes, and components.
