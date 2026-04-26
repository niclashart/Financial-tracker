import { createClient } from '@/lib/supabase/server';
import { TransactionList } from '@/components/transactions/TransactionList';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { SmartInputBar } from '@/components/transactions/SmartInputBar';

export const dynamic = 'force-dynamic';

export default async function TransactionsPage() {
  let accounts: any[] = [];
  let transactions: any[] = [];
  let currency = 'USD';
  let locale = 'en';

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

    accounts = accountData ?? [];

    if (accounts.length > 0) {
      const accountIds = accounts.map((a: any) => a.id);
      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .in('account_id', accountIds)
        .order('date', { ascending: false })
        .limit(50);
      transactions = txData ?? [];
    }
  } catch (e) {
    console.error('Transactions page error:', e);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-white/[0.9]">
        {locale === 'de' ? 'Transaktionen' : 'Transactions'}
      </h1>

      <SmartInputBar accounts={accounts} currency={currency} locale={locale} />

      <TransactionForm accounts={accounts} locale={locale} />

      <TransactionList transactions={transactions} currency={currency} locale={locale} />
    </div>
  );
}
