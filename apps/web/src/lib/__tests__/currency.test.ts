import { describe, expect, it } from 'vitest';
import { createConverter, type StockQuote } from '@financeos/core';
import { convertCapitalGains, convertDividends, convertHoldings, convertQuote, convertTransactions } from '../currency';

const toEur = createConverter('EUR', { USD: 0.5, GBP: 1.2 });

describe('convertHoldings', () => {
  it('converts prices and cost and keeps holdings in the profile currency', () => {
    const { converted, skipped } = convertHoldings(
      [
        { ticker: 'AAPL', shares: '2', avg_cost_basis: '100', current_price: 200, currency: 'USD' },
        { ticker: 'VOD', shares: 1, avg_cost_basis: null, current_price: 100, currency: 'GBX' },
        { ticker: 'SAP', shares: 1, avg_cost_basis: 10, current_price: null, currency: null },
      ],
      toEur,
    );
    expect(converted.map((h) => [h.ticker, h.avg_cost_basis, h.current_price])).toEqual([
      ['AAPL', 50, 100],
      ['VOD', null, 1.2],
      ['SAP', 10, null],
    ]);
    expect(skipped).toBe(0);
  });

  it('leaves out holdings without a rate instead of mixing currencies', () => {
    const { converted, skipped } = convertHoldings(
      [{ avg_cost_basis: 5, current_price: 6, currency: 'JPY' }],
      toEur,
    );
    expect(converted).toEqual([]);
    expect(skipped).toBe(1);
  });
});

describe('convertTransactions', () => {
  it('uses the currency of the account', () => {
    const { converted, skipped } = convertTransactions(
      [
        { account_id: 'us', amount: '-10' },
        { account_id: 'de', amount: -3 },
        { account_id: 'jp', amount: -900 },
      ],
      [
        { id: 'us', currency: 'USD' },
        { id: 'de', currency: 'EUR' },
        { id: 'jp', currency: 'JPY' },
      ],
      toEur,
    );
    expect(converted.map((t) => t.amount)).toEqual([-5, -3]);
    expect(skipped).toBe(1);
  });
});

describe('convertQuote', () => {
  const quote = { ticker: 'AAPL', price: 200, change: -4, changePercent: -2, previousClose: 204, marketCap: null, eps: 6, volume: 1000, peRatio: 30, currency: 'USD' } as StockQuote;

  it('converts money and leaves ratios and volumes alone', () => {
    expect(convertQuote(quote, 'EUR', toEur)).toMatchObject({
      price: 100, change: -2, changePercent: -2, previousClose: 102, marketCap: null, eps: 3, volume: 1000, peRatio: 30, currency: 'EUR',
    });
  });

  it('converts only prices from pence, because Yahoo reports the other amounts in pounds', () => {
    const vodafone = { ...quote, price: 127, change: 1, previousClose: 126, marketCap: 29_000, eps: 2, dividendRate: 0.04, currency: 'GBp' };
    const converted = convertQuote(vodafone, 'GBP', createConverter('GBP', {}))!;
    expect(converted).toMatchObject({ marketCap: 29_000, eps: 2, dividendRate: 0.04, currency: 'GBP' });
    expect(converted.price).toBeCloseTo(1.27);
    expect(converted.previousClose).toBeCloseTo(1.26);
  });

  it('returns null without a rate', () => {
    expect(convertQuote({ ...quote, currency: 'JPY' }, 'EUR', toEur)).toBeNull();
  });
});

describe('convertDividends', () => {
  const dividends = {
    currentYield: 3.1,
    annualPayout: 0.04,
    payoutRatio: null,
    exDate: null,
    payDate: null,
    history: [{ date: '2026-06-01', amount: 2 }],
  };

  it('reads the payments of London shares as pence and the annual payout as pounds', () => {
    const result = convertDividends(dividends, 'GBp', toEur);
    expect(result?.annualPayout).toBeCloseTo(0.048);
    expect(result?.history[0].amount).toBeCloseTo(0.024);
    expect(result?.currentYield).toBe(3.1);
  });

  it('returns null without a rate', () => {
    expect(convertDividends(dividends, 'JPY', toEur)).toBeNull();
  });
});

describe('convertCapitalGains', () => {
  it('converts sales from the currency of their account', () => {
    const event = { sale_price: 20, cost_basis: '10', realized_gain: 100 };
    const { converted, skipped } = convertCapitalGains(
      [{ ...event, account_id: 'us' }, { ...event, account_id: null }, { ...event, account_id: 'jp' }],
      [{ id: 'us', currency: 'USD' }, { id: 'jp', currency: 'JPY' }],
      toEur,
    );
    expect(converted.map((e) => [e.sale_price, e.cost_basis, e.realized_gain])).toEqual([[10, 5, 50], [20, 10, 100]]);
    expect(skipped).toBe(1);
  });
});
