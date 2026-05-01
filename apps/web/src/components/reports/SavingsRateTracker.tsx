'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

interface SavingsRateTrackerProps {
  data: { month: string; rate: number }[];
  locale?: string;
}

export function SavingsRateTracker({ data, locale = 'en' }: SavingsRateTrackerProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';
  const avgRate = data.length > 0
    ? Math.round(data.reduce((s, d) => s + d.rate, 0) / data.length * 10) / 10
    : 0;

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Keine Sparrendaten verfügbar.'
            : 'No savings data available.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Sparrate' : 'Savings Rate'}
          </h3>
          <p className="mt-1 text-[11px] text-white/[0.4]">
            {locale === 'de'
              ? `Durchschnitt: ${avgRate}%`
              : `Average: ${avgRate}%`}
          </p>
        </div>
        <span className="font-mono text-[28px] font-extrabold leading-none text-white">
          {avgRate}%
        </span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data} margin={{ top: 5, right: 12, left: 4, bottom: 5 }}>
          <defs>
            <linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4ADE80" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#4ADE80" stopOpacity={0} />
            </linearGradient>
          </defs>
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
            tickFormatter={(val: number) => `${val}%`}
            width={48}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f0f0f',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '0px',
              color: 'white',
              fontSize: 12,
            }}
            formatter={(value: number) => [`${value}%`, locale === 'de' ? 'Sparrate' : 'Savings Rate']}
            labelFormatter={(label: string) => {
              const [y, m] = label.split('-');
              const d = new Date(Number(y), Number(m) - 1, 1);
              return d.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' });
            }}
          />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" strokeDasharray="3 3" />
          <Area
            type="monotone"
            dataKey="rate"
            stroke="#4ADE80"
            strokeWidth={2}
            fill="url(#savingsGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
