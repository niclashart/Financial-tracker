'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency } from '@/lib/format';

interface SpendingTrendsChartProps {
  data: { month: string; income: number; expenses: number }[];
  currency?: string;
  locale?: string;
}

export function SpendingTrendsChart({ data, currency = 'USD', locale = 'en' }: SpendingTrendsChartProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Noch keine Daten für den gewählten Zeitraum.'
            : 'No data for the selected period.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-4 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Einnahmen- & Ausgabetrend' : 'Income & Expense Trends'}
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 5, right: 12, left: 4, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: string) => {
              const [y, m] = val.split('-');
              const d = new Date(Number(y), Number(m) - 1, 1);
              return d.toLocaleDateString(dateLocale, { month: 'short' });
            }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: number) => formatCurrency(val, currency, locale)}
            width={92}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f0f0f',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '0px',
              color: 'white',
              fontSize: 12,
            }}
            formatter={(value: number, name: string) => {
              const label = name === 'income'
                ? (locale === 'de' ? 'Einnahmen' : 'Income')
                : (locale === 'de' ? 'Ausgaben' : 'Expenses');
              return [formatCurrency(value, currency, locale), label];
            }}
            labelFormatter={(label: string) => {
              const [y, m] = label.split('-');
              const d = new Date(Number(y), Number(m) - 1, 1);
              return d.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });
            }}
          />
          <Line
            type="monotone"
            dataKey="income"
            stroke="#4ADE80"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: '#4ADE80' }}
          />
          <Line
            type="monotone"
            dataKey="expenses"
            stroke="#ef4444"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: '#ef4444' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
