# Trading 212 Integration

## Overview

Integrate Trading 212 as a broker source in FinanceOS. Users can import investment data via CSV upload (with review before saving) and optionally connect the Trading 212 API for automated sync.

## Goals

- CSV import of Trading 212 positions, transactions, and dividends
- Review UI to verify/edit data before importing
- Trading 212 REST API integration for automated sync
- Flexible account assignment (new or existing account)
- Deduplication of imported data

## Data Model Changes

### accounts table
- Add `broker` as a new account type (alongside bank, investment, etc.)

### investment_holdings table
- Add `broker` column (text, e.g. "trading212")
- Add `broker_account_id` column (text, nullable) — links holding to broker-specific account identifier

### transactions table
- Add `broker` column (text, nullable)
- Add `broker_transaction_id` column (text, nullable) — broker's unique ID for deduplication

### New table: broker_sync_log
Tracks every import/sync operation for auditability.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | FK to auth.users |
| account_id | uuid | FK to accounts |
| broker | text | e.g. "trading212" |
| sync_type | text | "csv_upload" or "api_sync" |
| status | text | "completed", "partial", "failed" |
| records_processed | integer | Total records found |
| records_imported | integer | Records actually saved |
| records_skipped | integer | Duplicates or errors |
| file_name | text | CSV filename (for uploads) |
| error_details | jsonb | Per-row errors if any |
| created_at | timestamptz | When sync ran |

## CSV Import

### Supported CSV Types

Trading 212 provides exports for:
1. **Positions** — Current holdings with ticker, shares, avg price, current value, P&L
2. **Orders** — Buy/sell transactions with date, ticker, shares, price, fees
3. **Dividends** — Dividend payments with date, ticker, amount per share, total, tax

The parser auto-detects the CSV type based on column headers.

### Import Flow

1. **Upload** — User drags/drops or selects one or more CSV files on the Import page
2. **Parsing** — Backend parses CSV(s), auto-detects type, maps to FinanceOS model
3. **Preview** — Frontend shows parsed data in an editable table:
   - Each row shows mapped fields (ticker, shares, price, date, etc.)
   - Duplicates are flagged (matched by ticker + date + amount or broker_transaction_id)
   - User selects target account (existing or create new)
4. **Review** — User can:
   - Edit individual rows inline
   - Toggle rows to include/exclude
   - See summary (X new, Y duplicates, Z errors)
5. **Confirm** — On submit, validated rows are written to DB in a transaction
6. **Log** — broker_sync_log entry created with results

### CSV Field Mapping

**Positions CSV:**
| T212 Column | FinanceOS Field |
|-------------|----------------|
| Ticker | investment_holdings.ticker |
| Shares/Quantity | investment_holdings.shares |
| Average Price | investment_holdings.avg_cost_basis |
| Current Price | investment_holdings.current_price |
| Result (P&L) | computed, not stored directly |

**Orders CSV:**
| T212 Column | FinanceOS Field |
|-------------|----------------|
| Date/Time | transactions.date |
| Ticker | transactions.related ticker -> holdings |
| Quantity | transactions.quantity |
| Price | transactions.amount |
| Type (Buy/Sell) | transactions.type |
| FX Rate | transactions.metadata |

**Dividends CSV:**
| T212 Column | FinanceOS Field |
|-------------|----------------|
| Date/Time | transactions.date |
| Ticker | transactions.related ticker |
| Total Amount | transactions.amount |
| Tax | transactions.metadata |
| transactions.type = "dividend" | |

## Trading 212 API Integration

### Authentication

- User provides Trading 212 API key in Settings
- API key stored encrypted in the accounts table metadata
- Key never exposed to frontend after initial save

### API Endpoints Used

| Purpose | T212 Endpoint | Sync Frequency |
|---------|--------------|----------------|
| Current positions | `/equity/account/equity` | On demand + periodic |
| Transaction history | `/history/transactions` | On demand + periodic |
| Dividend history | `/history/dividends` | On demand + periodic |

### Sync Flow

1. User clicks "Sync Now" button or scheduled sync triggers
2. Backend fetches data from T212 API using stored API key
3. New records identified via `broker_transaction_id` (not yet in DB)
4. Positions updated (shares, current_price) or created if new
5. Transactions/Dividends inserted if not already present
6. broker_sync_log entry created

### Deduplication

- CSV and API imports share the same dedup logic
- Match by `broker_transaction_id` for transactions/dividends
- Match by `account_id + ticker` for positions (upsert)
- If a position exists with same ticker in same account, update shares and avg_cost_basis

## UI Components

### Broker Import Page
- New tab "Import" under the Investments section
- URL: `/investments/import`

### Upload Area
- Drag-and-drop zone for CSV files
- Supports multiple files at once
- Shows upload progress and parse status

### Review Table
- Sortable, filterable table of parsed records
- Inline editing for each cell
- Toggle rows on/off
- Color coding: green (new), yellow (duplicate), red (error)
- Summary bar: "12 new | 3 duplicates | 1 error"

### Account Selector
- Dropdown to pick existing account or "Create new"
- New account form: name, currency, type (broker)

### Broker Settings
- Under existing Settings page
- Trading 212 section with API key input
- "Test Connection" button
- Last sync timestamp
- "Sync Now" button

### Sync Status Indicator
- Small badge/icon next to broker account name
- Shows last sync time
- Click to view sync history

## Implementation Order

1. Database migration (new columns, new table, account type)
2. CSV parser (T212-specific, auto-detect type)
3. Import API endpoint (upload, parse, store)
4. Review UI (upload, preview table, account selection)
5. Import confirmation flow (save to DB, log)
6. T212 API client (auth, fetch positions/transactions/dividends)
7. API sync endpoint (fetch, deduplicate, store)
8. Broker settings UI (API key, sync controls)
