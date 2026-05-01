'use client';

import { formatCurrency } from '@/lib/format';

interface PeriodData {
  income: number;
  expenses: number;
  savings: number;
}

interface PeriodComparisonProps {
  current: PeriodData;
  previous: PeriodData;
  currency?: string;
  locale?: string;
}

function DeltaArrow({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) {
  if (previous === 0) {
    return (
      <span className="mt-2 text-[11px] font-medium text-white/[0.35]">
        --
      </span>
    );
  }

  const change = ((current - previous) / Math.abs(previous)) * 100;
  const isPositive = invert ? change <= 0 : change >= 0;
  const arrow = change >= 0 ? '↑' : '↓';
  const colorClass = isPositive ? 'text-[#4ADE80]' : 'text-[#ef4444]';

  return (
    <p className={`mt-2 text-[11px] font-medium ${colorClass}`}>
      {arrow} {Math.abs(change).toFixed(1)}%
    </p>
  );
}

export function PeriodComparison({ current, previous, currency = 'USD', locale = 'en' }: PeriodComparisonProps) {
  const metrics = [
    {
      title: locale === 'de' ? 'Einnahmen' : 'Income',
      value: formatCurrency(current.income, currency, locale),
      current: current.income,
      previous: previous.income,
    },
    {
      title: locale === 'de' ? 'Ausgaben' : 'Expenses',
      value: formatCurrency(current.expenses, currency, locale),
      current: current.expenses,
      previous: previous.expenses,
      invert: true,
    },
    {
      title: locale === 'de' ? 'Ersparnisse' : 'Savings',
      value: formatCurrency(current.savings, currency, locale),
      current: current.savings,
      previous: previous.savings,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {metrics.map((metric) => (
        <div
          key={metric.title}
          className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06]"
        >
          <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {metric.title}
          </p>
          <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-white">
            {metric.value}
          </p>
          <DeltaArrow
            current={metric.current}
            previous={metric.previous}
            invert={'invert' in metric && metric.invert}
          />
        </div>
      ))}
    </div>
  );
}
