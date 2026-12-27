import type { RecurringItem } from '@financeos/core';

interface RecurringSummaryProps {
  items: RecurringItem[];
  currency: string;
  locale?: string;
}

export function RecurringSummary({ items, currency, locale = 'en' }: RecurringSummaryProps) {
  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency,
  });

  const monthlyTotal = items.reduce((sum, item) => {
    if (item.period === 'weekly') return sum + item.amount * 4.33;
    if (item.period === 'monthly') return sum + item.amount;
    return sum + item.amount / 12;
  }, 0);

  return (
    <div className="rounded-[20px] border border-[#DA5427]/20 bg-[#DA5427]/5 p-5">
      <p className="text-xs text-[#DA5427] mb-1">
        {locale === 'de' ? 'Monatliche Abonnements' : 'Monthly Subscriptions'}
      </p>
      <p className="text-2xl font-semibold text-white">{fmt(monthlyTotal)}</p>
      <p className="text-xs text-white/40 mt-1">
        {items.length} {locale === 'de' ? 'Aktive' : 'active'}
      </p>
    </div>
  );
}
