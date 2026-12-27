/** Built-in categories are stored in English; only what the user reads is translated. */
const GERMAN: Record<string, string> = {
  Groceries: 'Lebensmittel',
  Dining: 'Essen gehen',
  Transport: 'Verkehr',
  Utilities: 'Nebenkosten',
  Entertainment: 'Freizeit',
  Shopping: 'Einkäufe',
  Healthcare: 'Gesundheit',
  Education: 'Bildung',
  Housing: 'Wohnen',
  Insurance: 'Versicherungen',
  Subscriptions: 'Abos',
  Travel: 'Reisen',
  Income: 'Einkommen',
  Dividend: 'Dividenden',
  'Investment Buy': 'Wertpapierkauf',
  'Investment Sell': 'Wertpapierverkauf',
  Other: 'Sonstiges',
};

export function categoryLabel(category: string, locale: string): string {
  return locale === 'de' && Object.hasOwn(GERMAN, category) ? GERMAN[category] : category;
}
