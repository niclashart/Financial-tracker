import { describe, expect, it } from 'vitest';
import { describeTrade, parseTrade } from '@/lib/trades';

describe('trades', () => {
  it('reads back what it writes', () => {
    expect(parseTrade(describeTrade('buy', 2.5, 'VOD.L'))).toEqual({ action: 'buy', shares: 2.5, ticker: 'VOD.L' });
  });

  it('reads very small share counts', () => {
    expect(parseTrade(describeTrade('buy', 0.0000001, 'BTC-USD'))).toEqual({ action: 'buy', shares: 0.0000001, ticker: 'BTC-USD' });
  });

  it('reads hand-written descriptions', () => {
    expect(parseTrade('Depot: sell 1,5x aapl')).toEqual({ action: 'sell', shares: 1.5, ticker: 'AAPL' });
  });

  it('ignores anything else', () => {
    expect(parseTrade('Dividend KO')).toBeNull();
    expect(parseTrade('Buy 0x KO')).toBeNull();
    expect(parseTrade(null)).toBeNull();
  });
});
