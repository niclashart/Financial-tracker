import { createClient } from '@/lib/supabase/server';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { NetWorthChart } from '@/components/dashboard/NetWorthChart';
import { InsightsPanel } from '@/components/dashboard/InsightsPanel';
import type { Category } from '@financeos/core';

import { SmartInputBar } from '@/components/transactions/SmartInputBar';
import { TransactionList } from '@/components/transactions/TransactionList';
import { getTotalAssets, getTotalLiabilities } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

import { BudgetOverview } from '@/components/budgets/BudgetOverview';
import { GoalProgress } from '@/components/goals/GoalProgress';
import { UpcomingBills } from '@/components/recurring/UpcomingBills';
import { SpendingBreakdown } from '@/components/dashboard/SpendingBreakdown';
import { CashFlowForecast } from '@/components/dashboard/CashFlowForecast';

export const dynamic = 'force-dynamic';

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildNetWorthChartData(snapshots: any[], netWorth: number, transactions: any[]) {
  const today = new Date();
  const todayKey = toDateKey(today);

  if (snapshots.length > 0) {
    const points = snapshots
      .map((s: any) => ({
        date: s.snapshot_date,
        netWorth: Number(s.net_worth),
      }))
      .filter((point) => point.date && Number.isFinite(point.netWorth));
    const todayIndex = points.findIndex((point) => point.date === todayKey);

    if (todayIndex >= 0) {
      points[todayIndex] = { date: todayKey, netWorth };
    } else {
      points.push({ date: todayKey, netWorth });
    }

    return points.sort((a, b) => a.date.localeCompare(b.date)).slice(-90);
  }

  const ignoredCategories = new Set(['Investment Buy', 'Investment Sell']);
  const points: { date: string; netWorth: number }[] = [];

  for (let daysAgo = 84; daysAgo >= 0; daysAgo -= 7) {
    const pointDate = new Date(today);
    pointDate.setDate(today.getDate() - daysAgo);
    const dateKey = toDateKey(pointDate);
    const futureCashFlow = transactions
      .filter((tx: any) => !ignoredCategories.has(tx.category))
      .filter((tx: any) => tx.date > dateKey)
      .reduce((sum: number, tx: any) => sum + Number(tx.amount), 0);

    points.push({
      date: dateKey,
      netWorth: netWorth - futureCashFlow,
    });
  }

  if (points.length === 0) {
    return [
      { date: toDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30)), netWorth },
      { date: toDateKey(today), netWorth },
    ];
  }

  return points;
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
      ? `Dein 30-Tage-Cashflow ist negativ: ${formatCurrency(cashFlow, currency, locale)}. Pruefe groesste Ausgabentreiber.`
      : `Your 30-day cash flow is negative: ${formatCurrency(cashFlow, currency, locale)}. Review biggest spending drivers.`,
    noIncome: locale === 'de'
      ? 'Keine Einnahmen in den letzten 30 Tagen erkannt.'
      : 'No income detected in the last 30 days.',
    noBudget: locale === 'de'
      ? 'Noch keine Budgets fuer diesen Monat. Lege Limits fuer deine groessten Kategorien fest.'
      : 'No budgets for this month yet. Add limits for your biggest categories.',
    overBudget: (category: string) => locale === 'de'
      ? `${category} liegt ueber Budget. Reduziere Ausgaben oder erhoehe Limit bewusst.`
      : `${category} is over budget. Reduce spend or raise the limit intentionally.`,
    upcomingBills: locale === 'de'
      ? `${recurring.length} aktive wiederkehrende Zahlungen erkannt. Cashflow-Prognose bleibt dadurch planbarer.`
      : `${recurring.length} active recurring payments detected. Cash-flow forecast is more predictable.`,
    noGoals: locale === 'de'
      ? 'Noch keine Sparziele. Ein Ziel macht ueberschuessigen Cashflow sichtbarer.'
      : 'No savings goals yet. A goal makes surplus cash flow easier to direct.',
    holdings: locale === 'de'
      ? `${holdings.length} Investment-Positionen im Vermoegen beruecksichtigt.`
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
      insight_text: t.overBudget(overBudget.category),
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
            {locale === 'de' ? 'Finanz-Health' : 'Financial Health'}
          </p>
          <p className="mt-1 text-sm text-white/[0.55]">
            {locale === 'de' ? 'Fruehwarnung fuer Cashflow, Budgets und Risiko' : 'Early signal for cash flow, budgets, and risk'}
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

