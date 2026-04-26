import { createClient } from '@/lib/supabase/server';
import { BudgetCard } from '@/components/budgets/BudgetCard';
import { BudgetForm } from '@/components/budgets/BudgetForm';

export const dynamic = 'force-dynamic';

export default async function BudgetsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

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

  const budgetsWithSpend = await Promise.all((budgets ?? []).map(async (b) => {
    const { data: txs } = await supabase
      .from('transactions')
      .select('amount')
      .eq('user_id', user.id)
      .eq('category', b.category)
      .gte('date', `${month}-01`)
      .lt('date', `${month}-32`);
    const spent = (txs ?? []).reduce((sum: number, t: { amount: number }) => sum + Math.abs(t.amount), 0);
    return { ...b, current_spend: spent };
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Budgets' : 'Budgets'}
      </h1>
      <p className="text-sm text-white/50">
        {locale === 'de' ? `Monat: ${month}` : `Month: ${month}`}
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
