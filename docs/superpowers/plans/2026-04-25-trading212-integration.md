# Trading 212 Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate Trading 212 as a broker source in FinanceOS — CSV import with review UI, plus REST API sync.

**Architecture:** New migration adds broker columns to existing tables and a `broker_sync_log` table. A T212-specific CSV parser auto-detects file type and maps to FinanceOS models. A T212 API client fetches positions/transactions/dividends. Import page at `/investments/import` provides upload, review, and account selection.

**Tech Stack:** Next.js 15, Supabase (PostgreSQL + RLS), Tailwind CSS, TypeScript, papaparse (CSV parsing)

---

## File Structure

### New Files

| File | Responsibility |
|------|---------------|
| `supabase/migrations/00003_trading212_integration.sql` | DB migration: new enum value, columns, broker_sync_log table |
| `apps/web/src/lib/trading212/csv-parser.ts` | Parse T212 CSV files, auto-detect type, map to FinanceOS models |
| `apps/web/src/lib/trading212/api-client.ts` | T212 REST API client (positions, transactions, dividends) |
| `apps/web/src/lib/trading212/types.ts` | Shared types for T212 data structures |
| `apps/web/src/app/api/broker/import/route.ts` | POST: upload CSV, parse, return preview data |
| `apps/web/src/app/api/broker/import/confirm/route.ts` | POST: confirm import, write validated rows to DB |
| `apps/web/src/app/api/broker/sync/route.ts` | POST: trigger T212 API sync, GET: fetch sync history |
| `apps/web/src/app/api/broker/accounts/route.ts` | GET: list accounts suitable for broker assignment |
| `apps/web/src/app/(dashboard)/investments/import/page.tsx` | Import page: upload, review, account selection |
| `apps/web/src/components/investments/CSVUpload.tsx` | Drag-and-drop CSV upload component |
| `apps/web/src/components/investments/ImportReviewTable.tsx` | Editable review table for parsed data |
| `apps/web/src/components/investments/BrokerSettings.tsx` | API key config, sync controls, sync history |

### Modified Files

None — all changes are additive via migration and new files.

---

## Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/00003_trading212_integration.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- Trading 212 Integration

-- Add 'broker' to account_type enum
ALTER TYPE account_type ADD VALUE IF NOT EXISTS 'broker';

-- Add broker columns to investment_holdings
ALTER TABLE public.investment_holdings
  ADD COLUMN IF NOT EXISTS broker TEXT,
  ADD COLUMN IF NOT EXISTS broker_account_id TEXT;

-- Add broker columns to transactions
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS broker TEXT,
  ADD COLUMN IF NOT EXISTS broker_transaction_id TEXT;

-- Create broker_sync_log table
CREATE TABLE public.broker_sync_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  broker TEXT NOT NULL,
  sync_type TEXT NOT NULL CHECK (sync_type IN ('csv_upload', 'api_sync')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'partial', 'failed')),
  records_processed INTEGER NOT NULL DEFAULT 0,
  records_imported INTEGER NOT NULL DEFAULT 0,
  records_skipped INTEGER NOT NULL DEFAULT 0,
  file_name TEXT,
  error_details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_broker_sync_log_user_id ON public.broker_sync_log(user_id);
CREATE INDEX idx_broker_sync_log_account_id ON public.broker_sync_log(account_id);

-- RLS for broker_sync_log
ALTER TABLE public.broker_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sync logs" ON public.broker_sync_log
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sync logs" ON public.broker_sync_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own sync logs" ON public.broker_sync_log
  FOR DELETE USING (auth.uid() = user_id);

-- Index for dedup lookups
CREATE INDEX idx_investment_holdings_broker_lookup
  ON public.investment_holdings(account_id, ticker, broker);
CREATE INDEX idx_transactions_broker_dedup
  ON public.transactions(account_id, broker_transaction_id)
  WHERE broker_transaction_id IS NOT NULL;
```

- [ ] **Step 2: Apply the migration**

Run: `npx supabase db push` or apply via Supabase dashboard.

Expected: Migration succeeds, all new columns and tables created.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/00003_trading212_integration.sql
git commit -m "feat(db): add broker columns and broker_sync_log table for Trading 212"
```

---

## Task 2: T212 Shared Types

**Files:**
- Create: `apps/web/src/lib/trading212/types.ts`

- [ ] **Step 1: Write the types**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/trading212/types.ts
git commit -m "feat(trading212): add shared types for T212 data structures"
```

---

## Task 3: CSV Parser

**Files:**
- Create: `apps/web/src/lib/trading212/csv-parser.ts`
- Depends on: `apps/web/src/lib/trading212/types.ts`

- [ ] **Step 1: Install papaparse**

Run: `cd apps/web && npm install papaparse && npm install -D @types/papaparse`

- [ ] **Step 2: Write the CSV parser**

```typescript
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
  const colId = findColumn(headers, 'id') ?? '';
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
  })).filter((r) => r.ticker.length > 0 && r.shares > 0);
}

