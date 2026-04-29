import type { RecurringItem } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface CashFlowForecastProps {
  items: RecurringItem[];
  currency?: string;
  locale?: string;
}

function monthlyAmount(item: RecurringItem) {
  if (item.period === 'weekly') return item.amount * 52 / 12;
  if (item.period === 'yearly') return item.amount / 12;
  return item.amount;
}

export function CashFlowForecast({ items, currency = 'USD', locale = 'en' }: CashFlowForecastProps) {
  const active = items.filter((item) => item.is_active);
  const monthlyCommitments = active.reduce((sum, item) => sum + monthlyAmount(item), 0);
  const yearlyCommitments = monthlyCommitments * 12;
  const now = Date.now();
  const next30Days = active
    .filter((item) => item.next_due_date)
    .map((item) => ({
      ...item,
      daysUntil: Math.ceil((new Date(item.next_due_date!).getTime() - now) / 86_400_000),
    }))
    .filter((item) => item.daysUntil >= 0 && item.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);
  const dueSoonTotal = next30Days.reduce((sum, item) => sum + item.amount, 0);
  const largest = [...active].sort((a, b) => monthlyAmount(b) - monthlyAmount(a)).slice(0, 3);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Fixkosten-Forecast' : 'Fixed Cost Forecast'}
          </h3>
          <p className="mt-1 text-[11px] text-white/[0.4]">
            {locale === 'de'
              ? `${active.length} aktive Zahlungen`
              : `${active.length} active payments`}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-bold text-white">
            {formatCurrency(monthlyCommitments, currency, locale)}
          </p>
          <p className="text-[10px] text-white/[0.35]">
            {locale === 'de' ? 'pro Monat' : 'per month'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="border border-white/[0.06] bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase text-white/[0.35]">
            {locale === 'de' ? 'Nächste 30 Tage' : 'Next 30 Days'}
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-white/[0.85]">
            {formatCurrency(dueSoonTotal, currency, locale)}
          </p>
        </div>
        <div className="border border-white/[0.06] bg-white/[0.03] p-3">
          <p className="text-[10px] uppercase text-white/[0.35]">
            {locale === 'de' ? 'Jährlich' : 'Yearly'}
          </p>
          <p className="mt-1 font-mono text-sm font-semibold text-white/[0.85]">
            {formatCurrency(yearlyCommitments, currency, locale)}
          </p>
        </div>
      </div>

      {largest.length > 0 ? (
        <div className="mt-4 space-y-2">
          {largest.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate text-white/[0.6]">{item.vendor_name}</span>
              <span className="shrink-0 font-mono text-white/[0.45]">
                {formatCurrency(monthlyAmount(item), currency, locale)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine aktiven Fixkosten.' : 'No active fixed costs.'}
        </p>
      )}
    </div>
  );
}
