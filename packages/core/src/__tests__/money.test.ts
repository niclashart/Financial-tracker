import { describe, expect, it } from 'vitest';
import { categorySpend, createConverter, normalizeQuoteCurrency, spendByCategory, summarizeCashFlow, trendSince } from '../money';

describe('summarizeCashFlow', () => {
  it('ignores buying and selling investments', () => {
    expect(
      summarizeCashFlow([
        { amount: 3000, category: 'Income' },
        { amount: -800, category: 'Housing' },
        { amount: -1500, category: 'Investment Buy' },
        { amount: 700, category: 'Investment Sell' },
        { amount: 12, category: 'Dividend' },
      ]),
    ).toEqual({ income: 3012, expenses: 800, cashFlow: 2212 });
  });
});

describe('categorySpend', () => {
  it('subtracts refunds and never goes below zero', () => {
    expect(categorySpend([{ amount: -100 }, { amount: 30 }])).toBe(70);
    expect(categorySpend([{ amount: 30 }])).toBe(0);
  });
});

describe('createConverter', () => {
  it('converts with the given rates', () => {
    const convert = createConverter('EUR', { USD: 0.5 });
    expect(convert(10, 'EUR')).toBe(10);
    expect(convert(10, 'USD')).toBe(5);
    expect(convert(10, null)).toBe(10);
  });

  it('returns null instead of pretending the rate is 1', () => {
    expect(createConverter('EUR', {})(10, 'USD')).toBeNull();
  });

  it('understands prices quoted in pence', () => {
    expect(normalizeQuoteCurrency('GBp')).toEqual({ currency: 'GBP', factor: 0.01 });
    expect(createConverter('EUR', { GBP: 1.2 })(250, 'GBX')).toBeCloseTo(3);
  });
});

describe('trendSince', () => {
  const points = [
    { date: '2026-05-01', netWorth: 50 },
    { date: '2026-05-30', netWorth: 100 },
    { date: '2026-06-28', netWorth: 109 },
    { date: '2026-06-30', netWorth: 110 },
  ];

  it('compares with the value 30 days ago, not the previous point', () => {
    expect(trendSince(points, 30)).toBeCloseTo(10);
  });

  it('has no trend without old enough data', () => {
    expect(trendSince(points.slice(2), 30)).toBeNull();
  });
});

describe('spendByCategory', () => {
  it('nets refunds within each category', () => {
    const spend = spendByCategory([
      { amount: -50, category: 'Groceries' },
      { amount: '20', category: 'Groceries' },
      { amount: -10, category: null },
      { amount: 5, category: 'Shopping' },
    ]);
    expect(Object.fromEntries(spend)).toEqual({ Groceries: 30, Other: 10, Shopping: 0 });
  });

  it('ignores money moved into investments', () => {
    expect(spendByCategory([{ amount: -500, category: 'Investment Buy' }]).size).toBe(0);
  });
});
