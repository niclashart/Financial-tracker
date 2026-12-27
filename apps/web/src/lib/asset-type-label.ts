import type { AssetType } from '@financeos/core';

const LABELS: Record<AssetType, { de: string; en: string }> = {
  stock: { de: 'Aktie', en: 'Stock' },
  etf: { de: 'ETF', en: 'ETF' },
  bond: { de: 'Anleihe', en: 'Bond' },
  crypto: { de: 'Krypto', en: 'Crypto' },
  mutual_fund: { de: 'Fonds', en: 'Mutual Fund' },
  gold: { de: 'Gold', en: 'Gold' },
  silver: { de: 'Silber', en: 'Silver' },
  copper: { de: 'Kupfer', en: 'Copper' },
  art: { de: 'Kunst', en: 'Art' },
  collectible: { de: 'Sammlerstück', en: 'Collectible' },
  other: { de: 'Sonstiges', en: 'Other' },
};

/** Anything that is not an asset type (e.g. a market sector) is returned unchanged. */
export function assetTypeLabel(type: string, locale: string): string {
  return Object.hasOwn(LABELS, type) ? LABELS[type as AssetType][locale === 'de' ? 'de' : 'en'] : type;
}
