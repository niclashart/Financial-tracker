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
