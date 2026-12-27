'use client';

import { useState, useEffect, useId } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChartRange } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

const RANGES: ChartRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'MAX'];
const BENCHMARKS = [
  { ticker: '^GSPC', label: 'S&P 500' },
  { ticker: 'URTH', label: 'MSCI World' },
  { ticker: '^IXIC', label: 'NASDAQ' },
  { ticker: '^GDAXI', label: 'DAX' },
];
const LIVE_PRICE_MAX_DEVIATION = 0.25;

interface Holding {
  ticker: string;
  shares: number;
  purchaseDate?: string | null;
  /** In the display currency. */
  currentPrice?: number | null;
  /** Today's value of one unit of the chart's currency in the display currency. */
  fxRate?: number | null;
}

interface InvestmentTransaction {
  ticker: string;
  shares: number;
  action: 'buy' | 'sell';
  date: string;
}

interface PortfolioValueChartProps {
  holdings: Holding[];
  transactions?: InvestmentTransaction[];
  currency?: string;
  locale?: string;
}

function formatDate(ts: number, range: ChartRange, locale: string) {
  const d = new Date(ts);
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';
  if (range === '1D') {
    return d.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });
  }
  if (range === '1W' || range === '5D' || range === '1M' || range === '3M') {
    return d.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
  }
  return d.toLocaleDateString(dateLocale, { month: 'short', year: '2-digit' });
}

