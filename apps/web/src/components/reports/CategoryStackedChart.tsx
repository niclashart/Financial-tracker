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

interface CategoryStackedChartProps {
  data: { month: string; [key: string]: number | string }[];
  categoryColors: Record<string, string>;
  currency?: string;
  locale?: string;
}

export function CategoryStackedChart({ data, categoryColors, currency = 'USD', locale = 'en' }: CategoryStackedChartProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

  // Extract category keys (everything except 'month')
  const categoryKeys = data.length > 0
    ? Object.keys(data[0]).filter((k) => k !== 'month')
    : [];

  if (data.length === 0 || categoryKeys.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Keine Kategoriedaten für den gewählten Zeitraum.'
            : 'No category data for the selected period.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-4 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Ausgaben nach Kategorie' : 'Spending by Category'}
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={data} margin={{ top: 5, right: 12, left: 4, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: string) => {
              const [y, m] = String(val).split('-');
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
            formatter={(value: number, name: string) => [
              formatCurrency(value, currency, locale),
              name,
            ]}
            labelFormatter={(label: string) => {
              const [y, m] = String(label).split('-');
              const d = new Date(Number(y), Number(m) - 1, 1);
              return d.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });
            }}
          />
          {categoryKeys.map((key) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              stackId="cats"
              stroke={categoryColors[key] || '#DA5427'}
              fill={categoryColors[key] || '#DA5427'}
              fillOpacity={0.6}
              strokeWidth={1}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
