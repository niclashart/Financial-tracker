import { normalizeQuoteCurrency, type CurrencyConverter, type DividendData, type StockQuote } from '@financeos/core';

type Amount = number | string | null | undefined;

/** `skipped` counts rows without an exchange rate, so pages can say that totals are incomplete. */
interface Converted<T> {
  converted: T[];
  skipped: number;
}

export function convertHoldings<
  T extends { avg_cost_basis?: Amount; current_price?: Amount; currency?: string | null },
>(holdings: T[], convert: CurrencyConverter): Converted<T & { avg_cost_basis: number | null; current_price: number | null }> {
  const converted = holdings.flatMap((holding) => {
    if (convert(1, holding.currency) === null) return [];
    const money = (value: Amount) => (value == null ? null : convert(Number(value), holding.currency));
    return [{ ...holding, avg_cost_basis: money(holding.avg_cost_basis), current_price: money(holding.current_price) }];
  });
  return { converted, skipped: holdings.length - converted.length };
}

export function convertTransactions<T extends { account_id: string; amount: number | string }>(
  transactions: T[],
  accounts: { id: string; currency: string | null }[],
  convert: CurrencyConverter,
): Converted<T & { amount: number }> {
  const currencies = new Map(accounts.map((account) => [account.id, account.currency]));
  const converted = transactions.flatMap((tx) => {
    const amount = convert(Number(tx.amount), currencies.get(tx.account_id));
    return amount === null ? [] : [{ ...tx, amount }];
  });
  return { converted, skipped: transactions.length - converted.length };
}

/** Sales are recorded in the currency of their account, like transactions. */
export function convertCapitalGains<
  T extends { account_id: string | null; sale_price: Amount; cost_basis: Amount; realized_gain: Amount },
>(
  events: T[],
  accounts: { id: string; currency: string | null }[],
  convert: CurrencyConverter,
): Converted<T & { sale_price: number; cost_basis: number; realized_gain: number }> {
  const currencies = new Map(accounts.map((account) => [account.id, account.currency]));
  const converted = events.flatMap((event) => {
    const rate = convert(1, event.account_id ? currencies.get(event.account_id) : null);
    if (rate === null) return [];
    const money = (value: Amount) => Number(value ?? 0) * rate;
    return [{
      ...event,
      sale_price: money(event.sale_price),
      cost_basis: money(event.cost_basis),
      realized_gain: money(event.realized_gain),
    }];
  });
  return { converted, skipped: events.length - converted.length };
}

export function convertAccounts<T extends { balance: number | string; currency: string | null }>(
  accounts: T[],
  convert: CurrencyConverter,
): Converted<T & { balance: number }> {
  const converted = accounts.flatMap((account) => {
    const balance = convert(Number(account.balance), account.currency);
    // An empty account needs no rate.
    if (balance === null && Number(account.balance) !== 0) return [];
    return [{ ...account, balance: balance ?? 0 }];
  });
  return { converted, skipped: accounts.length - converted.length };
}

const PRICE_FIELDS = ['dayHigh', 'dayLow', 'fiftyTwoWeekHigh', 'fiftyTwoWeekLow', 'open', 'previousClose'] as const;

/** Yahoo reports these in pounds even for shares quoted in pence. */
const MAJOR_UNIT_FIELDS = ['marketCap', 'eps', 'dividendRate'] as const;

export function convertQuote(quote: StockQuote, target: string, convert: CurrencyConverter): StockQuote | null {
  const price = convert(quote.price, quote.currency);
  const change = convert(quote.change, quote.currency);
  if (price === null || change === null) return null;
  const result = { ...quote, price, change, currency: target };
  for (const field of PRICE_FIELDS) {
    const value = quote[field];
    if (value != null) result[field] = convert(value, quote.currency);
  }
  const majorUnit = normalizeQuoteCurrency(quote.currency).currency;
  for (const field of MAJOR_UNIT_FIELDS) {
    const value = quote[field];
    if (value != null) result[field] = convert(value, majorUnit);
  }
  return result;
}

/** The history is in the quote currency, the annual payout in the major unit (pounds, not pence). */
export function convertDividends(
  dividends: DividendData,
  quoteCurrency: string,
  convert: CurrencyConverter,
): DividendData | null {
  if (convert(1, quoteCurrency) === null) return null;
  const { annualPayout, history } = dividends;
  return {
    ...dividends,
    annualPayout: annualPayout === null ? null : convert(annualPayout, normalizeQuoteCurrency(quoteCurrency).currency),
    history: history.map((payment) => ({ ...payment, amount: convert(payment.amount, quoteCurrency) ?? 0 })),
  };
}