function formatTooltipDate(ts: number, range: ChartRange, locale: string) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';
  const d = new Date(ts);
  if (range === '1D' || range === '1W' || range === '5D') {
    return d.toLocaleString(dateLocale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return d.toLocaleDateString(dateLocale, { month: 'long', day: 'numeric', year: 'numeric' });
}

function bucketTimestamp(timestamp: number, range: ChartRange) {
  if (range === '1D' || range === '1W' || range === '5D') return timestamp;

  return toDay(timestamp);
}

function currentSharesByTicker(holdings: Holding[]) {
  const shares = new Map<string, number>();
  for (const holding of holdings) {
    shares.set(holding.ticker, (shares.get(holding.ticker) ?? 0) + holding.shares);
  }
  return shares;
}

function buildValidTransactionsByTicker(
  holdings: Holding[],
  transactions: InvestmentTransaction[],
) {
  const currentShares = currentSharesByTicker(holdings);
  const transactionsByTicker = new Map<string, InvestmentTransaction[]>();

  for (const tx of transactions) {
    const list = transactionsByTicker.get(tx.ticker) ?? [];
    list.push(tx);
    transactionsByTicker.set(tx.ticker, list);
  }

  for (const [ticker, list] of transactionsByTicker) {
    const transactionShares = list.reduce(
      (sum, tx) => sum + (tx.action === 'buy' ? tx.shares : -tx.shares),
      0,
    );
    const holdingShares = currentShares.get(ticker) ?? 0;
    if (Math.abs(transactionShares - holdingShares) > 0.0001) {
      transactionsByTicker.delete(ticker);
    }
  }

  return transactionsByTicker;
}

function currentMarketValue(holdings: Holding[]) {
  return holdings.reduce((sum, holding) => {
    if (holding.currentPrice == null) return sum;
    return sum + holding.shares * holding.currentPrice;
  }, 0);
}

function currentPriceByTicker(holdings: Holding[]) {
  const prices = new Map<string, number>();
  for (const holding of holdings) {
    if (holding.currentPrice == null) continue;
    prices.set(holding.ticker, holding.currentPrice);
  }
  return prices;
}

function toDay(value: number | string) {
  return new Date(value).setHours(0, 0, 0, 0);
}

function getHoldingStart(holdings: Holding[], transactions: InvestmentTransaction[]) {
  const dates = [
    ...holdings.map((h) => h.purchaseDate).filter(Boolean).map((date) => toDay(date as string)),
    ...transactions.map((tx) => toDay(tx.date)),
  ].filter((date) => Number.isFinite(date));

  return dates.length > 0 ? Math.min(...dates) : null;
}

function sharesHeldOnDay(
  ticker: string,
  day: number,
  holdings: Holding[],
  transactionsByTicker: Map<string, InvestmentTransaction[]>,
) {
  const tickerTransactions = transactionsByTicker.get(ticker);

  if (tickerTransactions && tickerTransactions.length > 0) {
    return tickerTransactions.reduce((sum, tx) => {
      if (toDay(tx.date) > day) return sum;
      return sum + (tx.action === 'buy' ? tx.shares : -tx.shares);
    }, 0);
  }

  return holdings
    .filter((holding) => holding.ticker === ticker)
    .reduce((sum, holding) => {
      const purchaseDay = holding.purchaseDate ? toDay(holding.purchaseDate) : null;
      if (purchaseDay != null && day < purchaseDay) return sum;
      return sum + holding.shares;
    }, 0);
}

function benchmarkValueAt(
  timestamp: number,
  prices: Map<number, number>,
  firstClose: number | null,
  lastClose: { value: number | null },
) {
  const close = prices.get(timestamp);
  if (close != null) lastClose.value = close;
  return lastClose.value ?? firstClose;
}

function isPlausibleLiveValue(liveValue: number, historicalValue: number) {
  if (liveValue <= 0 || historicalValue <= 0) return false;
  return Math.abs(liveValue / historicalValue - 1) <= LIVE_PRICE_MAX_DEVIATION;
}

function formatPercent(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

export function PortfolioValueChart({ holdings, transactions = [], currency = 'USD', locale = 'en' }: PortfolioValueChartProps) {
  const [range, setRange] = useState<ChartRange>('1Y');
  const [benchmarkTicker, setBenchmarkTicker] = useState(BENCHMARKS[0].ticker);
  const gradientId = `portfolioGradient-${useId()}`;
  const [data, setData] = useState<{ timestamp: number; value: number; portfolioPerformance?: number; benchmarkValue?: number; benchmarkPerformance?: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (holdings.length === 0) {
      setData([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const tickers = [...new Set(holdings.map((h) => h.ticker).filter(Boolean))];

    Promise.allSettled([
      ...tickers.map(async (ticker) => {
        const res = await fetch(
          `/api/stock/chart?ticker=${encodeURIComponent(ticker)}&range=${range}`
        );
        if (!res.ok) throw new Error(`Failed to fetch ${ticker}`);
        const json = await res.json();
        return { ticker, prices: json.data ?? [], benchmark: false };
      }),
      (async () => {
        const res = await fetch(
          `/api/stock/chart?ticker=${encodeURIComponent(benchmarkTicker)}&range=${range}`
        );
        if (!res.ok) throw new Error(`Failed to fetch ${benchmarkTicker}`);
        const json = await res.json();
        return { ticker: benchmarkTicker, prices: json.data ?? [], benchmark: true };
      })(),
    ])
      .then((results) => {
        if (cancelled) return;

        const successfulResults = results
          .filter((result): result is PromiseFulfilledResult<{ ticker: string; prices: { timestamp: number; close: number | null }[]; benchmark: boolean }> => result.status === 'fulfilled')
          .map((result) => result.value);
        const successfulHoldings = successfulResults.filter((result) => !result.benchmark);
        const benchmarkResult = successfulResults.find((result) => result.benchmark);

        if (successfulHoldings.length === 0) {
          const failedTickers = results
            .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
            .map((result) => result.reason instanceof Error ? result.reason.message.replace('Failed to fetch ', '') : null)
            .filter(Boolean)
            .join(', ');
          setError(failedTickers ? `Failed to fetch ${failedTickers}` : 'Failed to fetch chart data');
          setData([]);
          setLoading(false);
          return;
        }

        const portfolioStart = getHoldingStart(holdings, transactions);
        const transactionsByTicker = buildValidTransactionsByTicker(holdings, transactions);

        const pricesByTicker = new Map<string, Map<number, number>>();
        const firstCloseByTicker = new Map<string, number>();
        const portfolioDays = new Set<number>();
        const fxRates = new Map(holdings.map((holding) => [holding.ticker, holding.fxRate]));
        for (const result of successfulHoldings) {
          const fxRate = fxRates.get(result.ticker);
          // Without a rate the closes cannot be added up; the current price is used instead.
          if (fxRate == null) continue;
          const prices = new Map<number, number>();
          for (const point of result.prices) {
            if (point.close == null) continue;
            const bucket = bucketTimestamp(point.timestamp, range);
            if (portfolioStart != null && toDay(bucket) < portfolioStart) continue;
            prices.set(bucket, point.close * fxRate);
            portfolioDays.add(bucket);
          }
          const firstClose = [...prices.entries()].sort((a, b) => a[0] - b[0])[0]?.[1];
          if (firstClose != null) firstCloseByTicker.set(result.ticker, firstClose);
          pricesByTicker.set(result.ticker, prices);
        }

        const benchmarkPrices = new Map<number, number>();
        for (const point of benchmarkResult?.prices ?? []) {
          if (point.close == null) continue;
          const bucket = bucketTimestamp(point.timestamp, range);
          if (portfolioStart != null && toDay(bucket) < portfolioStart) continue;
          benchmarkPrices.set(bucket, point.close);
        }
        const firstBenchmarkClose = [...benchmarkPrices.entries()].sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
        const lastBenchmarkClose = { value: null as number | null };
        const lastCloseByTicker = new Map<string, number>();
        const liveValue = currentMarketValue(holdings);
        const livePrices = currentPriceByTicker(holdings);
        const liveValueByTicker = new Map<string, number>();
        const liveWeights = new Map<string, number>();
        for (const holding of holdings) {
          const price = livePrices.get(holding.ticker);
          if (price == null) continue;
          liveValueByTicker.set(holding.ticker, (liveValueByTicker.get(holding.ticker) ?? 0) + (holding.shares * price));
        }
        for (const [ticker, value] of liveValueByTicker) {
          if (liveValue > 0) liveWeights.set(ticker, value / liveValue);
        }
        for (const ticker of tickers) {
          const price = livePrices.get(ticker);
          if (!firstCloseByTicker.has(ticker) && price != null) firstCloseByTicker.set(ticker, price);
        }
        const sortedDays = [...portfolioDays].sort((a, b) => a - b);
        const portfolioPoints = sortedDays
          .map((timestamp, index) => {
            for (const [ticker, prices] of pricesByTicker) {
              const close = prices.get(timestamp);
              if (close != null) lastCloseByTicker.set(ticker, close);
            }

            const isLatestPoint = index === sortedDays.length - 1;
            let value = 0;
            for (const ticker of tickers) {
              const shares = Math.max(0, sharesHeldOnDay(ticker, timestamp, holdings, transactionsByTicker));
              const close = lastCloseByTicker.get(ticker) ?? firstCloseByTicker.get(ticker);
              if (shares > 0 && close != null) value += shares * close;
            }
            const historicalValue = value;
            const displayValue = isLatestPoint && isPlausibleLiveValue(liveValue, historicalValue)
              ? liveValue
              : historicalValue;
            const portfolioPerformance = tickers.reduce((sum, ticker) => {
              const baseClose = firstCloseByTicker.get(ticker);
              const close = isLatestPoint
                ? livePrices.get(ticker) ?? lastCloseByTicker.get(ticker) ?? baseClose
                : lastCloseByTicker.get(ticker) ?? baseClose;
              const weight = liveWeights.get(ticker) ?? 0;
              if (baseClose == null || close == null || baseClose <= 0) return sum;
              return sum + weight * ((close / baseClose) - 1) * 100;
            }, 0);

            return {
              timestamp,
              value: displayValue,
              portfolioPerformance,
              benchmarkClose: benchmarkValueAt(timestamp, benchmarkPrices, firstBenchmarkClose, lastBenchmarkClose),
            };
          })
          .filter((point) => point.value > 0);
        const firstPortfolioValue = portfolioPoints[0]?.value ?? null;
        const benchmarkBase = portfolioPoints.find((point) => point.benchmarkClose != null)?.benchmarkClose ?? null;
        const merged = portfolioPoints.map(({ benchmarkClose, ...point }) => ({
          ...point,
          ...(firstPortfolioValue != null && benchmarkBase != null && benchmarkClose != null
            ? {
                benchmarkValue: firstPortfolioValue * (benchmarkClose / benchmarkBase),
                benchmarkPerformance: ((benchmarkClose / benchmarkBase) - 1) * 100,
              }
            : {}),
        }));

        setData(merged);
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [holdings, transactions, range, benchmarkTicker]);

  const benchmarkLabel = BENCHMARKS.find((benchmark) => benchmark.ticker === benchmarkTicker)?.label ?? benchmarkTicker;
  const lastPoint = data[data.length - 1];
  const portfolioReturn = lastPoint?.portfolioPerformance ?? null;
  const benchmarkReturn = lastPoint?.benchmarkPerformance ?? null;
  const relativeReturn = portfolioReturn != null && benchmarkReturn != null ? portfolioReturn - benchmarkReturn : null;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={benchmarkTicker}
            onChange={(event) => setBenchmarkTicker(event.target.value)}
            className="h-7 rounded border border-white/[0.08] bg-[#111] px-2 text-xs text-white/[0.7] outline-none"
            aria-label={locale === 'de' ? 'Benchmark' : 'Benchmark'}
          >
            {BENCHMARKS.map((benchmark) => (
              <option key={benchmark.ticker} value={benchmark.ticker}>{benchmark.label}</option>
            ))}
          </select>
          <div className="flex gap-1 overflow-x-auto">
            {RANGES.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                  range === r
                    ? 'bg-[#DA5427] text-white'
                    : 'text-white/[0.5] hover:bg-white/[0.06]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#DA5427] border-t-transparent" />
        </div>
      ) : error ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#ef4444]">{locale === 'de' ? 'Kursdaten konnten nicht geladen werden.' : error}</div>
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine Daten verfügbar' : 'No chart data available'}
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <span className="text-white/[0.45]">
              {locale === 'de' ? 'Portfolio' : 'Portfolio'}{' '}
              <span className={portfolioReturn != null && portfolioReturn >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}>
                {portfolioReturn != null ? formatPercent(portfolioReturn) : '-'}
              </span>
            </span>
            <span className="text-white/[0.45]">
              {benchmarkLabel}{' '}
              <span className={benchmarkReturn != null && benchmarkReturn >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}>
                {benchmarkReturn != null ? formatPercent(benchmarkReturn) : '-'}
              </span>
            </span>
            <span className="text-white/[0.45]">
              {locale === 'de' ? 'Alpha' : 'Alpha'}{' '}
              <span className={relativeReturn != null && relativeReturn >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}>
                {relativeReturn != null ? formatPercent(relativeReturn) : '-'}
              </span>
            </span>
          </div>
          <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={data}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#DA5427" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#DA5427" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="timestamp"
              tickFormatter={(ts) => formatDate(ts, range, locale)}
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
              axisLine={false}
              tickLine={false}
              minTickGap={40}
            />
            <YAxis
              yAxisId="portfolio"
              domain={['auto', 'auto']}
              tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.35)' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => formatCurrency(v, currency, locale)}
              width={80}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px',
                backgroundColor: 'rgba(255,255,255,0.03)',
                color: 'rgba(255,255,255,0.9)',
              }}
              labelFormatter={(ts) => formatTooltipDate(ts as number, range, locale)}
              formatter={(_value: number, name, item) => {
                if (name === benchmarkLabel) {
                  const performance = typeof item.payload?.benchmarkPerformance === 'number'
                    ? formatPercent(item.payload.benchmarkPerformance)
                    : '-';
                  return [performance, `${benchmarkLabel} Performance`];
                }

                const portfolioPerformance = typeof item.payload?.portfolioPerformance === 'number'
                  ? formatPercent(item.payload.portfolioPerformance)
                  : '-';
                return [
                  portfolioPerformance,
                  locale === 'de' ? 'Portfolio Performance' : 'Portfolio Performance',
                ];
              }}
            />
            <Line
              yAxisId="portfolio"
              type="monotone"
              dataKey="benchmarkValue"
              stroke="#94a3b8"
              strokeDasharray="4 4"
              strokeWidth={1.4}
              dot={false}
              name={benchmarkLabel}
            />
            <Area
              yAxisId="portfolio"
              type="monotone"
              dataKey="value"
              stroke="#DA5427"
              strokeWidth={1.5}
              fill={`url(#${gradientId})`}
              name={locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
            />
          </ComposedChart>
        </ResponsiveContainer>
        </>
      )}
    </div>
  );
}
