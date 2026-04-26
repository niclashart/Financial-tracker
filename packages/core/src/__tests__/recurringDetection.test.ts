import { describe, it, expect } from 'vitest';
import { detectRecurring, groupByVendor } from '../recurringDetection';
import type { Transaction } from '../types';

const makeTx = (overrides: Partial<Transaction> & { vendor: string; amount: number; date: string }): Transaction => ({
  id: Math.random().toString(36),
  account_id: 'acc-1',
  amount: overrides.amount,
  category: overrides.category ?? null,
  vendor: overrides.vendor,
  description: null,
  date: overrides.date,
  is_recurring: false,
  source: 'manual',
  created_at: overrides.date,
});

describe('groupByVendor', () => {
  it('groups transactions by normalized vendor name', () => {
    const txs = [
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-01-15' }),
      makeTx({ vendor: 'NETFLIX.COM', amount: -15.99, date: '2026-02-15' }),
      makeTx({ vendor: 'Spotify', amount: -9.99, date: '2026-01-10' }),
    ];
    const groups = groupByVendor(txs);
    expect(groups.size).toBe(2);
  });
});

describe('detectRecurring', () => {
  it('detects monthly subscription', () => {
    const txs = [
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-01-15' }),
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-02-15' }),
      makeTx({ vendor: 'Netflix', amount: -15.99, date: '2026-03-15' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(1);
    expect(results[0].vendor_name).toBe('Netflix');
    expect(results[0].period).toBe('monthly');
    expect(results[0].amount).toBe(15.99);
  });

  it('ignores single transactions', () => {
    const txs = [
      makeTx({ vendor: 'OneOff Store', amount: -45.00, date: '2026-01-15' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(0);
  });

  it('detects yearly payment', () => {
    const txs = [
      makeTx({ vendor: 'Amazon Prime', amount: -119.00, date: '2025-04-01' }),
      makeTx({ vendor: 'Amazon Prime', amount: -119.00, date: '2026-04-01' }),
    ];
    const results = detectRecurring(txs);
    expect(results).toHaveLength(1);
    expect(results[0].period).toBe('yearly');
  });
});
