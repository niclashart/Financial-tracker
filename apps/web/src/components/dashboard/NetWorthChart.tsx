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
      <div className="flex h-64 items-center justify-center rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Noch keine Vermögensdaten. Beginne zu tracken, um deine Entwicklung zu sehen.'
            : 'No net worth data yet. Start tracking to see your progress.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-4 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Vermögensentwicklung' : 'Net Worth Over Time'}
      </p>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 5, right: 12, left: 4, bottom: 5 }}>
          <defs>
            <linearGradient id="netWorthGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#DA5427" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#DA5427" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }}
            tickFormatter={(val: string) => {
              const d = new Date(val);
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
            formatter={(value: number) => [formatCurrency(value, currency, locale), locale === 'de' ? 'Vermögen' : 'Net Worth']}
            labelFormatter={(label: string) =>
              new Date(label).toLocaleDateString(dateLocale, { month: 'long', day: 'numeric', year: 'numeric' })
            }
          />
          <Area
            type="monotone"
            dataKey="netWorth"
            stroke="#DA5427"
            strokeWidth={2}
            fill="url(#netWorthGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
