'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency } from '@/lib/format';

interface DataPoint {
  date: string;
  netWorth: number;
}

interface NetWorthChartProps {
  data: DataPoint[];
  currency?: string;
  locale?: string;
}

export function NetWorthChart({ data, currency = 'USD', locale = 'en' }: NetWorthChartProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-400">
          {locale === 'de'
            ? 'Noch keine Vermögensdaten. Beginne zu tracken, um deine Entwicklung zu sehen.'
            : 'No net worth data yet. Start tracking to see your progress.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-slate-900">
        {locale === 'de' ? 'Vermögensentwicklung' : 'Net Worth Over Time'}
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickFormatter={(val: string) => {
              const d = new Date(val);
              return d.toLocaleDateString(dateLocale, { month: 'short' });
            }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickFormatter={(val: number) => formatCurrency(val, currency, locale)}
          />
          <Tooltip
            formatter={(value: number) => [formatCurrency(value, currency, locale), locale === 'de' ? 'Vermögen' : 'Net Worth']}
            labelFormatter={(label: string) =>
              new Date(label).toLocaleDateString(dateLocale, { month: 'long', day: 'numeric', year: 'numeric' })
            }
          />
          <Area
            type="monotone"
            dataKey="netWorth"
            stroke="#14b8a6"
            strokeWidth={2}
            fill="url(#netWorthGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
