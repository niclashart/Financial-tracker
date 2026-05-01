'use client';

import { formatCurrency } from '@/lib/format';

interface IncomeSummaryProps {
  income: number;
  expenses: number;
  dividends: number;
  realizedGains: number;
  currency?: string;
  locale?: string;
}

export function IncomeSummary({
  income,
  expenses,
  dividends,
  realizedGains,
  currency = 'USD',
  locale = 'en',
}: IncomeSummaryProps) {
  const cards = [
    {
      label: locale === 'de' ? 'Gesamteinnahmen' : 'Total Income',
      value: income,
      color: 'text-[#4ADE80]',
    },
    {
      label: locale === 'de' ? 'Gesamtausgaben' : 'Total Expenses',
      value: expenses,
      color: 'text-[#ef4444]',
    },
    {
      label: locale === 'de' ? 'Dividendeneinkommen' : 'Dividend Income',
      value: dividends,
      color: dividends >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]',
    },
    {
      label: locale === 'de' ? 'Realisierte Gewinne' : 'Realized Gains',
      value: realizedGains,
      color: realizedGains >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06]"
        >
          <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {card.label}
          </p>
          <p className={`mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight ${card.color}`}>
            {card.value >= 0 ? '' : '-'}
            {formatCurrency(Math.abs(card.value), currency, locale)}
          </p>
        </div>
      ))}
    </div>
  );
}
