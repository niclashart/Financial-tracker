import type { Transaction, Category } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface SpendingBreakdownProps {
  transactions: Transaction[];
  categories?: Category[];
  currency?: string;
  locale?: string;
  title?: string;
}

export function SpendingBreakdown({
  transactions,
  categories = [],
  currency = 'USD',
  locale = 'en',
  title,
}: SpendingBreakdownProps) {
  const expenses = transactions.filter((tx) => tx.amount < 0 && tx.category !== 'Income' && tx.category !== 'Dividend');
  const total = expenses.reduce((sum, tx) => sum + Math.abs(Number(tx.amount)), 0);

  const catColorMap = new Map(categories.map((c) => [c.name, c.color]));

  const rows = [...expenses.reduce((map, tx) => {
    const category = tx.category ?? (locale === 'de' ? 'Sonstiges' : 'Other');
    map.set(category, (map.get(category) ?? 0) + Math.abs(Number(tx.amount)));
    return map;
  }, new Map<string, number>())]
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? (amount / total) * 100 : 0,
      color: catColorMap.get(category) ?? '#DA5427',
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {title ?? (locale === 'de' ? 'Ausgabenmix' : 'Spending Mix')}
          </h3>
          <p className="mt-1 text-[11px] text-white/[0.4]">
            {locale === 'de'
              ? `${rows.length} Kategorien · ${formatCurrency(total, currency, locale)}`
              : `${rows.length} categories · ${formatCurrency(total, currency, locale)}`}
          </p>
        </div>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10px] text-white/[0.45]">
          {locale === 'de' ? 'Letzte 100' : 'Last 100'}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Noch keine Ausgaben gefunden.' : 'No expenses found yet.'}
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.category}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="truncate text-white/[0.7]">{row.category}</span>
                <span className="shrink-0 font-mono text-white/[0.45]">
                  {formatCurrency(row.amount, currency, locale)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(row.share, 2)}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
