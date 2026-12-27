/** Matches the default of profiles.currency and accounts.currency in the database. */
export const DEFAULT_CURRENCY = 'USD';

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CHF: 'Fr.',
  JPY: '¥',
};

const LOCALE_MAP: Record<string, string> = {
  de: 'de-DE',
  en: 'en-US',
};

export function formatCurrency(amount: number, currency = 'USD', locale = 'en') {
  const resolvedLocale = LOCALE_MAP[locale] ?? 'en-US';
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(amount: number, locale = 'en') {
  const resolvedLocale = LOCALE_MAP[locale] ?? 'en-US';
  return amount.toLocaleString(resolvedLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function getCurrencySymbol(currency: string) {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}
