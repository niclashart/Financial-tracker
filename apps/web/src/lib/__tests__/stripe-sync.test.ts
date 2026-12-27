import { describe, expect, it, vi } from 'vitest';
import type Stripe from 'stripe';
import type { SupabaseClient } from '@supabase/supabase-js';
import { prepareCheckout, subscriptionFields, syncSubscription } from '../stripe-sync';

const subscription = (status: string, extra: Record<string, unknown> = {}) =>
  ({
    id: 'sub_1',
    customer: 'cus_1',
    status,
    cancel_at_period_end: false,
    items: { data: [{ price: { id: 'price_pro' }, current_period_start: 1767225600, current_period_end: 1769904000 }] },
    ...extra,
  }) as unknown as Stripe.Subscription;

describe('subscriptionFields', () => {
  it('maps an active Pro subscription', () => {
    expect(subscriptionFields(subscription('active'), 'price_pro')).toMatchObject({
      status: 'active',
      plan: 'pro',
      stripe_customer_id: 'cus_1',
      stripe_subscription_id: 'sub_1',
      current_period_start: '2026-01-01T00:00:00.000Z',
      current_period_end: '2026-02-01T00:00:00.000Z',
    });
  });

  it('leaves the trial alone while the first payment is incomplete', () => {
    expect(subscriptionFields(subscription('incomplete'), 'price_pro')).toBeNull();
    expect(subscriptionFields(subscription('incomplete_expired'), 'price_pro')).toBeNull();
  });

  it('does not grant the unpaid period when dunning gives up', () => {
    expect(subscriptionFields(subscription('unpaid'), 'price_pro')?.status).toBe('expired');
    expect(
      subscriptionFields(subscription('canceled', { cancellation_details: { reason: 'payment_failed' } }), 'price_pro')?.status,
    ).toBe('expired');
  });

  it('keeps the paid period when the customer cancels', () => {
    expect(
      subscriptionFields(subscription('canceled', { cancellation_details: { reason: 'cancellation_requested' } }), 'price_pro')?.status,
    ).toBe('canceled');
  });
});

describe('syncSubscription', () => {
  it('fails when a paid subscription belongs to no known customer, so Stripe retries', async () => {
    const stripe = { subscriptions: { retrieve: async () => subscription('active') } } as unknown as Stripe;
    const query = { update: () => query, eq: () => query, or: () => query, select: async () => ({ data: [], error: null }) };
    const admin = { from: () => query } as unknown as SupabaseClient;
    await expect(syncSubscription(stripe, admin, 'sub_1')).rejects.toThrow('cus_1');
  });
});

describe('prepareCheckout', () => {
  const fakeStripe = (statuses: string[], openSessions: string[]) => {
    const expire = vi.fn(async () => ({}));
    const stripe = {
      subscriptions: { list: async () => ({ data: statuses.map((status) => subscription(status)) }) },
      checkout: { sessions: { list: async () => ({ data: openSessions.map((id) => ({ id })) }), expire } },
    } as unknown as Stripe;
    return { stripe, expire };
  };

  it.each(['active', 'trialing', 'past_due', 'unpaid'])('refuses a second subscription next to one that is %s', async (status) => {
    expect(await prepareCheckout(fakeStripe([status], []).stripe, 'cus_1')).toBe('already-subscribed');
  });

  it('closes checkouts left open in other tabs, so only one can be paid', async () => {
    const { stripe, expire } = fakeStripe(['incomplete'], ['cs_1', 'cs_2']);
    expect(await prepareCheckout(stripe, 'cus_1')).toBe('ready');
    expect(expire.mock.calls).toEqual([['cs_1'], ['cs_2']]);
  });
});
