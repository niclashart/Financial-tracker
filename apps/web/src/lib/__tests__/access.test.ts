import { describe, expect, it } from 'vitest';
import { canAccess, requiredAccess, resolveAccess, type SubscriptionRow } from '../access';

const now = new Date('2026-06-15T12:00:00Z');
const row = (overrides: Partial<SubscriptionRow>): SubscriptionRow => ({
  plan: 'basic',
  status: 'active',
  trial_ends_at: '2026-01-01T00:00:00Z',
  current_period_start: '2026-06-01T00:00:00Z',
  current_period_end: '2026-07-01T00:00:00Z',
  ...overrides,
});

describe('resolveAccess', () => {
  it('gives full Pro access during the trial and none afterwards', () => {
    expect(resolveAccess(row({ plan: 'trial', status: 'trial', trial_ends_at: '2026-06-16T00:00:00Z' }), now))
      .toMatchObject({ hasAccess: true, plan: 'pro', trialActive: true });
    expect(resolveAccess(row({ plan: 'trial', status: 'trial', trial_ends_at: '2026-06-15T00:00:00Z' }), now))
      .toMatchObject({ hasAccess: false, trialActive: false });
  });

  it('keeps access for 7 days after a failed renewal', () => {
    expect(resolveAccess(row({ status: 'past_due', current_period_start: '2026-06-09T00:00:00Z' }), now).hasAccess).toBe(true);
    expect(resolveAccess(row({ status: 'past_due', current_period_start: '2026-06-08T00:00:00Z' }), now).hasAccess).toBe(false);
  });

  it('keeps access after cancelling until the paid period ends', () => {
    expect(resolveAccess(row({ status: 'canceled' }), now).hasAccess).toBe(true);
    expect(resolveAccess(row({ status: 'canceled', current_period_end: '2026-06-14T00:00:00Z' }), now).hasAccess).toBe(false);
  });

  it('denies expired and missing subscriptions', () => {
    expect(resolveAccess(row({ status: 'expired' }), now).hasAccess).toBe(false);
    expect(resolveAccess(null, now).hasAccess).toBe(false);
  });
});

describe('requiredAccess', () => {
  it.each([
    ['/', 'public'],
    ['/auth/login', 'public'],
    ['/pricing', 'public'],
    ['/api/webhooks/stripe', 'public'],
    ['/settings', 'account'],
    ['/api/checkout/success', 'account'],
    ['/api/subscription', 'account'],
    ['/subscriptions', 'basic'],
    ['/dashboard', 'basic'],
    ['/api/transactions', 'basic'],
    ['/investments/AAPL', 'pro'],
    ['/insurance', 'pro'],
    ['/api/holdings', 'pro'],
    ['/api/analyze-policy', 'pro'],
    ['/pricing-internal', 'basic'],
  ] as const)('%s needs %s', (path, level) => expect(requiredAccess(path)).toBe(level));
});

describe('canAccess', () => {
  it('separates Basic from Pro', () => {
    const basic = resolveAccess(row({}), now);
    expect(canAccess(basic, 'basic')).toBe(true);
    expect(canAccess(basic, 'pro')).toBe(false);
    expect(canAccess(resolveAccess(row({ plan: 'pro' }), now), 'pro')).toBe(true);
    expect(canAccess(resolveAccess(null, now), 'account')).toBe(true);
  });
});
