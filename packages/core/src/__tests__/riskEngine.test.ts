import { describe, expect, it } from 'vitest';
import { getTotalLiabilities } from '../riskEngine';
import type { Account } from '../types';

const account = (type: Account['type'], balance: number) => ({ type, balance, is_active: true }) as Account;

describe('getTotalLiabilities', () => {
  it('adds up what is owed on credit cards and loans', () => {
    expect(getTotalLiabilities([account('credit', -500), account('loan', -1000), account('bank', -50)])).toBe(1500);
  });

  it('does not count an overpaid credit card as debt', () => {
    expect(getTotalLiabilities([account('credit', 80)])).toBe(0);
  });
});
