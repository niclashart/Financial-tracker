export type Plan = 'trial' | 'basic' | 'pro';
export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'canceled' | 'expired';
export type AccessLevel = 'public' | 'account' | 'basic' | 'pro';

export interface SubscriptionRow {
  plan: Plan;
  status: SubscriptionStatus;
  trial_ends_at: string;
  current_period_start: string | null;
  current_period_end: string | null;
}

export interface SubscriptionCheck {
  hasAccess: boolean;
  plan: Plan;
  status: SubscriptionStatus;
  trialActive: boolean;
  trialEndsAt: string | null;
  /** Last moment of access for past_due and canceled subscriptions. */
  accessEndsAt: string | null;
}

const PAST_DUE_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export function resolveAccess(sub: SubscriptionRow | null, now = new Date()): SubscriptionCheck {
  if (!sub) {
    return { hasAccess: false, plan: 'trial', status: 'expired', trialActive: false, trialEndsAt: null, accessEndsAt: null };
  }

  const trialActive = sub.status === 'trial' && new Date(sub.trial_ends_at) > now;

  let accessEndsAt: string | null = null;
  if (sub.status === 'canceled') accessEndsAt = sub.current_period_end;
  // Stripe has already opened the new, unpaid period, so its start is when the payment failed.
  if (sub.status === 'past_due' && sub.current_period_start) {
    accessEndsAt = new Date(new Date(sub.current_period_start).getTime() + PAST_DUE_GRACE_MS).toISOString();
  }

  return {
    hasAccess: trialActive || sub.status === 'active' || (accessEndsAt !== null && new Date(accessEndsAt) > now),
    plan: trialActive ? 'pro' : sub.plan,
    status: sub.status,
    trialActive,
    trialEndsAt: sub.trial_ends_at,
    accessEndsAt,
  };
}

const ROUTES: [Exclude<AccessLevel, 'basic'>, string[]][] = [
  ['public', ['/auth', '/pricing', '/api/webhooks']],
  // Must stay reachable without a subscription, otherwise nobody could pay or cancel.
  ['account', ['/settings', '/api/checkout', '/api/portal', '/api/subscription']],
  [
    'pro',
    [
      '/investments',
      '/insurance',
      '/tax',
      '/api/holdings',
      '/api/broker',
      '/api/stock',
      '/api/dividend',
      '/api/dividends',
      '/api/market-sentiment',
      '/api/fear-greed',
      '/api/analyze-policy',
      '/api/insurance',
      '/api/tax',
    ],
  ],
];

export function requiredAccess(pathname: string): AccessLevel {
  if (pathname === '/') return 'public';
  for (const [level, prefixes] of ROUTES) {
    if (prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return level;
  }
  return 'basic';
}

export function canAccess(check: SubscriptionCheck, level: AccessLevel): boolean {
  if (level === 'public' || level === 'account') return true;
  return check.hasAccess && (level === 'basic' || check.plan === 'pro');
}
