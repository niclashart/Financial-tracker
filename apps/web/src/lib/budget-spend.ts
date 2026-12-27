import type { SupabaseClient } from '@supabase/supabase-js';
import { spendByCategory } from '@financeos/core';
import { convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { loadConverter } from '@/lib/yahoo-finance';

/** Adds `current_spend` in `currency` to the budgets of one month (YYYY-MM-01). Throws when a query fails. */
export async function withCurrentSpend<T extends { category: string }>(
  supabase: SupabaseClient,
  userId: string,
  currency: string,
  month: string,
  budgets: T[],
): Promise<{ budgets: (T & { current_spend: number })[]; missing: string[] }> {
  if (budgets.length === 0) return { budgets: [], missing: [] };

  const { data: accounts, error: accountsError } = await supabase
    .from('accounts')
    .select('id, currency')
    .eq('user_id', userId);
  if (accountsError) throw new Error(accountsError.message);

  const [year, monthNumber] = month.split('-').map(Number);
  const nextMonth = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
  const transactions = await fetchAll((from, to) =>
    supabase
      .from('transactions')
      .select('account_id, amount, category')
      .in('account_id', accounts.map((account) => account.id))
      .in('category', [...new Set(budgets.map((budget) => budget.category))])
      .gte('date', month)
      .lt('date', nextMonth)
      .order('id')
      .range(from, to),
  );

  const { convert, missing } = await loadConverter(currency, accounts.map((account) => account.currency));
  const spend = spendByCategory(convertTransactions(transactions, accounts, convert).converted);
  return {
    budgets: budgets.map((budget) => ({ ...budget, current_spend: spend.get(budget.category) ?? 0 })),
    missing,
  };
}
