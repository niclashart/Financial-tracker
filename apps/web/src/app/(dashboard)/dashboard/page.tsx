import { createClient } from '@/lib/supabase/server';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { NetWorthChart } from '@/components/dashboard/NetWorthChart';
import { InsightsPanel } from '@/components/dashboard/InsightsPanel';
import type { Category, RecurringItem, SavingsGoal } from '@financeos/core';

import { SmartInputBar } from '@/components/transactions/SmartInputBar';
import { TransactionList } from '@/components/transactions/TransactionList';
import {
  getTotalAssets,
  getTotalLiabilities,
  isHoldingsAccount,
  spendByCategory,
  summarizeCashFlow,
  trendSince,
} from '@financeos/core';
import { convertAccounts, convertHoldings, convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { DEFAULT_CURRENCY, formatCurrency } from '@/lib/format';
import { buildNetWorthSeries, REPLAY_DAYS } from '@/lib/net-worth';
import { loadConverter } from '@/lib/yahoo-finance';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';

import { BudgetOverview } from '@/components/budgets/BudgetOverview';
import { GoalProgress } from '@/components/goals/GoalProgress';
import { UpcomingBills } from '@/components/recurring/UpcomingBills';
import { SpendingBreakdown } from '@/components/dashboard/SpendingBreakdown';
import { CashFlowForecast } from '@/components/dashboard/CashFlowForecast';
import { categoryLabel } from '@/lib/category-label';

export const dynamic = 'force-dynamic';

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDashboardInsights({
  netWorth,
  cashFlow,
  income,
  expenses,
  budgetsWithSpend,
  recurring,
  goals,
  holdings,
  currency,
  locale,
}: {
  netWorth: number;
  cashFlow: number;
  income: number;
  expenses: number;
  budgetsWithSpend: any[];
  recurring: any[];
  goals: any[];
  holdings: any[];
  currency: string;
  locale: string;
}) {
  const now = new Date().toISOString();
  const generated = [];
  const t = {
    positiveCashFlow: locale === 'de'
      ? `Dein 30-Tage-Cashflow ist positiv: ${formatCurrency(cashFlow, currency, locale)}.`
      : `Your 30-day cash flow is positive: ${formatCurrency(cashFlow, currency, locale)}.`,
    negativeCashFlow: locale === 'de'
      ? `Dein 30-Tage-Cashflow ist negativ: ${formatCurrency(cashFlow, currency, locale)}. Prüfe größte Ausgabentreiber.`
      : `Your 30-day cash flow is negative: ${formatCurrency(cashFlow, currency, locale)}. Review biggest spending drivers.`,
    noIncome: locale === 'de'
      ? 'Keine Einnahmen in den letzten 30 Tagen erkannt.'
      : 'No income detected in the last 30 days.',
    noBudget: locale === 'de'
      ? 'Noch keine Budgets für diesen Monat. Lege Limits für deine größten Kategorien fest.'
      : 'No budgets for this month yet. Add limits for your biggest categories.',
    overBudget: (category: string) => locale === 'de'
      ? `${category} liegt über Budget. Reduziere Ausgaben oder erhöhe Limit bewusst.`
      : `${category} is over budget. Reduce spend or raise the limit intentionally.`,
    upcomingBills: locale === 'de'
      ? `${recurring.length} aktive wiederkehrende Zahlungen erkannt. Cashflow-Prognose bleibt dadurch planbarer.`
      : `${recurring.length} active recurring payments detected. Cash-flow forecast is more predictable.`,
    noGoals: locale === 'de'
      ? 'Noch keine Sparziele. Ein Ziel macht überschüssigen Cashflow sichtbarer.'
      : 'No savings goals yet. A goal makes surplus cash flow easier to direct.',
    holdings: locale === 'de'
      ? `${holdings.length} Investment-Positionen im Vermögen berücksichtigt.`
      : `${holdings.length} investment positions included in net worth.`,
  };

  generated.push({
    id: 'generated-cash-flow',
    insight_text: cashFlow >= 0 ? t.positiveCashFlow : t.negativeCashFlow,
    type: 'cashflow',
    severity: cashFlow >= 0 ? 'info' : 'warning',
    created_at: now,
  });

  if (income === 0 && expenses > 0) {
    generated.push({
      id: 'generated-income',
      insight_text: t.noIncome,
      type: 'income',
      severity: 'warning',
      created_at: now,
    });
  }

  const overBudget = budgetsWithSpend.find((budget: any) => Number(budget.current_spend) > Number(budget.monthly_limit));
  if (overBudget) {
    generated.push({
      id: 'generated-budget-over',
      insight_text: t.overBudget(categoryLabel(overBudget.category, locale)),
      type: 'budget',
      severity: 'warning',
      created_at: now,
    });
  } else if (budgetsWithSpend.length === 0) {
    generated.push({
      id: 'generated-budget-empty',
      insight_text: t.noBudget,
      type: 'budget',
      severity: 'info',
      created_at: now,
    });
  }

  if (recurring.length > 0) {
    generated.push({
      id: 'generated-recurring',
      insight_text: t.upcomingBills,
      type: 'recurring',
      severity: 'info',
      created_at: now,
    });
  }

  if (goals.length === 0 && netWorth > 0) {
    generated.push({
      id: 'generated-goals',
      insight_text: t.noGoals,
      type: 'goals',
      severity: 'info',
      created_at: now,
    });
  }

  if (holdings.length > 0) {
    generated.push({
      id: 'generated-holdings',
      insight_text: t.holdings,
      type: 'investment',
      severity: 'info',
      created_at: now,
    });
  }

  return generated.slice(0, 5);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function monthlyRecurringAmount(item: any) {
  const amount = Math.abs(Number(item.amount) || 0);
  if (item.period === 'weekly') return amount * 52 / 12;
  if (item.period === 'yearly') return amount / 12;
  return amount;
}

function formatSignedPercent(value: number, digits = 1) {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(digits)}%`;
}

function buildDashboardHealth({
  totalAssets,
  totalLiabilities,
  cashFlow,
  income,
  budgetsWithSpend,
  recurring,
  currency,
  locale,
}: {
  totalAssets: number;
  totalLiabilities: number;
  cashFlow: number;
  income: number;
  budgetsWithSpend: any[];
  recurring: any[];
  currency: string;
  locale: string;
}) {
  const savingsRate = income > 0 ? (cashFlow / income) * 100 : null;
  const debtRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : null;
  const budgetLimit = budgetsWithSpend.reduce((sum, budget) => sum + Math.abs(Number(budget.monthly_limit) || 0), 0);
  const budgetSpend = budgetsWithSpend.reduce((sum, budget) => sum + Math.abs(Number(budget.current_spend) || 0), 0);
  const budgetUsage = budgetLimit > 0 ? (budgetSpend / budgetLimit) * 100 : null;
  const monthlyCommitments = recurring.reduce((sum, item) => sum + monthlyRecurringAmount(item), 0);
  const commitmentBurden = income > 0 ? (monthlyCommitments / income) * 100 : null;

  let score = 100;
  if (savingsRate !== null) score -= savingsRate < 0 ? 28 : savingsRate < 10 ? 12 : savingsRate > 25 ? -4 : 0;
  if (debtRatio !== null) score -= debtRatio > 60 ? 22 : debtRatio > 35 ? 12 : 0;
  if (budgetUsage !== null) score -= budgetUsage > 100 ? 22 : budgetUsage > 85 ? 10 : 0;
  if (commitmentBurden !== null) score -= commitmentBurden > 50 ? 18 : commitmentBurden > 30 ? 8 : 0;
  score = Math.round(clamp(score, 0, 100));

  const healthLabel = score >= 80
    ? (locale === 'de' ? 'Stark' : 'Strong')
    : score >= 60
      ? (locale === 'de' ? 'Stabil' : 'Stable')
      : (locale === 'de' ? 'Angespannt' : 'Tight');

  return {
    score,
    healthLabel,
    items: [
      {
        label: locale === 'de' ? 'Sparquote' : 'Savings Rate',
        value: savingsRate === null ? '-' : formatSignedPercent(savingsRate),
        caption: locale === 'de' ? 'Cashflow / Einnahmen' : 'Cash flow / income',
        meter: savingsRate === null ? 0 : clamp(savingsRate, 0, 40) / 40 * 100,
        tone: savingsRate === null ? 'neutral' : savingsRate >= 20 ? 'good' : savingsRate >= 0 ? 'warn' : 'bad',
      },
      {
        label: locale === 'de' ? 'Schuldenlast' : 'Debt Load',
        value: debtRatio === null ? '-' : `${debtRatio.toFixed(1)}%`,
        caption: locale === 'de' ? 'Verbindlichkeiten / Assets' : 'Liabilities / assets',
        meter: debtRatio === null ? 0 : clamp(debtRatio, 0, 100),
        tone: debtRatio === null ? 'neutral' : debtRatio <= 25 ? 'good' : debtRatio <= 50 ? 'warn' : 'bad',
      },
      {
        label: locale === 'de' ? 'Budget-Burn' : 'Budget Burn',
        value: budgetUsage === null ? (locale === 'de' ? 'Kein Budget' : 'No budget') : `${budgetUsage.toFixed(0)}%`,
        caption: budgetUsage === null
          ? (locale === 'de' ? 'Limits fehlen' : 'Limits missing')
          : `${formatCurrency(budgetSpend, currency, locale)} / ${formatCurrency(budgetLimit, currency, locale)}`,
        meter: budgetUsage === null ? 0 : clamp(budgetUsage, 0, 100),
        tone: budgetUsage === null ? 'neutral' : budgetUsage <= 70 ? 'good' : budgetUsage <= 95 ? 'warn' : 'bad',
      },
      {
        label: locale === 'de' ? 'Fixkosten' : 'Fixed Costs',
        value: formatCurrency(monthlyCommitments, currency, locale),
        caption: commitmentBurden === null
          ? (locale === 'de' ? 'Monatlich erkannt' : 'Detected monthly')
          : `${commitmentBurden.toFixed(0)}% ${locale === 'de' ? 'vom Einkommen' : 'of income'}`,
        meter: commitmentBurden === null ? 0 : clamp(commitmentBurden, 0, 100),
        tone: commitmentBurden === null ? 'neutral' : commitmentBurden <= 25 ? 'good' : commitmentBurden <= 45 ? 'warn' : 'bad',
      },
    ],
  };
}

function DashboardHealthStrip({
  score,
  healthLabel,
  items,
  locale,
}: ReturnType<typeof buildDashboardHealth> & { locale: string }) {
  const scoreTone = score >= 80 ? 'text-[#4ADE80]' : score >= 60 ? 'text-[#f59e0b]' : 'text-[#ef4444]';
  const meterTone: Record<string, string> = {
    good: 'bg-[#4ADE80]',
    warn: 'bg-[#f59e0b]',
    bad: 'bg-[#ef4444]',
    neutral: 'bg-white/[0.22]',
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Finanz-Check' : 'Financial Health'}
          </p>
          <p className="mt-1 text-sm text-white/[0.55]">
            {locale === 'de' ? 'Frühwarnung für Cashflow, Budgets und Risiko' : 'Early signal for cash flow, budgets, and risk'}
          </p>
        </div>
        <div className="text-right">
          <p className={`font-mono text-3xl font-extrabold leading-none ${scoreTone}`}>{score}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-white/[0.4]">{healthLabel}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="border border-white/[0.06] bg-black/[0.14] p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">{item.label}</p>
                <p className="mt-2 font-mono text-base font-bold text-white/[0.88]">{item.value}</p>
              </div>
              <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meterTone[item.tone]}`} />
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className={`h-full rounded-full ${meterTone[item.tone]}`} style={{ width: `${item.meter}%` }} />
            </div>
            <p className="mt-2 truncate text-[11px] text-white/[0.38]">{item.caption}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateKey(date);
}

