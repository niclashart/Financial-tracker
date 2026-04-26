import type {
  T212ApiPosition,
  T212ApiOrder,
  T212ApiDividend,
  T212PositionRecord,
  T212OrderRecord,
  T212DividendRecord,
  T212Credentials,
} from './types';

const T212_BASE_URL = 'https://live.trading212.com/api/v0';
const T212_DEMO_BASE_URL = 'https://demo.trading212.com/api/v0';

interface T212PaginatedResponse<T> {
  items: T[];
  nextPagePath?: string | null;
}

export class T212ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`Trading 212 API error (${status}): ${body || 'Trading 212 rejected the request'}`);
  }
}

function buildAuthorizationHeader(credentials: T212Credentials): string {
  const token = Buffer.from(`${credentials.apiKey}:${credentials.apiSecret}`, 'utf8').toString('base64');
  return `Basic ${token}`;
}

function getBaseUrl(credentials: T212Credentials): string {
  return credentials.environment === 'demo' ? T212_DEMO_BASE_URL : T212_BASE_URL;
}

function buildUrl(path: string, credentials: T212Credentials): string {
  if (path.startsWith('http')) return path;
  const baseUrl = getBaseUrl(credentials);
  if (path.startsWith('/api/v0/')) return `${baseUrl}${path.slice('/api/v0'.length)}`;
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

async function t212Fetch<T>(path: string, credentials: T212Credentials): Promise<T> {
  const res = await fetch(buildUrl(path, credentials), {
    headers: {
      'Authorization': buildAuthorizationHeader(credentials),
      'Content-Type': 'application/json',
    },
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new T212ApiError(res.status, text);
  }

  return res.json() as Promise<T>;
}

export async function testConnection(credentials: T212Credentials): Promise<{ ok: true } | { ok: false; error: string }> {
  const testPaths = ['/equity/account/summary', '/equity/account/cash', '/equity/account/info'];
  let lastError = 'Connection failed';

  for (const path of testPaths) {
    try {
      await t212Fetch(path, credentials);
      return { ok: true };
    } catch (error) {
      if (error instanceof T212ApiError) {
        lastError = `${error.status}: ${error.body || 'Trading 212 rejected the request'}`;
        if (error.status === 401 || error.status === 403) break;
      } else if (error instanceof Error) {
        lastError = error.message;
      }
    }
  }

  return { ok: false, error: lastError };
}

export async function fetchPositions(credentials: T212Credentials): Promise<T212PositionRecord[]> {
  const data = await t212Fetch<T212ApiPosition[]>('/equity/positions', credentials);

  return data.map((p) => ({
    ticker: (p.instrument?.ticker ?? '').split('_')[0],
    name: p.instrument?.name ?? (p.instrument?.ticker ?? '').split('_')[0],
    shares: p.quantity,
    avg_price: p.averagePricePaid,
    current_price: p.currentPrice,
    currency: p.instrument?.currency ?? 'EUR',
  }));
}

export async function fetchTransactions(credentials: T212Credentials): Promise<T212OrderRecord[]> {
  const limit = 50;
  const allRecords: T212OrderRecord[] = [];
  let path = `/equity/history/orders?${new URLSearchParams({ limit: String(limit) })}`;

  for (let page = 0; page < 5; page++) {
    const data = await t212Fetch<T212PaginatedResponse<T212ApiOrder>>(path, credentials);

    for (const t of data.items ?? []) {
      const ticker = t.order.instrument?.ticker ?? t.order.ticker ?? '';
      const quantity = Math.abs(t.fill?.quantity ?? t.order.filledQuantity ?? t.order.quantity ?? 0);
      const total = Math.abs(t.fill?.walletImpact?.netValue ?? t.order.filledValue ?? t.order.value ?? 0);
      allRecords.push({
        id: String(t.fill?.id ?? t.order.id),
        date: new Date(t.fill?.filledAt ?? t.order.createdAt).toISOString(),
        action: t.order.side === 'BUY' ? 'Buy' : 'Sell',
        ticker: ticker.split('_')[0],
        name: t.order.instrument?.name ?? ticker.split('_')[0],
        shares: quantity,
        price_per_share: t.fill?.price ?? (quantity ? total / quantity : 0),
        currency: t.fill?.walletImpact?.currency ?? t.order.currency ?? t.order.instrument?.currency ?? 'EUR',
        fx_rate: null,
        total,
        charges: 0,
      });
    }

    if (!data.nextPagePath) break;
    path = data.nextPagePath;
  }

  return allRecords;
}

export async function fetchDividends(credentials: T212Credentials): Promise<T212DividendRecord[]> {
  const limit = 50;
  const allRecords: T212DividendRecord[] = [];
  let path = `/equity/history/dividends?${new URLSearchParams({ limit: String(limit) })}`;

  for (let page = 0; page < 5; page++) {
    const data = await t212Fetch<T212PaginatedResponse<T212ApiDividend>>(path, credentials);

    for (const d of data.items ?? []) {
      const ticker = d.instrument?.ticker ?? d.ticker ?? '';
      allRecords.push({
        id: d.reference,
        date: new Date(d.paidOn).toISOString(),
        ticker: ticker.split('_')[0],
        name: d.instrument?.name ?? ticker.split('_')[0],
        quantity: d.quantity,
        price_per_share: d.grossAmountPerShare ?? 0,
        total: Math.abs(d.amount),
        currency: d.currency,
        withholding_tax: 0,
      });
    }

    if (!data.nextPagePath) break;
    path = data.nextPagePath;
  }

  return allRecords;
}
