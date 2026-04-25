import yahooFinance from 'yahoo-finance2';
import { createClient } from '@/lib/supabase/server';
import type {
  StockQuote,
  CompanyProfile,
  StockChartData,
  TickerSearchResult,
  DividendData,
  CalendarEvent,
  ChartRange,
} from '@financeos/core';

const CACHE_TTL: Record<string, number> = {
  quote: 15 * 60 * 1000,
  chart: 60 * 60 * 1000,
  profile: 24 * 60 * 60 * 1000,
  dividends: 60 * 60 * 1000,
  events: 60 * 60 * 1000,
};

async function getCached<T>(ticker: string, dataType: string): Promise<T | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('stock_data_cache')
    .select('data')
    .eq('ticker', ticker)
    .eq('data_type', dataType)
    .gt('expires_at', new Date().toISOString())
    .single();
  return data ? (data.data as T) : null;
}

async function setCache(ticker: string, dataType: string, data: unknown): Promise<void> {
  const ttl = CACHE_TTL[dataType] ?? 60 * 60 * 1000;
  const supabase = await createClient();
  await supabase
    .from('stock_data_cache')
    .upsert(
      {
        ticker,
        data_type: dataType,
        data,
        fetched_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + ttl).toISOString(),
      },
      { onConflict: 'ticker,data_type' },
    );
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch {
    await new Promise((r) => setTimeout(r, 2000));
    return fn();
  }
}

export async function getQuote(ticker: string): Promise<StockQuote> {
  const cached = await getCached<StockQuote>(ticker, 'quote');
  if (cached) return cached;

  const quote = await withRetry(() =>
    yahooFinance.quote(ticker, {}, { validateResult: false }),
  );

  const result: StockQuote = {
    ticker,
    name: quote.shortName ?? quote.longName ?? ticker,
    price: quote.regularMarketPrice ?? 0,
    change: quote.regularMarketChange ?? 0,
    changePercent: quote.regularMarketChangePercent ?? 0,
    currency: quote.currency ?? 'USD',
    marketCap: quote.marketCap ?? null,
    volume: quote.regularMarketVolume ?? null,
    avgVolume: quote.averageDailyVolume3Month ?? null,
    dayHigh: quote.regularMarketDayHigh ?? null,
    dayLow: quote.regularMarketDayLow ?? null,
    fiftyTwoWeekHigh: quote.fiftyTwoWeekHigh ?? null,
    fiftyTwoWeekLow: quote.fiftyTwoWeekLow ?? null,
    peRatio: quote.trailingPE ?? null,
    eps: quote.epsTrailingTwelveMonths ?? null,
    dividendYield: quote.dividendYield ? quote.dividendYield * 100 : null,
    dividendRate: quote.dividendRate ?? null,
    exDividendDate: quote.exDividendDate
      ? new Date(quote.exDividendDate).toISOString().split('T')[0]
      : null,
    payoutRatio: quote.payoutRatio ?? null,
    beta: quote.beta ?? null,
    open: quote.regularMarketOpen ?? null,
    previousClose: quote.regularMarketPreviousClose ?? null,
  };

  await setCache(ticker, 'quote', result);
  return result;
}

export async function getChart(
  ticker: string,
  range: ChartRange,
): Promise<StockChartData[]> {
  const cacheKey = `chart_${range}`;
  const cached = await getCached<StockChartData[]>(ticker, cacheKey);
  if (cached) return cached;

  const intervalMap: Record<ChartRange, string> = {
    '1D': '5m',
    '5D': '15m',
    '1M': '1h',
    '3M': '1h',
    '6M': '1d',
    '1Y': '1d',
    '5Y': '1wk',
    MAX: '1mo',
  };

  const periodMap: Record<ChartRange, string> = {
    '1D': '1d',
    '5D': '5d',
    '1M': '1mo',
    '3M': '3mo',
    '6M': '6mo',
    '1Y': '1y',
    '5Y': '5y',
    MAX: 'max',
  };

  const result = await withRetry(() =>
    yahooFinance.chart(ticker, {
      period: periodMap[range] as yahooFinance.ChartOptions['period'],
      interval: intervalMap[range] as yahooFinance.ChartOptions['interval'],
    }),
  );

  const data: StockChartData[] = (result.quotes ?? [])
    .filter((q) => q.close !== null)
    .map((q) => ({
      timestamp: q.date instanceof Date ? q.date.getTime() : new Date(q.date).getTime(),
      open: q.open ?? 0,
      high: q.high ?? 0,
      low: q.low ?? 0,
      close: q.close ?? 0,
      volume: q.volume ?? 0,
    }));

  await setCache(ticker, cacheKey, data);
  return data;
}

