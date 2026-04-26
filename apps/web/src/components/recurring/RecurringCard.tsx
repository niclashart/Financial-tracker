'use client';

import { useRouter } from 'next/navigation';
import type { RecurringItem } from '@financeos/core';

interface RecurringCardProps {
  item: RecurringItem;
  locale?: string;
}

export function RecurringCard({ item, locale = 'en' }: RecurringCardProps) {
  const router = useRouter();

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
  });

  const yearlyTotal = item.period === 'weekly' ? item.amount * 52
    : item.period === 'monthly' ? item.amount * 12
    : item.amount;

  const handleDismiss = async () => {
    await fetch(`/api/recurring?id=${item.id}`, { method: 'DELETE' });
    router.refresh();
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-sm font-medium text-white">{item.vendor_name}</h3>
          <p className="text-xs text-white/40 mt-0.5">
            {item.period} · {fmt(item.amount)}
          </p>
        </div>
        <button onClick={handleDismiss} className="text-white/30 hover:text-white/60 text-xs">
          ✕
        </button>
      </div>
      <div className="mt-3 flex justify-between text-xs text-white/50">
        <span>{locale === 'de' ? 'Jährlich' : 'Yearly'}: {fmt(yearlyTotal)}</span>
        {item.next_due_date && (
          <span>{locale === 'de' ? 'Nächste' : 'Next'}: {item.next_due_date}</span>
        )}
      </div>
    </div>
  );
}