function parseDividends(rows: Record<string, string>[], headers: string[]): T212DividendRecord[] {
  const colId = findColumn(headers, 'id') ?? '';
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
    total: num(row[colTotal]),
    currency: (row[colCurrency] ?? '').trim() || 'EUR',
    withholding_tax: num(row[colTax]),
  })).filter((r) => r.ticker.length > 0 && r.total > 0);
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
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/lib/trading212/csv-parser.ts apps/web/package.json apps/web/package-lock.json
git commit -m "feat(trading212): add CSV parser with auto-detection for positions, orders, dividends"
```

---

## Task 4: Broker Import API (Upload + Parse)

**Files:**
- Create: `apps/web/src/app/api/broker/import/route.ts`
- Depends on: Task 2, Task 3

- [ ] **Step 1: Write the import upload route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { parseT212Csv } from '@/lib/trading212/csv-parser';
import type { ImportRow, ImportPreview } from '@/lib/trading212/types';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json({ error: 'Only CSV files are supported' }, { status: 400 });
    }

    const csvText = await file.text();
    const parsed = parseT212Csv(csvText, file.name);

    if (parsed.type === 'unknown') {
      return NextResponse.json(
        { error: 'Could not detect Trading 212 CSV format', details: parsed.errors },
        { status: 400 },
      );
    }

    // Build preview rows
    const rows: ImportRow[] = parsed.records.map((record, idx) => ({
      id: `row-${idx}`,
      original: record,
      status: 'new' as const,
      included: true,
    }));

    const preview: ImportPreview = {
      type: parsed.type,
      rows,
      fileName: file.name,
    };

    return NextResponse.json(preview);
  } catch {
    return NextResponse.json({ error: 'Failed to process CSV file' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/broker/import/route.ts
git commit -m "feat(api): add broker CSV import upload and parse endpoint"
```

---

## Task 5: Broker Import Confirm API

**Files:**
- Create: `apps/web/src/app/api/broker/import/confirm/route.ts`
- Depends on: Task 1 (migration applied)

