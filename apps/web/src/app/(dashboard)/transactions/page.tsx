import { createClient } from '@/lib/supabase/server';
import { TransactionList } from '@/components/transactions/TransactionList';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { SmartInputBar } from '@/components/transactions/SmartInputBar';

export default async function TransactionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const [accountsRes, transactionsRes] = await Promise.all([
    supabase.from('accounts').select('*').eq('user_id', user.id).eq('is_active', true),
    supabase.from('transactions').select('*, accounts!inner(user_id)').eq('accounts.user_id', user.id).order('date', { ascending: false }).limit(50),
  ]);

  const accounts = accountsRes.data ?? [];
  const transactions = transactionsRes.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Transactions</h1>

      <SmartInputBar onParsed={() => {}} />

      <TransactionForm accounts={accounts} onSubmit={() => {}} />

      <TransactionList transactions={transactions} />
    </div>
  );
}
