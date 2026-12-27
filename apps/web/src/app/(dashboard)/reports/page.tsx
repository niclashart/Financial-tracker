import { createClient } from '@/lib/supabase/server';
import { DateRangePicker } from '@/components/reports/DateRangePicker';
import { PeriodComparison } from '@/components/reports/PeriodComparison';
import { SpendingTrendsChart } from '@/components/reports/SpendingTrendsChart';
import { IncomeExpenseBarChart } from '@/components/reports/IncomeExpenseBarChart';
import { CategoryStackedChart } from '@/components/reports/CategoryStackedChart';
import { TopVendorsList } from '@/components/reports/TopVendorsList';
import { SavingsRateTracker } from '@/components/reports/SavingsRateTracker';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { isInvestmentTransfer, summarizeCashFlow } from '@financeos/core';
import { convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadConverter } from '@/lib/yahoo-finance';
import { categoryLabel } from '@/lib/category-label';

export const dynamic = 'force-dynamic';

interface ReportsPageProps {
  searchParams?: Promise<{ from?: string; to?: string }>;
}

const CATEGORY_PALETTE = [
  '#DA5427', '#4ADE80', '#3B82F6', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1',
  '#E11D48', '#84CC16', '#A855F7', '#22D3EE', '#FB923C',
];

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const params = await searchParams;
  const today = new Date();
  const defaultFrom = `${today.getFullYear()}-01-01`;
  const defaultToRaw = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const defaultTo = `${defaultToRaw.getFullYear()}-${String(defaultToRaw.getMonth() + 1).padStart(2, '0')}-${String(defaultToRaw.getDate()).padStart(2, '0')}`;

  const from = params?.from || defaultFrom;
  const to = params?.to || defaultTo;

  let currency = DEFAULT_CURRENCY;
  let locale = 'en';
  let transactions: any[] = [];
  let previousTransactions: any[] = [];
  let missingRates: string[] = [];
  let categories: any[] = [];

  // Previous period: same length before 'from'
  const periodDays = Math.round((new Date(to).getTime() - new Date(from).getTime()) / (1000 * 60 * 60 * 24));
  const previousFrom = new Date(from);
  previousFrom.setUTCDate(previousFrom.getUTCDate() - periodDays);

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? DEFAULT_CURRENCY;
    locale = profileRes.data?.locale ?? 'en';

    const { data: accountData } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true);

    const accounts = accountData ?? [];

    const { data: catData } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order');
    categories = catData ?? [];

    if (accounts.length > 0) {
      const accountIds = accounts.map((a: any) => a.id);
      const [periodRows, previousRows, rates] = await Promise.all([
        fetchAll((start, end) =>
          supabase
            .from('transactions')
            .select('*')
            .in('account_id', accountIds)
            .gte('date', from)
            .lt('date', to)
            .order('date', { ascending: true })
            .order('id')
            .range(start, end),
        ),
        fetchAll((start, end) =>
          supabase
            .from('transactions')
            .select('account_id, amount, category')
            .in('account_id', accountIds)
            .gte('date', previousFrom.toISOString().slice(0, 10))
            .lt('date', from)
            .order('id')
            .range(start, end),
        ),
        loadConverter(currency, accounts.map((a: any) => a.currency)),
      ]);
      const prepare = (rows: any[]) =>
        convertTransactions(rows, accounts, rates.convert).converted.filter((tx) => !isInvestmentTransfer(tx.category));
      transactions = prepare(periodRows);
      previousTransactions = prepare(previousRows);
      missingRates = rates.missing;
    }
  } catch (e) {
    console.error('Reports data fetch error:', e);
  }

  // Income categories
  const incomeCategories = new Set(['Income', 'Dividend']);

  // 1. Monthly income/expenses
  const transactionsByMonth = new Map<string, any[]>();
  for (const tx of transactions) {
    const month = String(tx.date).substring(0, 7);
    transactionsByMonth.set(month, [...(transactionsByMonth.get(month) ?? []), tx]);
  }
  const monthlyData = [...transactionsByMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, txs]) => {
      const { income, expenses } = summarizeCashFlow(txs);
      return { month, income, expenses };
    });

  // 2. Category by month (stacked)
  const categoryByMonthMap = new Map<string, Map<string, number>>();
  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (amount >= 0 && !incomeCategories.has(tx.category)) continue;
    if (incomeCategories.has(tx.category)) continue;
    const month = String(tx.date).substring(0, 7);
    const category = categoryLabel(tx.category || 'Other', locale);
    if (!categoryByMonthMap.has(month)) {
      categoryByMonthMap.set(month, new Map());
    }
    const catMap = categoryByMonthMap.get(month)!;
    catMap.set(category, (catMap.get(category) ?? 0) + Math.abs(amount));
  }
  const categoryByMonth: { month: string; [key: string]: string | number }[] = [...categoryByMonthMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, catMap]) => {
      const row: { month: string; [key: string]: string | number } = { month };
      for (const [cat, val] of catMap.entries()) {
        row[cat] = val;
      }
      return row;
    });

  // Build category color map from DB categories + fallback palette
  const categoryColors: Record<string, string> = {};
  const allCategoryNames = new Set<string>();
  for (const row of categoryByMonth) {
    for (const key of Object.keys(row)) {
      if (key !== 'month') allCategoryNames.add(key);
    }
  }
  const catColorFromDB = new Map(categories.map((c: any) => [categoryLabel(c.name, locale), c.color]));
  let paletteIndex = 0;
  for (const name of allCategoryNames) {
    categoryColors[name] = catColorFromDB.get(name) ?? CATEGORY_PALETTE[paletteIndex % CATEGORY_PALETTE.length];
    paletteIndex++;
  }

  // 3. Top vendors
  const vendorMap = new Map<string, { total: number; count: number }>();
  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (amount >= 0 && !incomeCategories.has(tx.category)) continue;
    if (incomeCategories.has(tx.category)) continue;
    const vendor = tx.vendor || tx.description || (locale === 'de' ? 'Unbekannt' : 'Unknown');
    if (!vendorMap.has(vendor)) {
      vendorMap.set(vendor, { total: 0, count: 0 });
    }
    const entry = vendorMap.get(vendor)!;
    entry.total += Math.abs(amount);
    entry.count += 1;
  }
  const topVendors = [...vendorMap.entries()]
    .map(([name, { total, count }]) => ({ name, total, count }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  // 4. Savings rate per month
  const savingsRate = monthlyData.map(({ month, income, expenses }) => ({
    month,
    rate: income > 0 ? Math.round(((income - expenses) / income) * 10000) / 100 : 0,
  }));

  // 5. Period comparison
  const summarize = (txs: any[]) => {
    const { income, expenses, cashFlow } = summarizeCashFlow(txs);
    return { income, expenses, savings: cashFlow };
  };
  const periodComparison = { current: summarize(transactions), previous: summarize(previousTransactions) };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">
        {locale === 'de' ? 'Berichte & Analysen' : 'Reports & Analytics'}
      </h1>

      <MissingRatesNotice currencies={missingRates} locale={locale} />

      <DateRangePicker from={from} to={to} locale={locale} />

      <PeriodComparison
        current={periodComparison.current}
        previous={periodComparison.previous}
        currency={currency}
        locale={locale}
      />

      <SpendingTrendsChart
        data={monthlyData}
        currency={currency}
        locale={locale}
      />

      <IncomeExpenseBarChart
        data={monthlyData}
        currency={currency}
        locale={locale}
      />

      <CategoryStackedChart
        data={categoryByMonth}
        categoryColors={categoryColors}
        currency={currency}
        locale={locale}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <TopVendorsList
          vendors={topVendors}
          currency={currency}
          locale={locale}
        />
        <SavingsRateTracker
          data={savingsRate}
          locale={locale}
        />
      </div>
    </div>
  );
}
