import { createClient } from '@/lib/supabase/server';
import { TransactionList } from '@/components/transactions/TransactionList';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { SmartInputBar } from '@/components/transactions/SmartInputBar';
import { SpendingBreakdown } from '@/components/dashboard/SpendingBreakdown';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { convertTransactions } from '@/lib/currency';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadConverter } from '@/lib/yahoo-finance';
import type { Category } from '@financeos/core';
import { categoryLabel } from '@/lib/category-label';

export const dynamic = 'force-dynamic';

function normalizeMonthKey(month: string) {
  return month.length === 7 ? `${month}-01` : month;
}

function nextMonthKey(month: string) {
  const start = new Date(normalizeMonthKey(month));
  const next = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  const year = next.getFullYear();
  const nextMonth = String(next.getMonth() + 1).padStart(2, '0');
  return `${year}-${nextMonth}-01`;
}

interface TransactionsPageProps {
  searchParams?: Promise<{
    category?: string;
    month?: string;
  }>;
}

export default async function TransactionsPage({ searchParams }: TransactionsPageProps) {
  let accounts: any[] = [];
  let transactions: any[] = [];
  let categories: Category[] = [];
  let currency = DEFAULT_CURRENCY;
  let missingRates: string[] = [];
  let locale = 'en';
  const params = await searchParams;
  const categoryFilter = params?.category;
  const monthFilter = params?.month ? normalizeMonthKey(params.month) : null;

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

    accounts = accountData ?? [];

    const { data: catData } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order');
    categories = catData ?? [];

    if (accounts.length > 0) {
      const accountIds = accounts.map((a: any) => a.id);
      let txQuery = supabase
        .from('transactions')
        .select('*')
        .in('account_id', accountIds)
        .order('date', { ascending: false });

      if (categoryFilter) txQuery = txQuery.eq('category', categoryFilter);
      if (monthFilter) {
        txQuery = txQuery
          .gte('date', monthFilter)
          .lt('date', nextMonthKey(monthFilter));
      }

      const { data: txData } = await txQuery.limit(100);
      const { convert, missing } = await loadConverter(currency, accounts.map((a: any) => a.currency));
      transactions = convertTransactions(txData ?? [], accounts, convert).converted;
      missingRates = missing;
    }
  } catch (e) {
    console.error('Transactions page error:', e);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-white/[0.9]">
        {locale === 'de' ? 'Transaktionen' : 'Transactions'}
      </h1>
      {(categoryFilter || monthFilter) && (
        <p className="text-sm text-white/[0.5]">
          {locale === 'de' ? 'Filter' : 'Filter'}: {[categoryFilter && categoryLabel(categoryFilter, locale), monthFilter?.slice(0, 7)].filter(Boolean).join(' · ')}
        </p>
      )}

      <MissingRatesNotice currencies={missingRates} locale={locale} />

      <SmartInputBar accounts={accounts} currency={currency} locale={locale} />

      <TransactionForm accounts={accounts} categories={categories} locale={locale} />

      <SpendingBreakdown
        transactions={transactions}
        categories={categories}
        currency={currency}
        locale={locale}
        title={locale === 'de' ? 'Ausgaben nach Kategorie' : 'Expenses by Category'}
        period={locale === 'de' ? `${transactions.length} Buchungen` : `${transactions.length} transactions`}
      />

      <TransactionList transactions={transactions} categories={categories} currency={currency} locale={locale} />
    </div>
  );
}
