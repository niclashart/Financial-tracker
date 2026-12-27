'use client';

import { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChartRange, StockChartData } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

const RANGES: ChartRange[] = ['1D', '5D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'MAX'];

interface StockPriceChartProps {
  ticker: string;
  currency: string;
  /** 0.01 for shares quoted in pence. */
  priceFactor: number;
  locale?: string;
}

function formatXAxis(timestamp: number, range: ChartRange, locale: string) {
  const d = new Date(timestamp);
  if (range === '1D' || range === '5D' || range === '1W') {
    return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function StockPriceChart({ ticker, currency, priceFactor, locale = 'en' }: StockPriceChartProps) {
  const [range, setRange] = useState<ChartRange>('1M');
  const [data, setData] = useState<StockChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/stock/chart?ticker=${encodeURIComponent(ticker)}&range=${range}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch chart');
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setData(json.data ?? []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [ticker, range]);

  if (error) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Kursverlauf' : 'Price Chart'}</h3>
        <p className="text-sm text-[#ef4444]">{locale === 'de' ? 'Kursdaten konnten nicht geladen werden.' : error}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Kursverlauf' : 'Price Chart'}</h3>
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
      ) : data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine Kursdaten vorhanden' : 'No chart data available'}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#DA5427" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#DA5427" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="timestamp"
              tickFormatter={(ts) => formatXAxis(ts, range, locale)}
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
              tickFormatter={(v: number) => formatCurrency(v * priceFactor, currency, locale)}
              width={70}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px',
                backgroundColor: 'rgba(255,255,255,0.03)',
                color: 'rgba(255,255,255,0.9)',
              }}
              labelFormatter={(ts) => new Date(ts as number).toLocaleString(locale)}
              formatter={(value: number, name: string) => {
                if (name === 'close') return [formatCurrency(value * priceFactor, currency, locale), locale === 'de' ? 'Schlusskurs' : 'Close'];
                return [formatCurrency(value * priceFactor, currency, locale), name.charAt(0).toUpperCase() + name.slice(1)];
              }}
            />
            <Area
              type="monotone"
              dataKey="close"
              stroke="#DA5427"
              strokeWidth={1.5}
              fill="url(#colorPrice)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
