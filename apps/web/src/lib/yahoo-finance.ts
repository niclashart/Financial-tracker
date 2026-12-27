import YahooFinance from 'yahoo-finance2';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createConverter, normalizeQuoteCurrency, type CurrencyConverter } from '@financeos/core';
import type {
  StockQuote,
  CompanyProfile,
  StockChartData,
  TickerSearchResult,
  DividendData,
  CalendarEvent,
  NewsArticle,
  ChartRange,
} from '@financeos/core';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey', 'ripHistorical'] });

const CACHE_TTL: Record<string, number> = {
  quote: 15 * 60 * 1000,
  chart: 60 * 60 * 1000,
  profile: 24 * 60 * 60 * 1000,
  dividends: 60 * 60 * 1000,
  events: 60 * 60 * 1000,
  news: 30 * 60 * 1000,
  fx: 60 * 60 * 1000,
};

const YAHOO_TICKER_ALIASES: Record<string, string[]> = {
  VWCED: ['VWCE.DE'],
};

function yahooTickerCandidates(ticker: string) {
  const normalized = ticker.trim().toUpperCase();
  return [normalized, ...(YAHOO_TICKER_ALIASES[normalized] ?? [])];
}

function logoFromWebsite(website: string | null | undefined): string | null {
  if (!website) return null;
  const host = website.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
  return host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=96` : null;
}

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
  // Users may only read the shared cache, otherwise they could forge prices.
  const { error } = await createAdminClient()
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
  if (error) console.error(`Caching ${dataType} for ${ticker} failed:`, error.message);
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch {
    await new Promise((r) => setTimeout(r, 2000));
    return fn();
  }
}

async function firstCandidate<T>(ticker: string, load: (yahooTicker: string) => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (const yahooTicker of yahooTickerCandidates(ticker)) {
    try {
      return await load(yahooTicker);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

/** Value of one unit of `from` in `to`. Throws when Yahoo has no rate. */
async function getExchangeRate(from: string, to: string): Promise<number> {
  const source = normalizeQuoteCurrency(from);
  const target = normalizeQuoteCurrency(to);
  const factor = source.factor / target.factor;
  if (source.currency === target.currency) return factor;

  const pair = `${source.currency}${target.currency}=X`;
  const cached = await getCached<number>(pair, 'fx');
  if (cached) return cached * factor;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = (await withRetry(() => yahooFinance.quote(pair, {}, { validateResult: false }))) as any;
  const rate = q?.regularMarketPrice;
  if (typeof rate !== 'number' || !(rate > 0)) throw new Error(`No exchange rate for ${pair}`);
  await setCache(pair, 'fx', rate);
  return rate * factor;
}

/** Converter into `target` for all given currencies, plus those without a known rate. */
export async function loadConverter(
  target: string,
  currencies: (string | null | undefined)[],
): Promise<{ convert: CurrencyConverter; missing: string[] }> {
  const needed = [...new Set(currencies.flatMap((c) => (c ? [normalizeQuoteCurrency(c).currency] : [])))].filter(
    (currency) => currency !== target,
  );
  const rates: Record<string, number> = {};
  const missing: string[] = [];
  await Promise.all(
    needed.map(async (currency) => {
      try {
        rates[currency] = await getExchangeRate(currency, target);
      } catch (error) {
        console.error('Exchange rate lookup failed:', error);
        missing.push(currency);
      }
    }),
  );
  return { convert: createConverter(target, rates), missing };
}

export async function getQuote(ticker: string): Promise<StockQuote> {
  const cached = await getCached<StockQuote>(ticker, 'quote');
  if (cached) return cached;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = null;
  for (const yahooTicker of yahooTickerCandidates(ticker)) {
    try {
      const quote = (await withRetry(() =>
        yahooFinance.quote(yahooTicker, {}, { validateResult: false }),
      )) as any;
      if (typeof quote?.regularMarketPrice === 'number' && quote.regularMarketPrice > 0) {
        q = quote;
        break;
      }
    } catch {
      // Try next Yahoo symbol candidate.
    }
  }
  if (!q) throw new Error(`No quote data found for ${ticker}`);

  const result: StockQuote = {
    ticker,
    name: q.shortName ?? q.longName ?? ticker,
    price: q.regularMarketPrice ?? 0,
    change: q.regularMarketChange ?? 0,
    changePercent: q.regularMarketChangePercent ?? 0,
    currency: q.currency ?? 'USD',
    marketCap: q.marketCap ?? null,
    volume: q.regularMarketVolume ?? null,
    avgVolume: q.averageDailyVolume3Month ?? null,
    dayHigh: q.regularMarketDayHigh ?? null,
    dayLow: q.regularMarketDayLow ?? null,
    fiftyTwoWeekHigh: q.fiftyTwoWeekHigh ?? null,
    fiftyTwoWeekLow: q.fiftyTwoWeekLow ?? null,
    peRatio: q.trailingPE ?? null,
    eps: q.epsTrailingTwelveMonths ?? null,
    dividendYield: q.dividendYield ?? null, // already in percent, unlike summaryDetail.dividendYield
    dividendRate: q.dividendRate ?? null,
    exDividendDate: q.exDividendDate
      ? new Date(q.exDividendDate).toISOString().split('T')[0]
      : null,
    payoutRatio: q.payoutRatio ?? null,
    beta: q.beta ?? null,
    open: q.regularMarketOpen ?? null,
    previousClose: q.regularMarketPreviousClose ?? null,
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
    '1W': '30m',
    '1M': '1h',
    '3M': '1h',
    '6M': '1d',
    '1Y': '1d',
    '5Y': '1wk',
    MAX: '1mo',
  };

  const now = new Date();
  const period1Map: Record<ChartRange, Date> = {
    '1D': new Date(now.getTime() - 24 * 60 * 60 * 1000),
    '5D': new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    '1W': new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
    '1M': new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()),
    '3M': new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()),
    '6M': new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()),
    '1Y': new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
    '5Y': new Date(now.getFullYear() - 5, now.getMonth(), now.getDate()),
    MAX: new Date(1970, 0, 1),
  };

  let result: any = null;
  for (const yahooTicker of yahooTickerCandidates(ticker)) {
    try {
       
      const chart = (await withRetry(() =>
        yahooFinance.chart(yahooTicker, {
          period1: period1Map[range],
          period2: now,
          interval: intervalMap[range] as any,
        }),
      )) as any;
      if ((chart.quotes ?? []).some((q: any) => q.close !== null)) {
        result = chart;
        break;
      }
    } catch {
      // Try next Yahoo symbol candidate.
    }
  }
  if (!result) throw new Error(`No chart data found for ${ticker}`);

  const data: StockChartData[] = (result.quotes ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((q: any) => q.close !== null)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((q: any) => ({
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let s: any = null;
  for (const yahooTicker of yahooTickerCandidates(ticker)) {
    try {
       
      const summary = (await withRetry(() =>
        yahooFinance.quoteSummary(yahooTicker, {
          modules: ['assetProfile', 'price'],
        }),
      )) as any;
      if (summary?.price || summary?.assetProfile) {
        s = summary;
        break;
      }
    } catch {
      // Try next Yahoo symbol candidate.
    }
  }
  if (!s) throw new Error(`No profile data found for ${ticker}`);

  const website: string | null = s.assetProfile?.website ?? null;
  const logo = logoFromWebsite(website);

  const result: CompanyProfile = {
    ticker,
    name: s.price?.shortName ?? s.price?.longName ?? s.assetProfile?.name ?? ticker,
    description: s.assetProfile?.longBusinessSummary ?? null,
    sector: s.assetProfile?.sector ?? null,
    industry: s.assetProfile?.industry ?? null,
    employees: s.assetProfile?.fullTimeEmployees ?? null,
    website,
    country: s.assetProfile?.country ?? null,
    currency: s.price?.currency ?? 'USD',
    logo,
  };

  await setCache(ticker, 'profile', result);
  return result;
}

export async function getDividends(ticker: string): Promise<DividendData> {
  const cached = await getCached<DividendData>(ticker, 'dividends');
  if (cached) return cached;

  const { summary: s, hist } = await firstCandidate(ticker, async (yahooTicker) => {
    const [summary, hist] = await Promise.all([
      withRetry(() =>
        yahooFinance.quoteSummary(yahooTicker, { modules: ['summaryDetail', 'defaultKeyStatistics'] }),
      ),
      withRetry(() =>
        yahooFinance.historical(yahooTicker, {
          period1: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
          period2: new Date(),
          events: 'dividends', // without this only prices are returned
        }),
      ),
    ]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { summary: summary as any, hist: hist as any[] };
  });

  const dividendHistory = (hist ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((h: any) => h.dividends && h.dividends > 0)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((h: any) => ({
      date: h.date instanceof Date ? h.date.toISOString().split('T')[0] : String(h.date).split('T')[0],
      amount: h.dividends,
    }));

  const result: DividendData = {
    currentYield: s.summaryDetail?.dividendYield
      ? s.summaryDetail.dividendYield * 100
      : null,
    annualPayout: s.summaryDetail?.dividendRate ?? null,
    payoutRatio: s.defaultKeyStatistics?.payoutRatio ?? null,
    exDate: s.summaryDetail?.exDividendDate
      ? new Date(s.summaryDetail.exDividendDate).toISOString().split('T')[0]
      : null,
    payDate: s.summaryDetail?.dividendDate
      ? new Date(s.summaryDetail.dividendDate).toISOString().split('T')[0]
      : null,
    history: dividendHistory,
  };

  await setCache(ticker, 'dividends', result);
  return result;
}

export async function getEvents(ticker: string): Promise<CalendarEvent[]> {
  const cached = await getCached<CalendarEvent[]>(ticker, 'events');
  if (cached) return cached;

   
  const s = (await firstCandidate(ticker, (yahooTicker) =>
    withRetry(() => yahooFinance.quoteSummary(yahooTicker, { modules: ['calendarEvents', 'earningsTrend'] })),
  )) as any;

  const events: CalendarEvent[] = [];

  if (s.calendarEvents?.earnings?.earningsDate) {
    // Yahoo returns a list: one confirmed date or the start and end of an estimate.
    const raw = [s.calendarEvents.earnings.earningsDate].flat()[0];
    if (raw) {
      events.push({ type: 'earnings', date: new Date(raw).toISOString().split('T')[0], description: 'Earnings Report' });
    }
  }

  if (s.calendarEvents?.exDividendDate) {
    const dateStr = new Date(s.calendarEvents.exDividendDate).toISOString().split('T')[0];
    events.push({ type: 'ex_dividend', date: dateStr, description: 'Ex-Dividend Date' });
  }

  if (s.calendarEvents?.dividendDate) {
    const dateStr = new Date(s.calendarEvents.dividendDate).toISOString().split('T')[0];
    events.push({ type: 'dividend_payment', date: dateStr, description: 'Dividend Payment Date' });
  }

  await setCache(ticker, 'events', events);
  return events;
}

export async function getNews(ticker: string, count = 6): Promise<NewsArticle[]> {
  const cached = await getCached<NewsArticle[]>(ticker, 'news');
  if (cached) return cached.slice(0, count);

  const fetchCount = Math.max(count, 10);

   
  const result = (await withRetry(() =>
    yahooFinance.search(
      ticker,
      { quotesCount: 0, newsCount: fetchCount },
      { validateResult: false },
    ),
  )) as any;

  const news: NewsArticle[] = (result.news ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((n: any) => n?.title && n?.link)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((n: any) => {
      const publishedAt = n.providerPublishTime instanceof Date
        ? n.providerPublishTime.toISOString()
        : new Date(n.providerPublishTime ?? Date.now()).toISOString();

      return {
        id: n.uuid ?? `${ticker}-${n.link}`,
        ticker,
        title: n.title,
        publisher: n.publisher ?? 'Yahoo Finance',
        url: n.link,
        publishedAt,
        imageUrl: n.thumbnail?.resolutions?.[0]?.url ?? null,
        relatedTickers: n.relatedTickers ?? [],
      };
    });

  await setCache(ticker, 'news', news);
  return news.slice(0, count);
}

export async function searchTickers(query: string): Promise<TickerSearchResult[]> {
  if (!query || query.length < 1) return [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = (await yahooFinance.search(query)) as any;

  const quotes = (result.quotes ?? []).slice(0, 10);
  const logos = await Promise.all(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    quotes.map(async (q: any) => {
      try {
        const searchLogo = logoFromWebsite(q.website);
        if (searchLogo) return searchLogo;

         
        const summary = (await yahooFinance.quoteSummary(q.symbol, {
          modules: ['assetProfile'],
        })) as any;
        return logoFromWebsite(summary.assetProfile?.website);
      } catch {
        return null;
      }
    }),
  );

  return quotes
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((q: any, index: number) => ({
      symbol: q.symbol,
      name: q.shortname ?? q.longname ?? q.symbol,
      exchange: q.exchange ?? '',
      type: q.quoteType ?? '',
      thumbnail: q.thumbnail?.url ?? null,
      logo: logos[index],
    }));
}
