import { describe, expect, it } from 'vitest';
import { assetTypeLabel } from '../asset-type-label';

describe('assetTypeLabel', () => {
  it('shows German names in German mode', () => {
    expect(assetTypeLabel('stock', 'de')).toBe('Aktie');
    expect(assetTypeLabel('mutual_fund', 'de')).toBe('Fonds');
  });

  it('shows readable English names otherwise', () => {
    expect(assetTypeLabel('etf', 'en')).toBe('ETF');
    expect(assetTypeLabel('mutual_fund', 'en')).toBe('Mutual Fund');
  });

  it('passes unknown values through', () => {
    expect(assetTypeLabel('Technology', 'de')).toBe('Technology');
  });
});
