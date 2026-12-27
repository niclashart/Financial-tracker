import { createClient } from '@/lib/supabase/server';
import { GoalCard } from '@/components/goals/GoalCard';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { GoalForm } from '@/components/goals/GoalForm';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('currency, locale')
    .eq('id', user.id)
    .single();

  const currency = profile?.currency ?? DEFAULT_CURRENCY;
  const locale = profile?.locale ?? 'en';

  const { data: goals } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const savingsGoals = (goals ?? []) as import('@financeos/core').SavingsGoal[];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white">
        {locale === 'de' ? 'Sparziele' : 'Savings Goals'}
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {savingsGoals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} currency={currency} locale={locale} />
        ))}
        <GoalForm locale={locale} />
      </div>
    </div>
  );
}