export async function getProfile(ticker: string): Promise<CompanyProfile> {
  const cached = await getCached<CompanyProfile>(ticker, 'profile');
  if (cached) return cached;

  const summary = await withRetry(() =>
    yahooFinance.quoteSummary(ticker, {
      modules: ['assetProfile', 'price'],
    }),
  );

  const website = summary.assetProfile?.website ?? null;
  const logo = website
    ? `https://logo.clearbit.com/${website.replace(/^https?:\/\//, '').replace(/\/.*$/, '')}`
    : null;

  const result: CompanyProfile = {
    ticker,
    name:
      summary.price?.shortName ?? summary.price?.longName ?? summary.assetProfile?.name ?? ticker,
    description: summary.assetProfile?.longBusinessSummary ?? null,
    sector: summary.assetProfile?.sector ?? null,
    industry: summary.assetProfile?.industry ?? null,
    employees: summary.assetProfile?.fullTimeEmployees ?? null,
    website,
    country: summary.assetProfile?.country ?? null,
    currency: summary.price?.currency ?? 'USD',
    logo,
  };

  await setCache(ticker, 'profile', result);
  return result;
}

export async function getDividends(ticker: string): Promise<DividendData> {
  const cached = await getCached<DividendData>(ticker, 'dividends');
  if (cached) return cached;

  const [summary, history] = await Promise.all([
    withRetry(() =>
      yahooFinance.quoteSummary(ticker, {
        modules: ['summaryDetail', 'defaultKeyStatistics'],
      }),
    ),
    withRetry(() =>
      yahooFinance.historical(ticker, {
        period1: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        period2: new Date(),
      }),
    ),
  ]);

  const dividendHistory = history
    .filter((h) => h.dividends && h.dividends > 0)
    .map((h) => ({
      date: h.date instanceof Date ? h.date.toISOString().split('T')[0] : String(h.date).split('T')[0],
      amount: h.dividends!,
    }));

  const result: DividendData = {
    currentYield: summary.summaryDetail?.dividendYield
      ? summary.summaryDetail.dividendYield * 100
      : null,
    annualPayout: summary.summaryDetail?.dividendRate ?? null,
    payoutRatio: summary.defaultKeyStatistics?.payoutRatio ?? null,
    exDate: summary.summaryDetail?.exDividendDate
      ? new Date(summary.summaryDetail.exDividendDate).toISOString().split('T')[0]
      : null,
    payDate: summary.summaryDetail?.dividendDate
      ? new Date(summary.summaryDetail.dividendDate).toISOString().split('T')[0]
      : null,
    history: dividendHistory,
  };

  await setCache(ticker, 'dividends', result);
  return result;
}

export async function getEvents(ticker: string): Promise<CalendarEvent[]> {
  const cached = await getCached<CalendarEvent[]>(ticker, 'events');
  if (cached) return cached;

  const summary = await withRetry(() =>
    yahooFinance.quoteSummary(ticker, {
      modules: ['calendarEvents', 'earningsTrend'],
    }),
  );

  const events: CalendarEvent[] = [];

  if (summary.calendarEvents?.earnings?.earningsDate) {
    const dates = summary.calendarEvents.earnings.earningsDate;
    const dateStr =
      dates.raw instanceof Date
        ? dates.raw.toISOString().split('T')[0]
        : String(dates.raw ?? dates).split('T')[0];
    events.push({ type: 'earnings', date: dateStr, description: 'Earnings Report' });
  }

  if (summary.calendarEvents?.exDividendDate) {
    const dateStr = new Date(summary.calendarEvents.exDividendDate)
      .toISOString()
      .split('T')[0];
    events.push({ type: 'ex_dividend', date: dateStr, description: 'Ex-Dividend Date' });
  }

  if (summary.calendarEvents?.dividendDate) {
    const dateStr = new Date(summary.calendarEvents.dividendDate)
      .toISOString()
      .split('T')[0];
    events.push({ type: 'dividend_payment', date: dateStr, description: 'Dividend Payment Date' });
  }

  await setCache(ticker, 'events', events);
  return events;
}

export async function searchTickers(query: string): Promise<TickerSearchResult[]> {
  if (!query || query.length < 1) return [];
  const result = await yahooFinance.search(query);
  return (result.quotes ?? []).slice(0, 10).map((q) => ({
    symbol: q.symbol,
    name: q.shortname ?? q.longname ?? q.symbol,
    exchange: q.exchange ?? '',
    type: q.quoteType ?? '',
  }));
}

export async function refreshHoldingsPrices(
  ticker: string,
  userId: string,
): Promise<void> {
  try {
    const quote = await getQuote(ticker);
    const supabase = await createClient();
    await supabase
      .from('investment_holdings')
      .update({
        current_price: quote.price,
        name: quote.name,
        last_updated: new Date().toISOString(),
      })
      .eq('ticker', ticker);
  } catch {
    // Silently fail — price updates are non-critical
  }
}
