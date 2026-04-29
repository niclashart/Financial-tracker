'use client';

import { useState, useEffect, useId } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChartRange } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

const RANGES: ChartRange[] = ['1M', '3M', '6M', '1Y', '5Y', 'MAX'];

interface Holding {
  ticker: string;
  shares: number;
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
  if (range === '1M' || range === '3M') {
    return d.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
  }
  return d.toLocaleDateString(dateLocale, { month: 'short', year: '2-digit' });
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

export function PortfolioValueChart({ holdings, transactions = [], currency = 'USD', locale = 'en' }: PortfolioValueChartProps) {
  const [range, setRange] = useState<ChartRange>('1Y');
  const gradientId = `portfolioGradient-${useId()}`;
  const [data, setData] = useState<{ timestamp: number; value: number }[]>([]);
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

    Promise.allSettled(
      tickers.map(async (ticker) => {
        const res = await fetch(
          `/api/stock/chart?ticker=${encodeURIComponent(ticker)}&range=${range}`
        );
        if (!res.ok) throw new Error(`Failed to fetch ${ticker}`);
        const json = await res.json();
<<<<<<< Updated upstream
        return { ticker: h.ticker, shares: h.shares, prices: json.data ?? [] };
=======
        return { ticker, prices: json.data ?? [] };
>>>>>>> Stashed changes
      })
    )
      .then((results) => {
        if (cancelled) return;

        const successfulResults = results
<<<<<<< Updated upstream
          .filter((result): result is PromiseFulfilledResult<{ ticker: string; shares: number; prices: { timestamp: number; close: number | null }[] }> => result.status === 'fulfilled')
=======
          .filter((result): result is PromiseFulfilledResult<{ ticker: string; prices: { timestamp: number; close: number | null }[] }> => result.status === 'fulfilled')
>>>>>>> Stashed changes
          .map((result) => result.value);

        if (successfulResults.length === 0) {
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

<<<<<<< Updated upstream
        // Build a map of date -> sum(shares * close) across all holdings
        const dateMap = new Map<number, number>();

        for (const result of successfulResults) {
          for (const point of result.prices) {
            const day = new Date(point.timestamp).setHours(0, 0, 0, 0);
            if (point.close == null) continue;
            const contribution = result.shares * point.close;
            dateMap.set(day, (dateMap.get(day) ?? 0) + contribution);
          }
=======
        const portfolioStart = getHoldingStart(holdings, transactions);
        const transactionsByTicker = new Map<string, InvestmentTransaction[]>();
        for (const tx of transactions) {
          const list = transactionsByTicker.get(tx.ticker) ?? [];
          list.push(tx);
          transactionsByTicker.set(tx.ticker, list);
>>>>>>> Stashed changes
        }

        const pricesByTicker = new Map<string, Map<number, number>>();
        const allDays = new Set<number>();
        for (const result of successfulResults) {
          const prices = new Map<number, number>();
          for (const point of result.prices) {
            if (point.close == null) continue;
            const day = toDay(point.timestamp);
            if (portfolioStart != null && day < portfolioStart) continue;
            prices.set(day, point.close);
            allDays.add(day);
          }
          pricesByTicker.set(result.ticker, prices);
        }

        const lastCloseByTicker = new Map<string, number>();
        const sortedDays = [...allDays].sort((a, b) => a - b);
        const merged = sortedDays
          .map((day) => {
            for (const [ticker, prices] of pricesByTicker) {
              const close = prices.get(day);
              if (close != null) lastCloseByTicker.set(ticker, close);
            }

            let value = 0;
            for (const ticker of tickers) {
              const shares = Math.max(0, sharesHeldOnDay(ticker, day, holdings, transactionsByTicker));
              const close = lastCloseByTicker.get(ticker);
              if (shares > 0 && close != null) value += shares * close;
            }

            return { timestamp: day, value };
          })
          .filter((point) => point.value > 0);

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
  }, [holdings, transactions, range]);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        </h3>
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

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#DA5427] border-t-transparent" />
        </div>
      ) : error ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#ef4444]">{error}</div>
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine Daten verfügbar' : 'No chart data available'}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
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
              labelFormatter={(ts) =>
                new Date(ts as number).toLocaleDateString(
                  locale === 'de' ? 'de-DE' : 'en-US',
                  { month: 'long', day: 'numeric', year: 'numeric' }
                )
              }
              formatter={(value: number) => [
                formatCurrency(value, currency, locale),
                locale === 'de' ? 'Portfoliowert' : 'Portfolio Value',
              ]}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#DA5427"
              strokeWidth={1.5}
              fill={`url(#${gradientId})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
