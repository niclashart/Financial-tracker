import type { RecurringItem } from '@financeos/core';

interface UpcomingBillsProps {
  items: RecurringItem[];
  currency: string;
  locale?: string;
}

export function UpcomingBills({ items, currency, locale = 'en' }: UpcomingBillsProps) {
  const upcoming = items
    .filter(i => i.next_due_date)
    .sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime())
    .slice(0, 5);

  if (upcoming.length === 0) return null;

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency,
  });

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Kommende Rechnungen' : 'Upcoming Bills'}
      </h3>
      <div className="space-y-2">
        {upcoming.map((item) => {
          const daysUntil = Math.ceil((new Date(item.next_due_date!).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          return (
            <div key={item.id} className="flex justify-between items-center text-xs">
              <span className="text-white/60">{item.vendor_name}</span>
              <div className="flex items-center gap-2">
                <span className="text-white/40">{fmt(item.amount)}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                  daysUntil <= 3 ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-white/40'
                }`}>
                  {daysUntil}d
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
