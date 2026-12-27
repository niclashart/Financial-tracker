import {
  isHoldingsAccount,
  summarizeCashFlow,
  type Account,
  type InsurancePolicy,
  type InvestmentHolding,
  type RiskEngineInput,
} from '@financeos/core';
import type { createClient } from '@/lib/supabase/server';
import { convertAccounts, convertHoldings, convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { loadConverter } from '@/lib/yahoo-finance';

const EXPENSE_MONTHS = 3;

/** Everything the risk score needs, in the profile currency. Throws when a query fails. */
export async function loadRiskInput(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  currency: string,
): Promise<{ input: RiskEngineInput; missing: string[] }> {
  const since = new Date();
  since.setMonth(since.getMonth() - EXPENSE_MONTHS);

  const [accountsRes, policiesRes] = await Promise.all([
    supabase.from('accounts').select('*').eq('user_id', userId),
    supabase.from('insurance_policies').select('*').eq('user_id', userId),
  ]);
  if (accountsRes.error) throw new Error(accountsRes.error.message);
  if (policiesRes.error) throw new Error(policiesRes.error.message);
  const accounts = accountsRes.data as Account[];
  const accountIds = accounts.map((account) => account.id);

  const [holdingsRes, expenseRows] = await Promise.all([
    supabase.from('investment_holdings').select('*').in('account_id', accountIds),
    fetchAll((from, to) =>
      supabase
        .from('transactions')
        .select('account_id, amount, category')
        .in('account_id', accountIds)
        .gte('date', since.toISOString().slice(0, 10))
        .order('id')
        .range(from, to),
    ),
  ]);
  if (holdingsRes.error) throw new Error(holdingsRes.error.message);
  const holdings = holdingsRes.data as InvestmentHolding[];

  const { convert, missing } = await loadConverter(currency, [
    ...accounts.map((account) => account.currency),
    ...holdings.map((holding) => holding.currency),
  ]);
  const transactions = convertTransactions(expenseRows, accounts, convert).converted;

  return {
    input: {
      accounts: convertAccounts(accounts.filter((account) => !isHoldingsAccount(account.type)), convert).converted,
      insurancePolicies: policiesRes.data as InsurancePolicy[],
      investmentHoldings: convertHoldings(holdings, convert).converted,
      monthlyExpenses: summarizeCashFlow(transactions).expenses / EXPENSE_MONTHS,
    },
    missing,
  };
}