/** Failed queries must not look like an empty account, least of all in a stored snapshot. */
function rowsOf(result: { data: any[] | null; error: { message: string } | null }): any[] {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

async function loadDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const now = new Date();
  const month = toDateKey(new Date(now.getFullYear(), now.getMonth(), 1));
  const nextMonth = toDateKey(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  // Also covers the current month, which the budgets need.
  const since = daysAgo(REPLAY_DAYS);

  const [profileRes, accountsRes, insightsRes, snapshotsRes, budgetsRes, goalsRes, recurringRes, categoriesRes] =
    await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id),
      supabase
        .from('ai_insights')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_dismissed', false)
        .neq('type', 'insurance')
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('net_worth_snapshots')
        .select('snapshot_date, net_worth, currency')
        .eq('user_id', user.id)
        .order('snapshot_date', { ascending: false })
        .limit(90),
      supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', month).order('category'),
      supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('recurring_items').select('*').eq('user_id', user.id).eq('is_active', true).order('next_due_date'),
      supabase.from('categories').select('*').eq('user_id', user.id).order('sort_order'),
    ]);

  const currency: string = profileRes.data?.currency ?? DEFAULT_CURRENCY;
  const locale: string = profileRes.data?.locale ?? 'en';
  const accounts = rowsOf(accountsRes);
  const accountIds = accounts.map((account) => account.id);

  const [latestRes, periodRows, holdingsRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .in('account_id', accountIds)
      .order('date', { ascending: false })
      .limit(8),
    fetchAll((from, to) =>
      supabase
        .from('transactions')
        .select('*')
        .in('account_id', accountIds)
        .gte('date', since)
        .order('date', { ascending: false })
        .order('id')
        .range(from, to),
    ),
    supabase.from('investment_holdings').select('*').in('account_id', accountIds),
  ]);
  const rawHoldings = rowsOf(holdingsRes);

  const { convert, missing } = await loadConverter(currency, [
    ...accounts.map((account) => account.currency),
    ...rawHoldings.map((holding) => holding.currency),
  ]);
  const latestTransactions = convertTransactions(rowsOf(latestRes), accounts, convert).converted;
  const periodTransactions = convertTransactions(periodRows, accounts, convert).converted;
  const holdings = convertHoldings(rawHoldings, convert).converted;

  const cashAccounts = convertAccounts(accounts.filter((account) => !isHoldingsAccount(account.type)), convert).converted;
  const holdingsValue = holdings.reduce(
    (sum, holding) => sum + (Number(holding.shares) || 0) * (holding.current_price ?? holding.avg_cost_basis ?? 0),
    0,
  );
  const totalAssets = getTotalAssets(cashAccounts) + holdingsValue;
  const totalLiabilities = getTotalLiabilities(cashAccounts);
  const netWorth = totalAssets - totalLiabilities;

  const today = toDateKey(now);
  if (profileRes.data && missing.length === 0 && accounts.length > 0) {
    const { error } = await supabase.from('net_worth_snapshots').upsert(
      {
        user_id: user.id,
        total_assets: totalAssets,
        total_liabilities: totalLiabilities,
        net_worth: netWorth,
        currency,
        snapshot_date: today,
      },
      { onConflict: 'user_id,snapshot_date' },
    );
    if (error) console.error('Net worth snapshot failed:', error);
  }

  const cashAccountIds = new Set(cashAccounts.map((account) => account.id));
  const chartData = buildNetWorthSeries({
    snapshots: rowsOf(snapshotsRes).filter((snapshot) => snapshot.currency === currency),
    netWorth,
    transactions: periodTransactions.filter((tx) => cashAccountIds.has(tx.account_id)),
    today,
  });

  const spend = spendByCategory(periodTransactions.filter((tx) => tx.date >= month && tx.date < nextMonth));

  return {
    accounts,
    currency,
    locale,
    missing,
    latestTransactions,
    recentTransactions: periodTransactions.filter((tx) => tx.date >= daysAgo(30) && tx.date <= today),
    holdings,
    totalAssets,
    totalLiabilities,
    netWorth,
    chartData,
    insights: insightsRes.data ?? [],
    budgetsWithSpend: rowsOf(budgetsRes).map((budget) => ({ ...budget, current_spend: spend.get(budget.category) ?? 0 })),
    goals: rowsOf(goalsRes) as SavingsGoal[],
    recurring: rowsOf(recurringRes) as RecurringItem[],
    categories: rowsOf(categoriesRes) as Category[],
  };
}

