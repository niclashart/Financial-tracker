import { createClient } from '@/lib/supabase/server';
import { DateRangePicker } from '@/components/reports/DateRangePicker';
import { PeriodComparison } from '@/components/reports/PeriodComparison';
import { SpendingTrendsChart } from '@/components/reports/SpendingTrendsChart';
import { IncomeExpenseBarChart } from '@/components/reports/IncomeExpenseBarChart';
import { CategoryStackedChart } from '@/components/reports/CategoryStackedChart';
import { TopVendorsList } from '@/components/reports/TopVendorsList';
import { SavingsRateTracker } from '@/components/reports/SavingsRateTracker';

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

  let currency = 'USD';
  let locale = 'en';
  let transactions: any[] = [];
  let categories: any[] = [];

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? 'USD';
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
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .in('account_id', accountIds)
        .gte('date', from)
        .lt('date', to)
        .order('date', { ascending: true });
      transactions = txData ?? [];
    }
  } catch (e) {
    console.error('Reports data fetch error:', e);
  }

  // Income categories
  const incomeCategories = new Set(['Income', 'Dividend']);

  // 1. Monthly income/expenses
  const monthlyMap = new Map<string, { income: number; expenses: number }>();
  for (const tx of transactions) {
    const month = String(tx.date).substring(0, 7);
    const amount = Number(tx.amount);
    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, { income: 0, expenses: 0 });
    }
    const entry = monthlyMap.get(month)!;
    if (amount > 0 || incomeCategories.has(tx.category)) {
      entry.income += Math.abs(amount);
    } else {
      entry.expenses += Math.abs(amount);
    }
  }
  const monthlyData = [...monthlyMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { income, expenses }]) => ({ month, income, expenses }));

  // 2. Category by month (stacked)
  const categoryByMonthMap = new Map<string, Map<string, number>>();
  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (amount >= 0 && !incomeCategories.has(tx.category)) continue;
    if (incomeCategories.has(tx.category)) continue;
    const month = String(tx.date).substring(0, 7);
    const category = tx.category || (locale === 'de' ? 'Sonstiges' : 'Other');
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
  const catColorFromDB = new Map(categories.map((c: any) => [c.name, c.color]));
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
  const fromDate = new Date(from);
  const toDate = new Date(to);
  const periodDays = Math.round((toDate.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24));

  const currentIncome = monthlyData.reduce((s, m) => s + m.income, 0);
  const currentExpenses = monthlyData.reduce((s, m) => s + m.expenses, 0);
  const currentSavings = currentIncome - currentExpenses;

  // Previous period: same length before 'from'
  const prevTo = new Date(fromDate);
  const prevFrom = new Date(fromDate);
  prevFrom.setDate(prevFrom.getDate() - periodDays);
  const prevFromStr = `${prevFrom.getFullYear()}-${String(prevFrom.getMonth() + 1).padStart(2, '0')}-${String(prevFrom.getDate()).padStart(2, '0')}`;
  const prevToStr = `${prevTo.getFullYear()}-${String(prevTo.getMonth() + 1).padStart(2, '0')}-${String(prevTo.getDate()).padStart(2, '0')}`;

  let previousIncome = 0;
  let previousExpenses = 0;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: accountData } = await supabase
        .from('accounts')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_active', true);
      const accountIds = (accountData ?? []).map((a: any) => a.id);

      if (accountIds.length > 0) {
        const { data: prevTxData } = await supabase
          .from('transactions')
          .select('amount, category')
          .in('account_id', accountIds)
          .gte('date', prevFromStr)
          .lt('date', prevToStr);

        for (const tx of prevTxData ?? []) {
          const amount = Number(tx.amount);
          if (amount > 0 || incomeCategories.has(tx.category)) {
            previousIncome += Math.abs(amount);
          } else {
            previousExpenses += Math.abs(amount);
          }
        }
      }
    }
  } catch {
    // Previous period fetch is best-effort
  }

  const previousSavings = previousIncome - previousExpenses;

  const periodComparison = {
    current: { income: currentIncome, expenses: currentExpenses, savings: currentSavings },
    previous: { income: previousIncome, expenses: previousExpenses, savings: previousSavings },
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">
        {locale === 'de' ? 'Berichte & Analysen' : 'Reports & Analytics'}
      </h1>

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
