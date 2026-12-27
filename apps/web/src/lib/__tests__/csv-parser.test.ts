import { describe, expect, it } from 'vitest';
import { parseT212Csv } from '@/lib/trading212/csv-parser';

const ids = (csv: string) => parseT212Csv(csv).records.map((record) => 'id' in record && record.id);
const header = 'Dividend,Date,Ticker,Quantity,Price per share,Total,Withholding tax';

describe('parseT212Csv dividends', () => {
  it('uses the ID column, not the one called Dividend', () => {
    expect(ids(`${header},ID\nOrdinary,2026-03-01,KO,10,0.5,5,0,D1\nOrdinary,2026-06-01,KO,10,0.5,5,0,D2`)).toEqual(['D1', 'D2']);
  });

  it('gives rows without an ID a distinct, repeatable one', () => {
    const csv = `${header}\nOrdinary,2026-03-01,KO,10,0.5,5,0\nOrdinary,2026-06-01,KO,10,0.5,5,0`;
    expect(new Set(ids(csv)).size).toBe(2);
    expect(ids(csv)).toEqual(ids(csv));
    expect(ids(csv).every(Boolean)).toBe(true);
  });
});