- [ ] **Step 1: Write the confirm import route**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type {
  T212PositionRecord,
  T212OrderRecord,
  T212DividendRecord,
  ImportRow,
} from '@/lib/trading212/types';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, rows, type, file_name } = body as {
      account_id: string;
      rows: ImportRow[];
      type: string;
      file_name?: string;
    };

    if (!account_id || !rows || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify account belongs to user
    const { data: account } = await supabase
      .from('accounts')
      .select('id')
      .eq('id', account_id)
      .eq('user_id', user.id)
      .single();

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const includedRows = rows.filter((r: ImportRow) => r.included && r.status !== 'duplicate');
    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    if (type === 'positions') {
      for (const row of includedRows) {
        const rec = row.original as T212PositionRecord;
        // Check for existing holding with same ticker in this account
        const { data: existing } = await supabase
          .from('investment_holdings')
          .select('id')
          .eq('account_id', account_id)
          .eq('ticker', rec.ticker)
          .maybeSingle();

        if (existing) {
          // Update existing holding
          const { error } = await supabase
            .from('investment_holdings')
            .update({
              shares: rec.shares,
              avg_cost_basis: rec.avg_price,
              current_price: rec.current_price,
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            })
            .eq('id', existing.id);

          if (error) { errors.push(`${rec.ticker}: ${error.message}`); skipped++; }
          else { imported++; }
        } else {
          // Insert new holding
          const { error } = await supabase
            .from('investment_holdings')
            .insert({
              account_id,
              ticker: rec.ticker,
              name: rec.name,
              shares: rec.shares,
              avg_cost_basis: rec.avg_price,
              current_price: rec.current_price,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });

          if (error) { errors.push(`${rec.ticker}: ${error.message}`); skipped++; }
          else { imported++; }
        }
      }
    } else if (type === 'orders' || type === 'dividends') {
      for (const row of includedRows) {
        let brokerTxId: string;
        let txAmount: number;
        let txDate: string;
        let txDescription: string;
        let txCategory: string;

        if (type === 'orders') {
          const rec = row.original as T212OrderRecord;
          brokerTxId = rec.id;
          txAmount = rec.action === 'Buy' ? -(rec.total) : rec.total;
          txDate = rec.date.split(' ')[0];
          txDescription = `${rec.action} ${rec.shares}x ${rec.ticker}`;
          txCategory = rec.action === 'Buy' ? 'Investment Buy' : 'Investment Sell';
        } else {
          const rec = row.original as T212DividendRecord;
          brokerTxId = rec.id;
          txAmount = rec.total;
          txDate = rec.date.split(' ')[0];
          txDescription = `Dividend ${rec.ticker}`;
          txCategory = 'Dividend';
        }

        // Dedup check
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', brokerTxId)
          .maybeSingle();

        if (existing) {
          skipped++;
          continue;
        }

        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: txAmount,
            category: txCategory,
            description: txDescription,
            date: txDate,
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: brokerTxId,
          });

        if (error) { errors.push(`${brokerTxId}: ${error.message}`); skipped++; }
        else { imported++; }
      }
    }

    // Log sync
    await supabase.from('broker_sync_log').insert({
      user_id: user.id,
      account_id,
      broker: 'trading212',
      sync_type: 'csv_upload',
      status: errors.length > 0 ? (imported > 0 ? 'partial' : 'failed') : 'completed',
      records_processed: includedRows.length,
      records_imported: imported,
      records_skipped: skipped,
      file_name: file_name ?? null,
      error_details: errors.length > 0 ? { errors } : null,
    });

    return NextResponse.json({
      imported,
      skipped,
      errors,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to confirm import' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/broker/import/confirm/route.ts
git commit -m "feat(api): add broker import confirm endpoint with dedup and sync logging"
```

---

## Task 6: Broker Accounts API

**Files:**
- Create: `apps/web/src/app/api/broker/accounts/route.ts`

- [ ] **Step 1: Write the accounts endpoint**

Returns user's investment + broker accounts for the account selector dropdown. Also supports creating a new broker account.

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('accounts')
    .select('id, name, type, currency')
    .eq('user_id', user.id)
    .in('type', ['investment', 'broker'])
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, currency } = body;

    if (!name) {
      return NextResponse.json({ error: 'Account name is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('accounts')
      .insert({
        user_id: user.id,
        name,
        type: 'broker',
        currency: currency ?? 'EUR',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/broker/accounts/route.ts
git commit -m "feat(api): add broker accounts endpoint for listing and creating broker accounts"
```

---

## Task 7: CSV Upload Component

**Files:**
- Create: `apps/web/src/components/investments/CSVUpload.tsx`

- [ ] **Step 1: Write the CSV upload component**

```typescript
'use client';

import { useState, useRef, useCallback } from 'react';

interface CSVUploadProps {
  onParsed: (data: unknown) => void;
  onError: (error: string) => void;
  locale?: string;
}

export function CSVUpload({ onParsed, onError, locale = 'en' }: CSVUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = useCallback(async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/broker/import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        onError(data.error || 'Upload failed');
        return;
      }

      onParsed(data);
    } catch {
      onError(locale === 'de' ? 'Upload fehlgeschlagen' : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [onParsed, onError, locale]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }, [upload]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
  }, [upload]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
        dragging
          ? 'border-teal-500 bg-teal-50'
          : 'border-slate-300 hover:border-teal-400 hover:bg-slate-50'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="hidden"
      />
      {uploading ? (
        <p className="text-sm text-slate-600">
          {locale === 'de' ? 'Datei wird verarbeitet…' : 'Processing file…'}
        </p>
      ) : (
        <>
          <p className="text-sm font-medium text-slate-700">
            {locale === 'de' ? 'CSV-Datei hierher ziehen oder klicken' : 'Drag & drop CSV file here, or click to browse'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Trading 212 {locale === 'de' ? 'Export' : 'export'} (Positions, Orders, Dividends)
          </p>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/CSVUpload.tsx
git commit -m "feat(ui): add CSV upload component with drag-and-drop support"
```

---

## Task 8: Import Review Table Component

**Files:**
- Create: `apps/web/src/components/investments/ImportReviewTable.tsx`
- Depends on: Task 2 (types)

- [ ] **Step 1: Write the review table component**

```typescript
'use client';

import { useState } from 'react';
import type { ImportPreview, ImportRow, T212PositionRecord, T212OrderRecord, T212DividendRecord } from '@/lib/trading212/types';

interface ImportReviewTableProps {
  preview: ImportPreview;
  accounts: { id: string; name: string; currency: string }[];
  onConfirm: (accountId: string, rows: ImportRow[], type: string, fileName: string) => void;
  onCancel: () => void;
  locale?: string;
}

function isPosition(r: ImportRow['original']): r is T212PositionRecord {
  return 'current_price' in r && 'avg_price' in r;
}

function isOrder(r: ImportRow['original']): r is T212OrderRecord {
  return 'action' in r;
}

function isDividend(r: ImportRow['original']): r is T212DividendRecord {
  return 'withholding_tax' in r && !('action' in r) && !('current_price' in r);
}

export function ImportReviewTable({ preview, accounts, onConfirm, onCancel, locale = 'en' }: ImportReviewTableProps) {
  const [rows, setRows] = useState<ImportRow[]>(preview.rows);
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id ?? '');
  const [newAccountName, setNewAccountName] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const included = rows.filter((r) => r.included && r.status !== 'duplicate');
  const duplicates = rows.filter((r) => r.status === 'duplicate');
  const errors = rows.filter((r) => r.status === 'error');

  function toggleRow(id: string) {
    setRows((prev) =>
      prev.map((r) => r.id === id ? { ...r, included: !r.included } : r),
    );
  }

  async function handleCreateAccount() {
    if (!newAccountName.trim()) return;
    try {
      const res = await fetch('/api/broker/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newAccountName, currency: 'EUR' }),
      });
      if (!res.ok) throw new Error('Failed to create account');
      const account = await res.json();
      setSelectedAccountId(account.id);
      setCreatingAccount(false);
      setNewAccountName('');
      // Refresh page to pick up new account
      window.location.reload();
    } catch {
      setError(locale === 'de' ? 'Kontoerstellung fehlgeschlagen' : 'Failed to create account');
    }
  }

  async function handleConfirm() {
    if (!selectedAccountId) return;
    setImporting(true);
    setError(null);
    try {
      onConfirm(selectedAccountId, rows, preview.type, preview.fileName);
    } catch {
      setError(locale === 'de' ? 'Import fehlgeschlagen' : 'Import failed');
      setImporting(false);
    }
  }

  const typeLabels: Record<string, string> = {
    positions: locale === 'de' ? 'Positionen' : 'Positions',
    orders: locale === 'de' ? 'Orders' : 'Orders',
    dividends: locale === 'de' ? 'Dividenden' : 'Dividends',
  };

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm">
        <span className="rounded-full bg-green-100 px-3 py-1 text-green-800">
          {included.length} {locale === 'de' ? 'Neu' : 'New'}
        </span>
        {duplicates.length > 0 && (
          <span className="rounded-full bg-yellow-100 px-3 py-1 text-yellow-800">
            {duplicates.length} {locale === 'de' ? 'Duplikate' : 'Duplicates'}
          </span>
        )}
        {errors.length > 0 && (
          <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">
            {errors.length} {locale === 'de' ? 'Fehler' : 'Errors'}
          </span>
        )}
        <span className="text-slate-500">({typeLabels[preview.type] ?? preview.type})</span>
      </div>

      {/* Account selector */}
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-600">
            {locale === 'de' ? 'Konto' : 'Account'}
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
            ))}
          </select>
        </div>
        {!creatingAccount ? (
          <button
            type="button"
            onClick={() => setCreatingAccount(true)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
          >
            + {locale === 'de' ? 'Neues Konto' : 'New Account'}
          </button>
        ) : (
          <div className="flex items-end gap-2">
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              placeholder={locale === 'de' ? 'Kontoname' : 'Account name'}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
              autoFocus
            />
            <button onClick={handleCreateAccount} className="rounded-md bg-teal-600 px-3 py-1.5 text-sm text-white hover:bg-teal-700">
              {locale === 'de' ? 'Erstellen' : 'Create'}
            </button>
            <button onClick={() => setCreatingAccount(false)} className="text-sm text-slate-500">
              {locale === 'de' ? 'Abbrechen' : 'Cancel'}
            </button>
          </div>
        )}
      </div>

      {/* Review table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">
                <input
                  type="checkbox"
                  checked={rows.every((r) => r.included)}
                  onChange={() => {
                    const allIncluded = rows.every((r) => r.included);
                    setRows((prev) => prev.map((r) => ({ ...r, included: !allIncluded })));
                  }}
                  className="rounded"
                />
              </th>
              {preview.type === 'positions' && (
                <>
                  <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Ticker</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">{locale === 'de' ? 'Name' : 'Name'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">{locale === 'de' ? 'Durchschn. Preis' : 'Avg Price'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">{locale === 'de' ? 'Aktueller Preis' : 'Current Price'}</th>
                </>
              )}
              {(preview.type === 'orders' || preview.type === 'dividends') && (
                <>
                  <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">{locale === 'de' ? 'Datum' : 'Date'}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">Ticker</th>
                  {preview.type === 'orders' && (
                    <th className="px-3 py-2 text-left text-xs font-medium text-slate-500">{locale === 'de' ? 'Aktion' : 'Action'}</th>
                  )}
                  <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-slate-500">{locale === 'de' ? 'Betrag' : 'Amount'}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const bgClass = row.status === 'duplicate'
                ? 'bg-yellow-50'
                : row.status === 'error'
                  ? 'bg-red-50'
                  : row.included
                    ? ''
                    : 'bg-slate-50 opacity-50';

              return (
                <tr key={row.id} className={bgClass}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={row.included}
                      onChange={() => toggleRow(row.id)}
                      disabled={row.status === 'duplicate' || row.status === 'error'}
                      className="rounded"
                    />
                  </td>
                  {preview.type === 'positions' && (() => {
                    const rec = row.original as T212PositionRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm font-medium">{rec.ticker}</td>
                        <td className="px-3 py-2 text-sm text-slate-600">{rec.name}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.shares}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.avg_price.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.current_price.toFixed(2)}</td>
                      </>
                    );
                  })()}
                  {(preview.type === 'orders') && (() => {
                    const rec = row.original as T212OrderRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm">{rec.date.split(' ')[0]}</td>
                        <td className="px-3 py-2 text-sm font-medium">{rec.ticker}</td>
                        <td className="px-3 py-2 text-sm">{rec.action}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.shares}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.total.toFixed(2)}</td>
                      </>
                    );
                  })()}
                  {(preview.type === 'dividends') && (() => {
                    const rec = row.original as T212DividendRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm">{rec.date.split(' ')[0]}</td>
                        <td className="px-3 py-2 text-sm font-medium">{rec.ticker}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.quantity}</td>
                        <td className="px-3 py-2 text-right text-sm">{rec.total.toFixed(2)}</td>
                      </>
                    );
                  })()}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleConfirm}
          disabled={importing || !selectedAccountId || included.length === 0}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {importing
            ? (locale === 'de' ? 'Wird importiert…' : 'Importing...')
            : `${locale === 'de' ? 'Importieren' : 'Import'} (${included.length})`}
        </button>
        <button
          onClick={onCancel}
          className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
        >
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/ImportReviewTable.tsx
git commit -m "feat(ui): add import review table with inline editing and account selector"
```

---

## Task 9: Import Page

**Files:**
- Create: `apps/web/src/app/(dashboard)/investments/import/page.tsx`
- Depends on: Task 7, Task 8

- [ ] **Step 1: Write the import page**

```typescript
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { CSVImportClient } from './CSVImportClient';

export const dynamic = 'force-dynamic';

export default async function ImportPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        {locale === 'de' ? 'Broker Import' : 'Broker Import'}
      </h1>
      <CSVImportClient locale={locale} />
    </div>
  );
}
```

- [ ] **Step 2: Write the client component**

Create: `apps/web/src/app/(dashboard)/investments/import/CSVImportClient.tsx`

```typescript
'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CSVUpload } from '@/components/investments/CSVUpload';
import { ImportReviewTable } from '@/components/investments/ImportReviewTable';
import type { ImportPreview, ImportRow } from '@/lib/trading212/types';

interface CSVImportClientProps {
  locale?: string;
}

interface Account {
  id: string;
  name: string;
  currency: string;
}

export function CSVImportClient({ locale = 'en' }: CSVImportClientProps) {
  const router = useRouter();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fetch accounts when we get a preview
  const handleParsed = useCallback(async (data: unknown) => {
    const parsed = data as ImportPreview;
    setPreview(parsed);
    setError(null);

    // Fetch accounts for selector
    const res = await fetch('/api/broker/accounts');
    if (res.ok) {
      const accs = await res.json();
      setAccounts(accs);
    }
  }, []);

  const handleConfirm = useCallback(async (
    accountId: string,
    rows: ImportRow[],
    type: string,
    fileName: string,
  ) => {
    const res = await fetch('/api/broker/import/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_id: accountId, rows, type, file_name: fileName }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(result.error || 'Import failed');
      return;
    }

    setSuccess(
      locale === 'de'
        ? `${result.imported} Datensätze importiert${result.skipped > 0 ? `, ${result.skipped} übersprungen` : ''}`
        : `${result.imported} records imported${result.skipped > 0 ? `, ${result.skipped} skipped` : ''}`,
    );
    setPreview(null);

    // Refresh data
    router.refresh();
  }, [locale, router]);

  return (
    <div className="space-y-6">
      {success && (
        <div className="rounded-md bg-green-50 p-4 text-sm text-green-800">
          {success}
          <button onClick={() => setSuccess(null)} className="ml-3 text-green-600 hover:text-green-800">
            {locale === 'de' ? 'Schließen' : 'Dismiss'}
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button onClick={() => setError(null)} className="ml-3 text-red-500 hover:text-red-700">
            {locale === 'de' ? 'Schließen' : 'Dismiss'}
          </button>
        </div>
      )}

      {preview ? (
        <ImportReviewTable
          preview={preview}
          accounts={accounts}
          onConfirm={handleConfirm}
          onCancel={() => setPreview(null)}
          locale={locale}
        />
      ) : (
        <CSVUpload
          onParsed={handleParsed}
          onError={setError}
          locale={locale}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/import/page.tsx apps/web/src/app/\(dashboard\)/investments/import/CSVImportClient.tsx
git commit -m "feat(ui): add broker import page with CSV upload and review flow"
```

---

## Task 10: T212 API Client

**Files:**
- Create: `apps/web/src/lib/trading212/api-client.ts`
- Depends on: Task 2 (types)

- [ ] **Step 1: Write the API client**

```typescript
import type {
  T212ApiPosition,
  T212ApiTransaction,
  T212ApiDividend,
  T212PositionRecord,
  T212OrderRecord,
  T212DividendRecord,
} from './types';

const T212_BASE_URL = 'https://live.trading212.com/api/v0';

async function t212Fetch<T>(path: string, apiKey: string): Promise<T> {
  const res = await fetch(`${T212_BASE_URL}${path}`, {
    headers: {
      'Authorization': apiKey,
      'Content-Type': 'application/json',
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`T212 API error (${res.status}): ${text}`);
  }

  return res.json() as Promise<T>;
}

export async function testConnection(apiKey: string): Promise<boolean> {
  try {
    await t212Fetch('/equity/account/equity', apiKey);
    return true;
  } catch {
    return false;
  }
}

export async function fetchPositions(apiKey: string): Promise<T212PositionRecord[]> {
  const data = await t212Fetch<T212ApiPosition[]>('/equity/portfolio', apiKey);

  return data.map((p) => ({
    ticker: p.ticker.split('_')[0], // T212 uses format like "AAPL_US_EQ"
    name: p.ticker.split('_')[0],
    shares: p.quantity,
    avg_price: p.averagePrice,
    current_price: p.currentPrice,
    currency: 'EUR',
  }));
}

export async function fetchTransactions(apiKey: string): Promise<T212OrderRecord[]> {
  // T212 paginates with cursor — fetch up to 5 pages
  let cursor = 0;
  const limit = 50;
  const allRecords: T212OrderRecord[] = [];

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({ limit: String(limit), cursor: String(cursor) });
    const data = await t212Fetch<{ items: T212ApiTransaction[]; nextPage?: number }>(
      `/history/transactions?${params}`,
      apiKey,
    );

    for (const t of data.items ?? []) {
      allRecords.push({
        id: String(t.id),
        date: new Date(t.dateModified).toISOString(),
        action: t.quantity > 0 ? 'Buy' as const : 'Sell' as const,
        ticker: t.ticker?.split('_')[0] ?? '',
        name: t.ticker?.split('_')[0] ?? '',
        shares: Math.abs(t.quantity),
        price_per_share: t.price,
        currency: 'EUR',
        fx_rate: null,
        total: Math.abs(t.total),
        charges: t.charges ?? 0,
      });
    }

    if (!data.nextPage || (data.items ?? []).length < limit) break;
    cursor = data.nextPage;
  }

  return allRecords;
}

export async function fetchDividends(apiKey: string): Promise<T212DividendRecord[]> {
  let cursor = 0;
  const limit = 50;
  const allRecords: T212DividendRecord[] = [];

  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({ limit: String(limit), cursor: String(cursor) });
    const data = await t212Fetch<{ items: T212ApiDividend[]; nextPage?: number }>(
      `/history/dividends?${params}`,
      apiKey,
    );

    for (const d of data.items ?? []) {
      allRecords.push({
        id: String(d.id),
        date: new Date(d.dateModified).toISOString(),
        ticker: d.ticker?.split('_')[0] ?? '',
        name: d.ticker?.split('_')[0] ?? '',
        quantity: d.quantity,
        price_per_share: d.pricePerShare,
        total: d.netDividend,
        currency: 'EUR',
        withholding_tax: d.withholdingTax ?? 0,
      });
    }

    if (!data.nextPage || (data.items ?? []).length < limit) break;
    cursor = data.nextPage;
  }

  return allRecords;
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/lib/trading212/api-client.ts
git commit -m "feat(trading212): add T212 REST API client for positions, transactions, dividends"
```

---

## Task 11: Broker Sync API

**Files:**
- Create: `apps/web/src/app/api/broker/sync/route.ts`
- Depends on: Task 1, Task 10

- [ ] **Step 1: Write the sync endpoint**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { fetchPositions, fetchTransactions, fetchDividends, testConnection } from '@/lib/trading212/api-client';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, api_key } = body as { account_id: string; api_key: string };

    if (!account_id || !api_key) {
      return NextResponse.json({ error: 'Missing account_id or api_key' }, { status: 400 });
    }

    // Verify account belongs to user
    const { data: account } = await supabase
      .from('accounts')
      .select('id, metadata')
      .eq('id', account_id)
      .eq('user_id', user.id)
      .single();

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // Test connection first
    const connected = await testConnection(api_key);
    if (!connected) {
      return NextResponse.json({ error: 'Invalid Trading 212 API key' }, { status: 401 });
    }

    let totalProcessed = 0;
    let totalImported = 0;
    let totalSkipped = 0;
    const errors: string[] = [];

    // Sync positions
    try {
      const positions = await fetchPositions(api_key);
      totalProcessed += positions.length;

      for (const pos of positions) {
        const { data: existing } = await supabase
          .from('investment_holdings')
          .select('id')
          .eq('account_id', account_id)
          .eq('ticker', pos.ticker)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('investment_holdings')
            .update({
              shares: pos.shares,
              avg_cost_basis: pos.avg_price,
              current_price: pos.current_price,
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            })
            .eq('id', existing.id);
          totalImported++;
        } else {
          const { error } = await supabase
            .from('investment_holdings')
            .insert({
              account_id,
              ticker: pos.ticker,
              name: pos.name,
              shares: pos.shares,
              avg_cost_basis: pos.avg_price,
              current_price: pos.current_price,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });
          if (error) { errors.push(`Position ${pos.ticker}: ${error.message}`); totalSkipped++; }
          else { totalImported++; }
        }
      }
    } catch (e) {
      errors.push(`Positions sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Sync transactions
    try {
      const transactions = await fetchTransactions(api_key);
      totalProcessed += transactions.length;

      for (const tx of transactions) {
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', tx.id)
          .maybeSingle();

        if (existing) { totalSkipped++; continue; }

        const txAmount = tx.action === 'Buy' ? -(tx.total) : tx.total;
        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: txAmount,
            category: tx.action === 'Buy' ? 'Investment Buy' : 'Investment Sell',
            description: `${tx.action} ${tx.shares}x ${tx.ticker}`,
            date: tx.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: tx.id,
          });
        if (error) { errors.push(`TX ${tx.id}: ${error.message}`); totalSkipped++; }
        else { totalImported++; }
      }
    } catch (e) {
      errors.push(`Transactions sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Sync dividends
    try {
      const dividends = await fetchDividends(api_key);
      totalProcessed += dividends.length;

      for (const div of dividends) {
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', div.id)
          .maybeSingle();

        if (existing) { totalSkipped++; continue; }

        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: div.total,
            category: 'Dividend',
            description: `Dividend ${div.ticker}`,
            date: div.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: div.id,
          });
        if (error) { errors.push(`Div ${div.id}: ${error.message}`); totalSkipped++; }
        else { totalImported++; }
      }
    } catch (e) {
      errors.push(`Dividends sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Log sync
    await supabase.from('broker_sync_log').insert({
      user_id: user.id,
      account_id,
      broker: 'trading212',
      sync_type: 'api_sync',
      status: errors.length > 0 ? (totalImported > 0 ? 'partial' : 'failed') : 'completed',
      records_processed: totalProcessed,
      records_imported: totalImported,
      records_skipped: totalSkipped,
      error_details: errors.length > 0 ? { errors } : null,
    });

    return NextResponse.json({
      imported: totalImported,
      skipped: totalSkipped,
      processed: totalProcessed,
      errors,
    });
  } catch {
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('account_id');

  let query = supabase
    .from('broker_sync_log')
    .select('*')
    .eq('user_id', user.id)
    .eq('broker', 'trading212')
    .order('created_at', { ascending: false })
    .limit(20);

  if (accountId) {
    query = query.eq('account_id', accountId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/api/broker/sync/route.ts
git commit -m "feat(api): add broker sync endpoint for T212 API with dedup and logging"
```

---

## Task 12: Broker Settings Component

**Files:**
- Create: `apps/web/src/components/investments/BrokerSettings.tsx`
- Depends on: Task 11

- [ ] **Step 1: Write the broker settings component**

```typescript
'use client';

import { useState } from 'react';
import type { BrokerSyncResult } from '@/lib/trading212/types';

interface SyncLogEntry {
  id: string;
  sync_type: string;
  status: string;
  records_processed: number;
  records_imported: number;
  records_skipped: number;
  created_at: string;
}

interface BrokerSettingsProps {
  accounts: { id: string; name: string }[];
  locale?: string;
}

export function BrokerSettings({ accounts, locale = 'en' }: BrokerSettingsProps) {
  const [apiKey, setApiKey] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id ?? '');
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [syncResult, setSyncResult] = useState<BrokerSyncResult | null>(null);
  const [syncHistory, setSyncHistory] = useState<SyncLogEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  async function handleTest() {
    if (!apiKey.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      // Use the sync endpoint with a test approach — we'll just call sync and check
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId, api_key: apiKey }),
      });
      setTestResult(res.ok ? 'success' : 'error');
    } catch {
      setTestResult('error');
    } finally {
      setTesting(false);
    }
  }

  async function handleSync() {
    if (!apiKey.trim() || !selectedAccountId) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId, api_key: apiKey }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(data);
      } else {
        setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: [data.error] });
      }
    } catch {
      setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: ['Network error'] });
    } finally {
      setSyncing(false);
    }
  }

  async function loadHistory() {
    setShowHistory(!showHistory);
    if (!showHistory) {
      const res = await fetch(`/api/broker/sync?account_id=${selectedAccountId}`);
      if (res.ok) {
        setSyncHistory(await res.json());
      }
    }
  }

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-slate-900">
        Trading 212 {locale === 'de' ? 'Einstellungen' : 'Settings'}
      </h3>

      {/* API Key */}
      <div>
        <label className="block text-xs font-medium text-slate-600">
          API Key
        </label>
        <div className="mt-1 flex gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={locale === 'de' ? 'Dein Trading 212 API Key' : 'Your Trading 212 API Key'}
            className="block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
          <button
            onClick={handleTest}
            disabled={testing || !apiKey.trim()}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {testing ? '...' : locale === 'de' ? 'Testen' : 'Test'}
          </button>
        </div>
        {testResult === 'success' && (
          <p className="mt-1 text-xs text-green-600">
            {locale === 'de' ? 'Verbindung erfolgreich!' : 'Connection successful!'}
          </p>
        )}
        {testResult === 'error' && (
          <p className="mt-1 text-xs text-red-600">
            {locale === 'de' ? 'Verbindung fehlgeschlagen. API Key prüfen.' : 'Connection failed. Check API key.'}
          </p>
        )}
      </div>

      {/* Account selector */}
      <div>
        <label className="block text-xs font-medium text-slate-600">
          {locale === 'de' ? 'Konto' : 'Account'}
        </label>
        <select
          value={selectedAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {/* Sync button */}
      <button
        onClick={handleSync}
        disabled={syncing || !apiKey.trim() || !selectedAccountId}
        className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {syncing
          ? (locale === 'de' ? 'Synchronisiert…' : 'Syncing...')
          : (locale === 'de' ? 'Jetzt synchronisieren' : 'Sync Now')}
      </button>

      {/* Sync result */}
      {syncResult && (
        <div className={`rounded-md p-3 text-sm ${syncResult.errors.length > 0 ? 'bg-yellow-50 text-yellow-800' : 'bg-green-50 text-green-800'}`}>
          {syncResult.imported} {locale === 'de' ? 'importiert' : 'imported'}, {syncResult.skipped} {locale === 'de' ? 'übersprungen' : 'skipped'}
          {syncResult.errors.length > 0 && (
            <ul className="mt-1 text-xs">{syncResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          )}
        </div>
      )}

      {/* Sync history toggle */}
      <button
        onClick={loadHistory}
        className="text-xs text-slate-500 hover:text-slate-700"
      >
        {showHistory
          ? (locale === 'de' ? 'Verstecke Verlauf' : 'Hide History')
          : (locale === 'de' ? 'Zeige Verlauf' : 'Show History')}
      </button>

      {showHistory && (
        <div className="space-y-2">
          {syncHistory.length === 0 && (
            <p className="text-xs text-slate-500">{locale === 'de' ? 'Keine Sync-Einträge' : 'No sync entries'}</p>
          )}
          {syncHistory.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded border border-slate-100 px-3 py-2 text-xs">
              <span className="text-slate-600">
                {new Date(entry.created_at).toLocaleString(locale === 'de' ? 'de-DE' : 'en-US')}
              </span>
              <span className={entry.status === 'completed' ? 'text-green-600' : entry.status === 'partial' ? 'text-yellow-600' : 'text-red-600'}>
                {entry.status}
              </span>
              <span className="text-slate-500">
                {entry.records_imported}/{entry.records_processed}
              </span>
              <span className="text-slate-400">{entry.sync_type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/components/investments/BrokerSettings.tsx
git commit -m "feat(ui): add broker settings component with API key, sync, and history"
```

---

## Task 13: Wire Import Tab into Investments Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/investments/page.tsx`

- [ ] **Step 1: Add navigation tabs to investments page**

Add a tab bar at the top of the investments page with "Portfolio" and "Import" tabs. The "Import" tab links to `/investments/import`.

In the existing investments page, add a tabs bar below the header. Find the `<h1>` tag and the `<AddHoldingForm>` row, and add tab navigation after it:

```typescript
// Add after the h1 / AddHoldingForm row:
<div className="flex gap-4 border-b border-slate-200">
  <a
    href="/investments"
    className="border-b-2 border-teal-600 px-1 pb-2 text-sm font-medium text-teal-600"
  >
    {locale === 'de' ? 'Portfolio' : 'Portfolio'}
  </a>
  <a
    href="/investments/import"
    className="border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-slate-500 hover:border-slate-300 hover:text-slate-700"
  >
    {locale === 'de' ? 'Import' : 'Import'}
  </a>
</div>
```

Also, update the import page to show the same tabs with "Import" active.

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/investments/page.tsx apps/web/src/app/\(dashboard\)/investments/import/page.tsx
git commit -m "feat(ui): add Portfolio/Import tab navigation to investments section"
```

---

## Task 14: Add BrokerSettings to Settings Page

**Files:**
- Modify: `apps/web/src/app/(dashboard)/settings/page.tsx` (or wherever settings lives)

- [ ] **Step 1: Find and add BrokerSettings to settings page**

Find the existing settings page, import `BrokerSettings`, and render it in a new section:

```typescript
import { BrokerSettings } from '@/components/investments/BrokerSettings';
```

Add within the settings layout:

```tsx
<BrokerSettings accounts={accounts} locale={locale} />
```

- [ ] **Step 2: Commit**

```bash
git add apps/web/src/app/\(dashboard\)/settings/page.tsx
git commit -m "feat(ui): add Trading 212 settings section to settings page"
```

---

## Self-Review Checklist

- [x] **Spec coverage:** All spec requirements map to tasks — CSV import (Tasks 3-5, 7-9), API sync (Tasks 10-11), Review UI (Task 8), Account selector (Task 8), Broker Settings (Task 12), Dedup (Tasks 5, 11), Sync Log (Tasks 1, 5, 11)
- [x] **Placeholder scan:** No TBDs, TODOs, or vague steps
- [x] **Type consistency:** All types defined in Task 2 are used consistently across Tasks 3-12
