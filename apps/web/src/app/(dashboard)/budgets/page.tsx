import { createClient } from '@/lib/supabase/server';
import { BudgetCard } from '@/components/budgets/BudgetCard';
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
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const month = toDateKey(monthStart);
  const nextMonth = toDateKey(nextMonthStart);

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const locale = profile?.locale ?? 'en';
  const currency = profile?.currency ?? 'EUR';

  const { data: budgets } = await supabase
    .from('budgets')
    .select('*')
    .eq('user_id', user.id)
    .eq('month', month)
    .order('category');

  const { data: accounts } = await supabase
    .from('accounts')
    .select('id')
    .eq('user_id', user.id);

  const accountIds = (accounts ?? []).map((account) => account.id);
  const categories = [...new Set((budgets ?? []).map((budget) => budget.category))];
  const spendByCategory = new Map<string, number>();

  if (accountIds.length > 0 && categories.length > 0) {
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount, category')
      .in('account_id', accountIds)
      .in('category', categories)
      .gte('date', month)
      .lt('date', nextMonth);

    for (const tx of txs ?? []) {
      const category = tx.category ?? 'Other';
      spendByCategory.set(category, (spendByCategory.get(category) ?? 0) + Math.abs(Number(tx.amount)));
    }
  }

  const budgetsWithSpend = (budgets ?? []).map((budget) => ({
    ...budget,
    current_spend: spendByCategory.get(budget.category) ?? 0,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h1>
      <p className="text-sm text-white/50">
        {locale === 'de' ? `Monat: ${month.slice(0, 7)}` : `Month: ${month.slice(0, 7)}`}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgetsWithSpend.map((b) => (
          <BudgetCard
            key={b.id}
            category={b.category}
            monthlyLimit={b.monthly_limit}
            currentSpend={b.current_spend}
            month={b.month}
            locale={locale}
          />
        ))}
        <BudgetForm locale={locale} currency={currency} />
      </div>
    </div>
  );
}