export default async function DashboardPage() {
  let accounts: any[] = [];
  let transactions: any[] = [];
  let holdings: any[] = [];
  let insights: any[] = [];
  let snapshots: any[] = [];
  let currency = 'USD';
  let locale = 'en';
  let budgetsWithSpend: any[] = [];
  let goals: any[] = [];
  let recurring: any[] = [];
  let categories: Category[] = [];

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
    }

    // Tier 1 data
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const month = toDateKey(monthStart);
    const nextMonth = toDateKey(nextMonthStart);

    const [rawBudgets, rawGoals, rawRecurring, catRes] = await Promise.all([
      supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', month).order('category'),
      supabase.from('savings_goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('recurring_items').select('*').eq('user_id', user.id).eq('is_active', true).order('next_due_date'),
      supabase.from('categories').select('*').eq('user_id', user.id).order('sort_order'),
    ]);

    const budgets = rawBudgets.data ?? [];
    goals = (rawGoals.data ?? []) as import('@financeos/core').SavingsGoal[];
    recurring = (rawRecurring.data ?? []) as import('@financeos/core').RecurringItem[];
    categories = (catRes.data ?? []) as Category[];

    if (budgets.length > 0 && accounts.length > 0) {
      const categories = budgets.map((b: any) => b.category);
      const accountIds = accounts.map((a: any) => a.id);
      const { data: txs } = await supabase
        .from('transactions')
        .select('amount, category')
        .in('account_id', accountIds)
        .in('category', categories)
        .gte('date', month)
        .lt('date', nextMonth);

      const spendByCategory = new Map<string, number>();
      for (const tx of txs ?? []) {
        const category = tx.category ?? 'Other';
        spendByCategory.set(category, (spendByCategory.get(category) ?? 0) + Math.abs(Number(tx.amount)));
      }

      budgetsWithSpend = budgets.map((b: any) => ({
        ...b,
        current_spend: spendByCategory.get(b.category) ?? 0,
      }));
    } else {
      budgetsWithSpend = budgets.map((b: any) => ({ ...b, current_spend: 0 }));
    }
  } catch (e) {
    console.error('Dashboard data fetch error:', e);
  }

  // Calculate dashboard metrics
  const nonInvestmentAccounts = accounts.filter((a: any) => a.type !== 'investment');
  const investmentHoldingsValue = holdings.reduce((sum: number, h: any) => {
    const shares = Number(h.shares) || 0;
    const storedPrice = h.current_price != null ? Number(h.current_price) : null;
    const costBasis = h.avg_cost_basis != null ? Number(h.avg_cost_basis) : null;
    const price = storedPrice ?? costBasis ?? 0;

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
  const chartData = buildNetWorthChartData(snapshots, netWorth, transactions);

  // Net worth trend
  const lastSnapshot = chartData[chartData.length - 1];
  const prevSnapshot = chartData[chartData.length - 2];
  const netWorthChange = lastSnapshot && prevSnapshot && Number(prevSnapshot.netWorth) !== 0
    ? ((Number(lastSnapshot.netWorth) - Number(prevSnapshot.netWorth)) / Number(prevSnapshot.netWorth)) * 100
    : null;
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

      <TransactionList transactions={transactions.slice(0, 8)} categories={categories} currency={currency} locale={locale} />

      <div className="grid gap-4 lg:grid-cols-2">
        <SpendingBreakdown transactions={recentTxns} categories={categories} currency={currency} locale={locale} />
        <CashFlowForecast items={recurring} currency={currency} locale={locale} />
      </div>

      {/* Tier 1 Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <BudgetOverview budgets={budgetsWithSpend} locale={locale} />
        <UpcomingBills items={recurring} locale={locale} />
        <GoalProgress goals={goals} locale={locale} />
      </div>
    </div>
  );
}
