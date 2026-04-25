'use client';

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '@/lib/format';

interface MonthlyDividendChartProps {
  data: { month: string; income: number }[];
  currency?: string;
  locale?: string;
}

export function MonthlyDividendChart({ data, currency = 'USD', locale = 'en' }: MonthlyDividendChartProps) {
  if (data.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Monatliches Dividendeneinkommen' : 'Monthly Dividend Income'}</h3>
        <p className="text-xs text-white/[0.4]">{locale === 'de' ? 'Noch keine Dividendendaten.' : 'No dividend data yet.'}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Monatliches Dividendeneinkommen' : 'Monthly Dividend Income'}</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
          <XAxis
            dataKey="month"
            tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatCurrency(v, currency, locale)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(15,15,15,0.95)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px',
              fontSize: '12px',
              color: '#fff',
            }}
            formatter={(value: number) => [formatCurrency(value, currency, locale), locale === 'de' ? 'Einkommen' : 'Income']}
          />
          <Bar dataKey="income" fill="#4ADE80" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}