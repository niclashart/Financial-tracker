import { BudgetCard } from './BudgetCard';

interface BudgetOverviewProps {
  budgets: Array<{
    id: string;
    category: string;
    monthly_limit: number;
    current_spend: number;
    month: string;
  }>;
  currency: string;
  locale?: string;
}

export function BudgetOverview({ budgets, currency, locale = 'en' }: BudgetOverviewProps) {
  if (budgets.length === 0) return null;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h3>
      <div className="space-y-3">
        {budgets.slice(0, 5).map((b) => (
          <BudgetCard
            key={b.id}
            category={b.category}
            monthlyLimit={b.monthly_limit}
            currentSpend={b.current_spend}
            month={b.month}
            currency={currency}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}
