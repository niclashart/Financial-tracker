import { describe, expect, it } from 'vitest';
import { categoryLabel } from '../category-label';

describe('categoryLabel', () => {
  it('shows built-in categories in German', () => {
    expect(categoryLabel('Groceries', 'de')).toBe('Lebensmittel');
    expect(categoryLabel('Dining', 'de')).toBe('Essen gehen');
    expect(categoryLabel('Investment Buy', 'de')).toBe('Wertpapierkauf');
  });

  it('keeps the stored name in English', () => {
    expect(categoryLabel('Groceries', 'en')).toBe('Groceries');
  });

  it("leaves the user's own categories untouched", () => {
    expect(categoryLabel('Haustier', 'de')).toBe('Haustier');
    expect(categoryLabel('constructor', 'de')).toBe('constructor');
  });
});
