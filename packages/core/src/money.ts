/** Moving money into or out of investments is neither income nor spending. */
export const INVESTMENT_TRANSFER_CATEGORIES = ['Investment Buy', 'Investment Sell'] as const;

/** These accounts are valued through their holdings, so their balance does not count as cash. */
export const HOLDINGS_ACCOUNT_TYPES = ['investment', 'broker'] as const;

export function isHoldingsAccount(type: string): boolean {
  return (HOLDINGS_ACCOUNT_TYPES as readonly string[]).includes(type);
}

const INCOME_CATEGORIES = ['Income', 'Dividend'];

interface CategorizedAmount {
  amount: number | string;
  category?: string | null;
}

export function isInvestmentTransfer(category: string | null | undefined): boolean {
  return (INVESTMENT_TRANSFER_CATEGORIES as readonly string[]).includes(category ?? '');
}

export function summarizeCashFlow(transactions: CategorizedAmount[]) {
  let income = 0;
  let expenses = 0;
  for (const { amount: raw, category } of transactions) {
    if (isInvestmentTransfer(category)) continue;
    const amount = Number(raw);
    if (amount > 0 || INCOME_CATEGORIES.includes(category ?? '')) income += Math.abs(amount);
    else expenses += Math.abs(amount);
  }
  return { income, expenses, cashFlow: income - expenses };
}

/** Net spending: refunds reduce it, but a surplus does not count as negative spending. */
export function categorySpend(transactions: { amount: number | string }[]): number {
  return Math.max(0, -transactions.reduce((sum, tx) => sum + Number(tx.amount), 0));
}

/** `categorySpend` for each category; investment transfers are not spending. */
export function spendByCategory(transactions: CategorizedAmount[]): Map<string, number> {
  const groups = new Map<string, CategorizedAmount[]>();
  for (const tx of transactions) {
    if (isInvestmentTransfer(tx.category)) continue;
    const category = tx.category ?? 'Other';
    groups.set(category, [...(groups.get(category) ?? []), tx]);
  }
  return new Map([...groups].map(([category, txs]) => [category, categorySpend(txs)]));
}

/** Yahoo (GBp) and Trading 212 (GBX) quote London shares in pence. */
export function normalizeQuoteCurrency(currency: string): { currency: string; factor: number } {
  if (currency === 'GBp' || currency === 'GBX') return { currency: 'GBP', factor: 0.01 };
  return { currency: currency.toUpperCase(), factor: 1 };
}

export type CurrencyConverter = (amount: number, from: string | null | undefined) => number | null;

/**
 * `rates` holds the value of one unit of each currency in `target`.
 * An amount without a currency is taken to be in `target`; an unknown rate
 * yields null, so callers cannot mistake it for a 1:1 conversion.
 */
export function createConverter(target: string, rates: Record<string, number>): CurrencyConverter {
  return (amount, from) => {
    if (!from) return amount;
    const { currency, factor } = normalizeQuoteCurrency(from);
    if (currency === target) return amount * factor;
    const rate = rates[currency];
    return rate ? amount * factor * rate : null;
  };
}

/** Change in percent between the last point and the latest one at least `days` older. */
export function trendSince(points: { date: string; netWorth: number }[], days: number): number | null {
  const last = points[points.length - 1];
  if (!last) return null;
  const cutoff = new Date(`${last.date}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - days);
  const cutoffKey = cutoff.toISOString().slice(0, 10);
  const base = points.filter((point) => point.date <= cutoffKey).pop();
  if (!base || base.netWorth === 0) return null;
  return ((last.netWorth - base.netWorth) / Math.abs(base.netWorth)) * 100;
}
