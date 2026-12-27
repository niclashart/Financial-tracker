import { describe, expect, it } from 'vitest';
import { estimateToReplace, isReportedByBroker, planDividends } from '../dividend-plan';

const history = [
  { date: '2026-01-10', amount: 0.5 },
  { date: '2026-04-10', amount: 0.5 },
  { date: '2026-07-10', amount: 0.5 },
];
const holding = { ticker: 'KO', shares: 15, purchase_date: '2026-02-01', broker: null };

describe('planDividends', () => {
  it('books only dividends after the purchase and up to today', () => {
    expect(planDividends(holding, history, [], '2026-05-01')).toEqual([{ date: '2026-04-10', perShare: 0.5, shares: 15 }]);
  });

  it('uses the number of shares held on that date', () => {
    const trades = [{ date: '2026-05-01', description: 'Buy 5x KO' }, { date: '2026-05-01', description: 'Buy 3x PEP' }];
    expect(planDividends(holding, history, trades, '2026-08-01').map((d) => d.shares)).toEqual([10, 15]);
  });

  it('leaves broker holdings and holdings without purchase date alone', () => {
    expect(planDividends({ ...holding, broker: 'trading212' }, history, [], '2026-08-01')).toEqual([]);
    expect(planDividends({ ...holding, purchase_date: null }, history, [], '2026-08-01')).toEqual([]);
  });
});

describe('broker dividends', () => {
  it('knows which holdings the broker already reports dividends for', () => {
    const imported = [{ broker: 'trading212', description: 'Dividend VOD' }, { broker: null, description: 'Dividend KO' }];
    expect(isReportedByBroker('VOD.L', imported)).toBe(true);
    expect(isReportedByBroker('KO', imported)).toBe(false);
  });

  it('replaces the estimate of the same payout, not the one from the previous quarter', () => {
    const estimates = [
      { id: 'old', vendor: 'KO', date: '2026-03-13' },
      { id: 'same', vendor: 'KO', date: '2026-06-15' },
      { id: 'other', vendor: 'PEP', date: '2026-06-20' },
    ];
    expect(estimateToReplace('KO', '2026-07-01', estimates)?.id).toBe('same');
    expect(estimateToReplace('KO', '2026-06-01', [estimates[1]])).toBeUndefined();
  });
});
