import { createClient } from '@/lib/supabase/server';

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
  const gracePeriod = sub.status === 'past_due';
  const canceledButActive = sub.status === 'canceled' && sub.current_period_end && new Date(sub.current_period_end) > new Date();

  const hasAccess = trialActive || activePaid || gracePeriod || canceledButActive;
  const effectivePlan = trialActive ? 'pro' : sub.plan;

  return {
    hasAccess,
    plan: effectivePlan,
    status: sub.status,
    trialActive,
    trialEndsAt: sub.trial_ends_at,
  };
}