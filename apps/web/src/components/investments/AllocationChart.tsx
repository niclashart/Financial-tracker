'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { InvestmentHolding } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

const COLORS = ['#0d9488', '#f59e0b', '#8b5cf6', '#ef4444', '#3b82f6', '#94a3b8'];

interface AllocationChartProps {
  holdings: InvestmentHolding[];
  currency?: string;
  locale?: string;
}

export function AllocationChart({ holdings, currency = 'USD', locale = 'en' }: AllocationChartProps) {
  if (holdings.length === 0) return null;

  const byType = holdings.reduce<Record<string, number>>((acc, h) => {
    const value = h.shares * (h.current_price ?? h.avg_cost_basis ?? 0);
    const key = h.asset_type.replace('_', ' ');
    acc[key] = (acc[key] ?? 0) + value;
    return acc;
  }, {});

  const data = Object.entries(byType).map(([name, value]) => ({ name, value }));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        {locale === 'de' ? 'Allokation' : 'Allocation'}
      </h3>
      <div className="flex items-center gap-4">
        <div className="h-40 w-40 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={35} outerRadius={65} dataKey="value" stroke="none">
                {data.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => formatCurrency(value, currency, locale)}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-2 text-xs">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="text-slate-600 capitalize">{d.name}</span>
              <span className="ml-auto font-medium text-slate-900">
                {total > 0 ? ((d.value / total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
