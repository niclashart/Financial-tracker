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

interface PortfolioValueChartProps {
  holdings: Holding[];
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

export function PortfolioValueChart({ holdings, currency = 'USD', locale = 'en' }: PortfolioValueChartProps) {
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

    Promise.allSettled(
      holdings.filter((h) => h.ticker).map(async (h) => {
        const res = await fetch(
          `/api/stock/chart?ticker=${encodeURIComponent(h.ticker)}&range=${range}`
        );
        if (!res.ok) throw new Error(`Failed to fetch ${h.ticker}`);
        const json = await res.json();
        return { ticker: h.ticker, shares: h.shares, prices: json.data ?? [] };
      })
    )
      .then((results) => {
        if (cancelled) return;

        const successfulResults = results
          .filter((result): result is PromiseFulfilledResult<{ ticker: string; shares: number; prices: { timestamp: number; close: number | null }[] }> => result.status === 'fulfilled')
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

        // Build a map of date -> sum(shares * close) across all holdings
        const dateMap = new Map<number, number>();

        for (const result of successfulResults) {
          for (const point of result.prices) {
            const day = new Date(point.timestamp).setHours(0, 0, 0, 0);
            if (point.close == null) continue;
            const contribution = result.shares * point.close;
            dateMap.set(day, (dateMap.get(day) ?? 0) + contribution);
          }
        }

        // Sort by date
        const merged = Array.from(dateMap.entries())
          .map(([timestamp, value]) => ({ timestamp, value }))
          .sort((a, b) => a.timestamp - b.timestamp);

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
  }, [holdings, range]);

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
