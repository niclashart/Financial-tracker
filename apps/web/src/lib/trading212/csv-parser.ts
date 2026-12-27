import Papa from 'papaparse';
import type {
  ParsedCsvResult,
  T212CsvType,
  T212PositionRecord,
  T212OrderRecord,
  T212DividendRecord,
  T212Record,
} from './types';

// Column header sets for auto-detection
const POSITION_HEADERS = ['ticker', 'average price', 'current price'];
const ORDER_HEADERS = ['action', 'no. of shares', 'price / share'];
const DIVIDEND_HEADERS = ['dividend', 'withholding tax', 'price per share'];

function normalizeHeaders(headers: string[]): string[] {
  return headers.map((h) => h.toLowerCase().trim());
}

function detectType(headers: string[]): T212CsvType {
  const normalized = normalizeHeaders(headers);
  const has = (keywords: string[]) =>
    keywords.every((k) => normalized.some((h) => h.includes(k)));

  if (has(POSITION_HEADERS)) return 'positions';
  if (has(DIVIDEND_HEADERS)) return 'dividends';
  if (has(ORDER_HEADERS)) return 'orders';
  return 'unknown';
}

function findColumn(headers: string[], ...candidates: string[]): string | null {
  const normalized = headers.map((h) => h.toLowerCase().trim());
  for (const c of candidates) {
    const idx = normalized.findIndex((h) => h === c || h.includes(c));
    if (idx !== -1) return headers[idx];
  }
  return null;
}

/** Exact match only: "Dividend" contains "id" too. */
function findIdColumn(headers: string[]): string {
  return headers.find((header) => header.toLowerCase().trim() === 'id') ?? '';
}

/** Imports are deduplicated by ID, so rows without one need a value that is the same on every import. */
function withId<T extends { id: string; date: string; ticker: string; total: number }>(record: T, quantity: number): T {
  return record.id ? record : { ...record, id: [record.date, record.ticker, quantity, record.total].join('|') };
}

function num(val: string | undefined | null): number {
  if (!val) return 0;
  return parseFloat(val.replace(/,/g, '')) || 0;
}

function parsePositions(rows: Record<string, string>[], headers: string[]): T212PositionRecord[] {
  const colTicker = findColumn(headers, 'ticker') ?? '';
  const colName = findColumn(headers, 'name', 'instrument') ?? '';
  const colShares = findColumn(headers, 'quantity', 'shares', 'no. of shares') ?? '';
  const colAvgPrice = findColumn(headers, 'average price', 'avg price') ?? '';
  const colCurrPrice = findColumn(headers, 'current price') ?? '';
  const colCurrency = findColumn(headers, 'currency') ?? '';

  return rows.map((row) => ({
    ticker: (row[colTicker] ?? '').trim().toUpperCase(),
    name: (row[colName] ?? '').trim(),
    shares: num(row[colShares]),
    avg_price: num(row[colAvgPrice]),
    current_price: num(row[colCurrPrice]),
    currency: (row[colCurrency] ?? '').trim() || 'EUR',
  })).filter((r) => r.ticker.length > 0 && r.shares > 0);
}

function parseOrders(rows: Record<string, string>[], headers: string[]): T212OrderRecord[] {
  const colId = findIdColumn(headers);
  const colDate = findColumn(headers, 'date/time', 'date') ?? '';
  const colAction = findColumn(headers, 'action', 'type') ?? '';
  const colTicker = findColumn(headers, 'ticker') ?? '';
  const colName = findColumn(headers, 'name', 'instrument') ?? '';
  const colShares = findColumn(headers, 'no. of shares', 'quantity', 'shares') ?? '';
  const colPrice = findColumn(headers, 'price / share', 'price') ?? '';
  const colCurrency = findColumn(headers, 'currency (price / share)', 'currency') ?? '';
  const colFxRate = findColumn(headers, 'fx rate') ?? '';
  const colTotal = findColumn(headers, 'total') ?? '';
  const colCharges = findColumn(headers, 'charges', 'commission') ?? '';

  return rows.map((row) => ({
    id: (row[colId] ?? '').trim(),
    date: (row[colDate] ?? '').trim(),
    action: (row[colAction] ?? '').trim().toLowerCase().includes('buy') ? 'Buy' as const : 'Sell' as const,
    ticker: (row[colTicker] ?? '').trim().toUpperCase(),
    name: (row[colName] ?? '').trim(),
    shares: num(row[colShares]),
    price_per_share: num(row[colPrice]),
    currency: (row[colCurrency] ?? '').trim() || 'EUR',
    fx_rate: num(row[colFxRate]) || null,
    total: num(row[colTotal]),
    charges: num(row[colCharges]),
  })).filter((r) => r.ticker.length > 0 && r.shares > 0).map((r) => withId(r, r.shares));
}

function parseDividends(rows: Record<string, string>[], headers: string[]): T212DividendRecord[] {
  const colId = findIdColumn(headers);
  const colDate = findColumn(headers, 'date/time', 'date') ?? '';
  const colTicker = findColumn(headers, 'ticker', 'instrument/ticker') ?? '';
  const colName = findColumn(headers, 'name', 'instrument') ?? '';
  const colQuantity = findColumn(headers, 'quantity', 'shares') ?? '';
  const colPricePerShare = findColumn(headers, 'price per share') ?? '';
  const colTotal = findColumn(headers, 'total', 'total amount') ?? '';
  const colCurrency = findColumn(headers, 'currency') ?? '';
  const colTax = findColumn(headers, 'withholding tax') ?? '';

  return rows.map((row) => ({
    id: (row[colId] ?? '').trim(),
    date: (row[colDate] ?? '').trim(),
    ticker: (row[colTicker] ?? '').trim().toUpperCase(),
    name: (row[colName] ?? '').trim(),
    quantity: num(row[colQuantity]),
    price_per_share: num(row[colPricePerShare]),
    total: Math.abs(num(row[colTotal])),
    currency: (row[colCurrency] ?? '').trim() || 'EUR',
    withholding_tax: num(row[colTax]),
  })).filter((r) => r.ticker.length > 0 && r.total > 0).map((r) => withId(r, r.quantity));
}

export function parseT212Csv(csvText: string, fileName?: string): ParsedCsvResult {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (result.errors.length > 0 && result.data.length === 0) {
    return {
      type: 'unknown',
      records: [],
      errors: result.errors.map((e) => `Row ${e.row}: ${e.message}`),
    };
  }

  const headers = result.meta.fields ?? [];
  const type = detectType(headers);

  if (type === 'unknown') {
    return {
      type: 'unknown',
      records: [],
      errors: [`Could not detect CSV type from headers: ${headers.join(', ')}`],
    };
  }

  let records: T212Record[];

  switch (type) {
    case 'positions':
      records = parsePositions(result.data, headers);
      break;
    case 'orders':
      records = parseOrders(result.data, headers);
      break;
    case 'dividends':
      records = parseDividends(result.data, headers);
      break;
  }

  const errors: string[] = [];
  if (records.length === 0) {
    errors.push(`No valid records found in ${fileName ?? 'CSV file'}`);
  }

  return { type, records, errors };
}
