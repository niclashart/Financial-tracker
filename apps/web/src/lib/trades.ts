interface Trade {
  action: 'buy' | 'sell';
  shares: number;
  ticker: string;
}

const TRADE = /\b(Buy|Sell)\s+([0-9]+(?:[.,][0-9]+)?(?:e-?[0-9]+)?)x\s+([A-Z0-9_.^=-]+)/i;

/** Trades have no columns of their own: the transaction description is the only record of ticker and shares. */
export function describeTrade(action: Trade['action'], shares: number, ticker: string): string {
  return `${action === 'buy' ? 'Buy' : 'Sell'} ${shares}x ${ticker}`;
}

export function parseTrade(description: string | null | undefined): Trade | null {
  const match = description?.match(TRADE);
  if (!match) return null;
  const shares = Number(match[2].replace(',', '.'));
  if (!(shares > 0)) return null;
  return { action: match[1].toLowerCase() === 'sell' ? 'sell' : 'buy', shares, ticker: match[3].toUpperCase() };
}
