import { parseTrade } from '@/lib/trades';

interface Holding {
  ticker: string;
  shares: number | string;
  purchase_date: string | null;
  broker: string | null;
}

interface Trade {
  date: string;
  description: string | null;
}

/** Shares are today's count, so trades after `date` are rolled back. */
function sharesOn(date: string, holding: Holding, trades: Trade[]): number {
  let shares = Number(holding.shares);
  for (const trade of trades) {
    const parsed = parseTrade(trade.description);
    if (!parsed || trade.date < date || parsed.ticker !== holding.ticker.toUpperCase()) continue;
    shares += parsed.action === 'buy' ? -parsed.shares : parsed.shares;
  }
  return shares;
}

/** Which dividends the owner actually received. Buying on the ex-date is too late. */
export function planDividends(
  holding: Holding,
  history: { date: string; amount: number }[],
  trades: Trade[],
  today: string,
) {
  // Brokers report the real payouts themselves; without a purchase date we would only guess.
  if (holding.broker || !holding.purchase_date) return [];
  const purchased = holding.purchase_date;
  return history
    .filter((dividend) => dividend.date > purchased && dividend.date <= today)
    .map((dividend) => ({ date: dividend.date, perShare: dividend.amount, shares: sharesOn(dividend.date, holding, trades) }))
    .filter((dividend) => dividend.shares > 0);
}

// Brokers use plain symbols (VOD), Yahoo adds the exchange (VOD.L).
const sameTicker = (yahoo: string, broker: string) => {
  const [a, b] = [yahoo.toUpperCase(), broker.toUpperCase()];
  return a === b || a.split('.')[0] === b;
};

/** Estimating as well would book every payout twice: once by ex-date, once by the broker's pay date. */
export function isReportedByBroker(
  ticker: string,
  dividends: { broker: string | null; description: string | null }[],
): boolean {
  return dividends.some((dividend) => {
    const symbol = dividend.broker ? dividend.description?.match(/^Dividend (\S+)$/)?.[1] : undefined;
    return symbol !== undefined && sameTicker(ticker, symbol);
  });
}

/** Payouts follow the ex-date by a few weeks, and the next quarterly ex-date is about 90 days away. */
const MAX_DAYS_TO_PAYOUT = 60;

export function estimateToReplace<T extends { vendor: string | null; date: string }>(
  brokerTicker: string,
  payDate: string,
  estimates: T[],
): T | undefined {
  const days = (date: string) => (Date.parse(payDate) - Date.parse(date)) / 86_400_000;
  return estimates
    .filter((e) => e.vendor && sameTicker(e.vendor, brokerTicker) && days(e.date) >= 0 && days(e.date) <= MAX_DAYS_TO_PAYOUT)
    .sort((a, b) => days(a.date) - days(b.date))[0];
}