export default async function DashboardPage() {
  let dashboard: Awaited<ReturnType<typeof loadDashboard>>;
  try {
    dashboard = await loadDashboard();
  } catch (error) {
    console.error('Dashboard data fetch error:', error);
    return (
      <p role="alert" className="text-sm text-[#ef4444]">
        Das Dashboard konnte nicht geladen werden. Lade die Seite neu. / Could not load the dashboard. Reload the page.
      </p>
    );
  }
  if (!dashboard) return null;

  const {
    accounts, currency, locale, missing, latestTransactions, recentTransactions, holdings, totalAssets,
    totalLiabilities, netWorth, chartData, insights, budgetsWithSpend, goals, recurring, categories,
  } = dashboard;
  const { income, expenses, cashFlow } = summarizeCashFlow(recentTransactions);
  const netWorthChange = trendSince(chartData, 30);
  const dashboardInsights = insights.length > 0
    ? insights
    : buildDashboardInsights({
        netWorth,
        cashFlow,
        income,
        expenses,
        budgetsWithSpend,
        recurring,
        goals,
        holdings,
        currency,
        locale,
      });
  const dashboardHealth = buildDashboardHealth({
    totalAssets,
    totalLiabilities,
    cashFlow,
    income,
    budgetsWithSpend,
    recurring,
    currency,
    locale,
  });

  return (
    <div className="space-y-6">
      <MissingRatesNotice currencies={missing} locale={locale} />

      {/* Hero Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          title={locale === 'de' ? 'Gesamtvermögen' : 'Total Net Worth'}
          value={formatCurrency(netWorth, currency, locale)}
          trend={netWorthChange !== null ? `${netWorthChange >= 0 ? '↑' : '↓'} ${Math.abs(netWorthChange).toFixed(1)}% ${locale === 'de' ? 'in 30 Tagen' : 'in 30 days'}` : undefined}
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

      <DashboardHealthStrip {...dashboardHealth} locale={locale} />

      {/* Chart + Insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NetWorthChart data={chartData} currency={currency} locale={locale} />
        </div>
        <InsightsPanel insights={dashboardInsights} locale={locale} />
      </div>

      {/* Smart Input */}
      <SmartInputBar accounts={accounts} currency={currency} locale={locale} />

      <TransactionList transactions={latestTransactions} categories={categories} currency={currency} locale={locale} />

      <div className="grid gap-4 lg:grid-cols-2">
        <SpendingBreakdown
          transactions={recentTransactions}
          categories={categories}
          currency={currency}
          period={locale === 'de' ? 'Letzte 30 Tage' : 'Last 30 days'}
          locale={locale}
        />
        <CashFlowForecast items={recurring} currency={currency} locale={locale} />
      </div>

      {/* Tier 1 Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BudgetOverview budgets={budgetsWithSpend} currency={currency} locale={locale} />
        <UpcomingBills items={recurring} currency={currency} locale={locale} />
        <GoalProgress goals={goals} locale={locale} />
      </div>
    </div>
  );
}
