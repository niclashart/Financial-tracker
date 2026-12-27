import { createClient } from '@/lib/supabase/server';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { withCurrentSpend } from '@/lib/budget-spend';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { BudgetForm } from '@/components/budgets/BudgetForm';

export const dynamic = 'force-dynamic';

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default async function BudgetsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const month = toDateKey(monthStart);

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';
  const currency = profile?.currency ?? DEFAULT_CURRENCY;

  const { data: budgets, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .eq('month', month)
    .order('category');

  if (error) throw new Error(error.message);
  const { budgets: budgetsWithSpend, missing: missingRates } = await withCurrentSpend(
    supabase,
    user.id,
    currency,
    month,
    budgets,
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h1>
      <p className="text-sm text-white/50">
        {locale === 'de' ? `Monat: ${month.slice(0, 7)}` : `Month: ${month.slice(0, 7)}`}
      </p>

      <MissingRatesNotice currencies={missingRates} locale={locale} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgetsWithSpend.map((b) => (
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
        <BudgetForm locale={locale} currency={currency} />
      </div>
    </div>
  );
}
