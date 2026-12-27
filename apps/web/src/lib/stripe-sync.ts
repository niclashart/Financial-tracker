import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import type { Plan, SubscriptionStatus } from './access';

const toIso = (seconds?: number) => (seconds ? new Date(seconds * 1000).toISOString() : null);

function mapStatus(subscription: Stripe.Subscription): SubscriptionStatus | null {
  switch (subscription.status) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
      return 'past_due';
    case 'canceled':
      return subscription.cancellation_details?.reason === 'payment_failed' ? 'expired' : 'canceled';
    case 'incomplete':
    case 'incomplete_expired':
      return null; // never paid: a running trial must survive a declined card
    default:
      return 'expired';
  }
}

export function subscriptionFields(subscription: Stripe.Subscription, proPriceId: string | undefined) {
  const status = mapStatus(subscription);
  if (!status) return null;
  const item = subscription.items.data[0];
  const plan: Plan = item?.price.id === proPriceId ? 'pro' : 'basic';
  return {
    status,
    plan,
    stripe_customer_id: typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id,
    stripe_subscription_id: subscription.id,
    current_period_start: toIso(item?.current_period_start),
    current_period_end: toIso(item?.current_period_end),
    cancel_at_period_end: subscription.cancel_at_period_end,
  };
}

/**
 * Copies the current state from Stripe instead of trusting event payloads,
 * which can arrive late or out of order. Throws so that Stripe retries.
 */
export async function syncSubscription(stripe: Stripe, admin: SupabaseClient, subscriptionId: string): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const fields = subscriptionFields(subscription, process.env.STRIPE_PRO_PRICE_ID);
  if (!fields) return;

  let query = admin
    .from('subscriptions')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('stripe_customer_id', fields.stripe_customer_id);
  // The end of an old subscription must not overwrite a newer one.
  if (fields.status !== 'active') {
    query = query.or(`stripe_subscription_id.is.null,stripe_subscription_id.eq.${subscription.id}`);
  }

  const { data, error } = await query.select('id');
  if (error) throw new Error(`Subscription update failed: ${error.message}`);
  if (data.length === 0 && fields.status === 'active') {
    throw new Error(`No user for Stripe customer ${fields.stripe_customer_id}, who has a paid subscription`);
  }
}

/** Asks Stripe itself, because our copy lags behind while a checkout is being paid. */
export async function prepareCheckout(stripe: Stripe, customerId: string): Promise<'ready' | 'already-subscribed'> {
  const { data: subscriptions } = await stripe.subscriptions.list({ customer: customerId });
  if (subscriptions.some(({ status }) => !['incomplete', 'incomplete_expired', 'canceled'].includes(status))) {
    return 'already-subscribed';
  }
  const { data: open } = await stripe.checkout.sessions.list({ customer: customerId, status: 'open', limit: 100 });
  for (const session of open) await stripe.checkout.sessions.expire(session.id);
  return 'ready';
}
