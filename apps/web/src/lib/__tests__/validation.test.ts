import { describe, expect, it } from 'vitest';
import {
  AccountCreate, CategoryUpdate, DividendRecord, GoalUpdate, PositionRecord, HoldingCreate, HoldingUpdate, TransactionCreate, parseBody,
} from '@/lib/validation';

const id = '3f0e8a52-6c1d-4b7e-9a53-0d5f1c2b7a10';
const request = (body: string) => new Request('http://localhost/api', { method: 'POST', body });

describe('parseBody', () => {
  it('returns the parsed data', async () => {
    const result = await parseBody(request(JSON.stringify({ id, current_amount: 5 })), GoalUpdate);
    expect(result).toEqual({ data: { id, current_amount: 5 } });
  });

  it('answers 400 for malformed JSON and names the invalid field', async () => {
    const malformed = await parseBody(request('{'), GoalUpdate);
    expect(malformed.response?.status).toBe(400);
    const invalid = await parseBody(request(JSON.stringify({ id, target_amount: -1 })), GoalUpdate);
    expect(invalid.response?.status).toBe(400);
    expect((await invalid.response!.json()).error).toContain('target_amount');
  });
});

describe('schemas', () => {
  it('drops fields a client must not set', () => {
    expect(GoalUpdate.parse({ id, name: 'Auto', user_id: 'x', created_at: 'y' })).toEqual({ id, name: 'Auto' });
    expect(HoldingUpdate.parse({ id, shares: 2, account_id: 'x', broker: 'y' })).toEqual({ id, shares: 2 });
    expect(CategoryUpdate.parse({ id, icon: '🚗', is_system: false })).toEqual({ id, icon: '🚗' });
  });

  it('accepts the strings sent by the holding form, where empty means unknown', () => {
    const holding = HoldingCreate.parse({
      account_id: id, ticker: ' aapl ', shares: '1.5', avg_cost_basis: '', current_price: '190.2',
      asset_type: 'stock', purchase_date: '', notes: '',
    });
    expect(holding).toMatchObject({ ticker: 'AAPL', shares: 1.5, avg_cost_basis: null, current_price: 190.2, purchase_date: null });
  });

  it('stores debts as negative balances, so that purchases increase them', () => {
    const balance = (type: string, value: string) => AccountCreate.parse({ name: 'A', type, balance: value }).balance;
    expect(balance('credit', '500')).toBe(-500);
    expect(balance('loan', '-500')).toBe(-500);
    expect(balance('credit', '')).toBe(0);
    expect(balance('bank', '-20')).toBe(-20);
  });

  it('rejects invalid numbers, dates and account types', () => {
    const tx = { account_id: id, amount: -12.5, date: '2026-02-28' };
    expect(TransactionCreate.safeParse(tx).success).toBe(true);
    expect(TransactionCreate.safeParse({ ...tx, amount: 0 }).success).toBe(false);
    expect(TransactionCreate.safeParse({ ...tx, amount: 'abc' }).success).toBe(false);
    expect(TransactionCreate.safeParse({ ...tx, date: '2026-02-30' }).success).toBe(false);
    expect(TransactionCreate.safeParse({ ...tx, source: 'dividend_sync' }).success).toBe(false);
    expect(AccountCreate.safeParse({ name: 'Giro', type: 'broker' }).success).toBe(false);
  });

  it('accepts an opening balance', () => {
    expect(AccountCreate.parse({ name: 'Giro', type: 'bank', balance: '1200.50' })).toMatchObject({ balance: 1200.5 });
    expect(AccountCreate.parse({ name: 'Giro', type: 'bank', balance: '' })).toMatchObject({ balance: 0 });
  });
});

describe('broker import records', () => {
  const position = { ticker: 'KO', name: 'Coca-Cola', shares: 2, avg_price: 50, current_price: 60, currency: 'USD' };

  it('rejects positions that would corrupt the portfolio', () => {
    expect(PositionRecord.safeParse(position).success).toBe(true);
    expect(PositionRecord.safeParse({ ...position, shares: -2 }).success).toBe(false);
    expect(PositionRecord.safeParse({ ...position, avg_price: null }).success).toBe(false);
  });

  it('accepts pence and reduces timestamps to a date', () => {
    expect(PositionRecord.safeParse({ ...position, currency: 'GBX' }).success).toBe(true);
    const dividend = { id: 'D1', date: '2026-03-01 09:30:00', ticker: 'KO', total: 5 };
    expect(DividendRecord.parse(dividend).date).toBe('2026-03-01');
    expect(DividendRecord.safeParse({ ...dividend, date: '01/03/2026' }).success).toBe(false);
  });
});
