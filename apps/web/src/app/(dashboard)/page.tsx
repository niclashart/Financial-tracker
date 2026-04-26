import { createClient } from '@/lib/supabase/server';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { NetWorthChart } from '@/components/dashboard/NetWorthChart';
import { InsightsPanel } from '@/components/dashboard/InsightsPanel';

import { SmartInputBar } from '@/components/transactions/SmartInputBar';
import { TransactionList } from '@/components/transactions/TransactionList';
import { getTotalAssets, getTotalLiabilities, type StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';
import { getQuote } from '@/lib/yahoo-finance';
import { syncDividendTransactions } from '@/lib/dividend-sync';

import { BudgetOverview } from '@/components/budgets/BudgetOverview';
import { GoalProgress } from '@/components/goals/GoalProgress';
import { UpcomingBills } from '@/components/recurring/UpcomingBills';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  let accounts: any[] = [];
  let transactions: any[] = [];
  let holdings: any[] = [];
  let quotes: Record<string, StockQuote> = {};
  let insights: any[] = [];
  let snapshots: any[] = [];
  let currency = 'USD';
  let locale = 'en';
  let budgetsWithSpend: any[] = [];
  let goals: any[] = [];
  let recurring: any[] = [];

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? 'USD';
    locale = profileRes.data?.locale ?? 'en';

    const [accountsRes, insightsRes, snapshotsRes] = await Promise.all([
      supabase.from('accounts').select('*').eq('user_id', user.id),
      supabase
        .from('ai_insights')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_dismissed', false)
        .neq('type', 'insurance')
        .order('created_at', { ascending: false })
        .limit(10),
      supabase.from('net_worth_snapshots').select('*').eq('user_id', user.id).order('snapshot_date', { ascending: true }).limit(90),
    ]);

    accounts = accountsRes.data ?? [];
    insights = insightsRes.data ?? [];
    snapshots = snapshotsRes.data ?? [];

    // Sync dividend transactions before fetching
    try { await syncDividendTransactions(user.id); } catch {}

    // Fetch transactions for account IDs the user owns
    if (accounts.length > 0) {
      const accountIds = accounts.map((a: any) => a.id);
      const [transactionsRes, holdingsRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*')
          .in('account_id', accountIds)
          .order('date', { ascending: false })
          .limit(100),
        supabase
          .from('investment_holdings')
          .select('*')
          .in('account_id', accountIds),
      ]);
      transactions = transactionsRes.data ?? [];
      holdings = holdingsRes.data ?? [];

      const uniqueTickers = [...new Set(
        holdings
          .map((h: any) => String(h.ticker ?? '').toUpperCase())
          .filter(Boolean),
      )];
      const quoteResults = await Promise.allSettled(
        uniqueTickers.map(async (ticker) => ({
          ticker,
          quote: await getQuote(ticker),
        })),
      );

      for (const r of quoteResults) {
        if (r.status === 'fulfilled') {
          quotes[r.value.ticker] = r.value.quote;
        }
      }
    }

    // Tier 1 data
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [rawBudgets, rawGoals, rawRecurring] = await Promise.all([
      supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', month).order('category'),
      supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('recurring_items').select('*').eq('user_id', user.id).eq('is_active', true).order('next_due_date'),
    ]);

    const budgets = rawBudgets.data ?? [];
    goals = (rawGoals.data ?? []) as import('@financeos/core').SavingsGoal[];
    recurring = (rawRecurring.data ?? []) as import('@financeos/core').RecurringItem[];

    budgetsWithSpend = await Promise.all(budgets.map(async (b: any) => {
      const { data: txs } = await supabase
        .from('transactions')
        .select('amount')
        .eq('user_id', user.id)
        .eq('category', b.category)
        .gte('date', `${month}-01`)
        .lt('date', `${month}-32`);
      const spent = (txs ?? []).reduce((sum: number, t: any) => sum + Math.abs(t.amount), 0);
      return { ...b, current_spend: spent };
    }));
  } catch (e) {
    console.error('Dashboard data fetch error:', e);
  }

  // Calculate dashboard metrics
  const nonInvestmentAccounts = accounts.filter((a: any) => a.type !== 'investment');
  const investmentHoldingsValue = holdings.reduce((sum: number, h: any) => {
    const ticker = String(h.ticker ?? '').toUpperCase();
    const shares = Number(h.shares) || 0;
    const quotePrice = quotes[ticker]?.price;
    const storedPrice = h.current_price != null ? Number(h.current_price) : null;
    const costBasis = h.avg_cost_basis != null ? Number(h.avg_cost_basis) : null;
    const price = quotePrice ?? storedPrice ?? costBasis ?? 0;

    return sum + shares * price;
  }, 0);
  const totalAssets = getTotalAssets(nonInvestmentAccounts) + investmentHoldingsValue;
  const totalLiabilities = getTotalLiabilities(accounts);
  const netWorth = totalAssets - totalLiabilities;

  // Monthly cash flow (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentTxns = transactions.filter((t: any) => new Date(t.date) >= thirtyDaysAgo);
  const incomeCategories = new Set(['Income', 'Dividend']);
  const income = recentTxns
    .filter((t: any) => t.amount > 0 || incomeCategories.has(t.category))
    .reduce((s: number, t: any) => s + Math.abs(t.amount), 0);
  const expenses = recentTxns
    .filter((t: any) => t.amount < 0 && !incomeCategories.has(t.category))
    .reduce((s: number, t: any) => s + Math.abs(t.amount), 0);
  const cashFlow = income - expenses;

  // Chart data
  const chartData = snapshots.map((s: any) => ({
    date: s.snapshot_date,
    netWorth: Number(s.net_worth),
  }));

  // Net worth trend
  const lastSnapshot = snapshots[snapshots.length - 1];
  const prevSnapshot = snapshots[snapshots.length - 2];
  const netWorthChange = lastSnapshot && prevSnapshot
    ? ((Number(lastSnapshot.net_worth) - Number(prevSnapshot.net_worth)) / Number(prevSnapshot.net_worth)) * 100
    : null;

  return (
    <div className="space-y-6">
      {/* Hero Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          title={locale === 'de' ? 'Gesamtvermögen' : 'Total Net Worth'}
          value={formatCurrency(netWorth, currency, locale)}
          trend={netWorthChange !== null ? `${netWorthChange >= 0 ? '↑' : '↓'} ${Math.abs(netWorthChange).toFixed(1)}% ${locale === 'de' ? 'diesen Monat' : 'this month'}` : undefined}
          trendDirection={netWorthChange !== null ? (netWorthChange >= 0 ? 'up' : 'down') : 'neutral'}
        />
        <MetricCard
          title={locale === 'de' ? 'Monatlicher Cashflow' : 'Monthly Cash Flow'}
          value={`${cashFlow >= 0 ? '+' : ''}${formatCurrency(cashFlow, currency, locale)}`}
          subtitle={locale === 'de'
            ? `Einnahmen ${formatCurrency(income, currency, locale)} · Ausgaben ${formatCurrency(expenses, currency, locale)}`
            : `Income ${formatCurrency(income, currency, locale)} · Expenses ${formatCurrency(expenses, currency, locale)}`}
          trendDirection={cashFlow >= 0 ? 'up' : 'down'}
        />
      </div>

      {/* Chart + Insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NetWorthChart data={chartData} currency={currency} locale={locale} />
        </div>
        <InsightsPanel insights={insights} locale={locale} />
      </div>

      {/* Smart Input */}
      <SmartInputBar accounts={accounts} currency={currency} locale={locale} />

      <TransactionList transactions={transactions.slice(0, 8)} currency={currency} locale={locale} />

      {/* Tier 1 Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BudgetOverview budgets={budgetsWithSpend} locale={locale} />
        <UpcomingBills items={recurring} locale={locale} />
        <GoalProgress goals={goals} locale={locale} />
      </div>
    </div>
  );
}
