// CSV record types after parsing
export interface T212PositionRecord {
  ticker: string;
  name: string;
  shares: number;
  avg_price: number;
  current_price: number;
  currency: string;
}

export interface T212OrderRecord {
  id: string;
  date: string;
  action: 'Buy' | 'Sell';
  ticker: string;
  name: string;
  shares: number;
  price_per_share: number;
  currency: string;
  fx_rate: number | null;
  total: number;
  charges: number;
}

export interface T212DividendRecord {
  id: string;
  date: string;
  ticker: string;
  name: string;
  quantity: number;
  price_per_share: number;
  total: number;
  currency: string;
  withholding_tax: number;
}

export type T212Record = T212PositionRecord | T212OrderRecord | T212DividendRecord;

export type T212CsvType = 'positions' | 'orders' | 'dividends' | 'unknown';

export interface ParsedCsvResult {
  type: T212CsvType;
  records: T212Record[];
  errors: string[];
}

// Review row for the UI — adds status and optional edits
export interface ImportRow {
  id: string;
  original: T212Record;
  status: 'new' | 'duplicate' | 'error';
  error?: string;
  included: boolean;
}

export interface ImportPreview {
  type: T212CsvType;
  rows: ImportRow[];
  fileName: string;
}

// T212 API response types
export interface T212ApiPosition {
  ticker: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  ppl: number;
  value: number;
  frontendPpl: number;
}

export interface T212ApiTransaction {
  id: number;
  dateModified: string;
  action: string;
  ticker: string;
  quantity: number;
  price: number;
  result: number;
  total: number;
  charges: number;
  withholdingTax: number;
}

export interface T212ApiDividend {
  id: number;
  dateModified: string;
  ticker: string;
  quantity: number;
  pricePerShare: number;
  grossDividend: number;
  withholdingTax: number;
  netDividend: number;
}

export interface BrokerSyncResult {
  processed: number;
  imported: number;
  skipped: number;
  errors: string[];
}
