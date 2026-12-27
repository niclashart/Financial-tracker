import { describe, it, expect } from 'vitest';
import { detectCurrentRecurring, detectRecurring, groupByVendor } from '../recurringDetection';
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

  it('ignores regular income such as a salary', () => {
    const txs = [
      makeTx({ vendor: 'Employer', amount: 3000, date: '2026-01-31' }),
      makeTx({ vendor: 'Employer', amount: 3000, date: '2026-02-28' }),
      makeTx({ vendor: 'Employer', amount: 3000, date: '2026-03-31' }),
    ];
    expect(detectRecurring(txs)).toHaveLength(0);
  });

  it('keeps the due date inside the month for payments on the 31st', () => {
    const txs = [
      makeTx({ vendor: 'Gym', amount: -30, date: '2025-12-31' }),
      makeTx({ vendor: 'Gym', amount: -30, date: '2026-01-31' }),
    ];
    expect(detectRecurring(txs)[0].next_due_date).toBe('2026-02-28');
  });
});

describe('detectCurrentRecurring', () => {
  const today = new Date('2026-12-26T00:00:00Z');
  const vendors = (txs: Transaction[]) => detectCurrentRecurring(txs, today).map((item) => item.vendor_name);

  it('finds yearly payments long after the last one', () => {
    expect(vendors([
      makeTx({ vendor: 'Insurer', amount: -200, date: '2025-06-01' }),
      makeTx({ vendor: 'Insurer', amount: -200, date: '2026-06-01' }),
    ])).toEqual(['Insurer']);
  });

  it('ignores price changes older than a year for monthly payments', () => {
    const old = [-8, -9].map((amount, i) => makeTx({ vendor: 'Music', amount, date: `2025-0${i + 1}-10` }));
    const recent = ['2026-10-10', '2026-11-10', '2026-12-10'].map((date) => makeTx({ vendor: 'Music', amount: -10, date }));
    expect(detectCurrentRecurring([...old, ...recent], today)).toMatchObject([{ vendor_name: 'Music', period: 'monthly' }]);
  });

  it('leaves out yearly payments that have stopped', () => {
    expect(vendors([
      makeTx({ vendor: 'Gone', amount: -50, date: '2024-11-01' }),
      makeTx({ vendor: 'Gone', amount: -50, date: '2025-10-15' }),
    ])).toEqual([]);
  });
});
