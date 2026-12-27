'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { InvestmentHolding } from '@financeos/core';
import { formatCurrency } from '@/lib/format';
import { assetTypeLabel } from '@/lib/asset-type-label';

const COLORS = ['#DA5427', '#f59e0b', '#8b5cf6', '#4ADE80', '#3b82f6', '#94a3b8'];

interface AllocationChartProps {
  holdings: InvestmentHolding[];
  currency?: string;
  locale?: string;
}

export function AllocationChart({ holdings, currency = 'USD', locale = 'en' }: AllocationChartProps) {
  if (holdings.length === 0) return null;

  const byType = holdings.reduce<Record<string, number>>((acc, h) => {
    const value = h.shares * (h.current_price ?? h.avg_cost_basis ?? 0);
    const key = assetTypeLabel(h.asset_type, locale);
    acc[key] = (acc[key] ?? 0) + value;
    return acc;
  }, {});

  const data = Object.entries(byType).map(([name, value]) => ({ name, value }));
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">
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
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '12px',
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  color: 'rgba(255,255,255,0.9)',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-2 text-xs">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
              <span className="text-white/[0.6] capitalize">{d.name}</span>
              <span className="ml-auto font-medium text-white/[0.9]">
                {total > 0 ? ((d.value / total) * 100).toFixed(1) : 0}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
