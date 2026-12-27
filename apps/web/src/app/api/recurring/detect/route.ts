import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { detectCurrentRecurring, RECURRING_LOOKBACK_DAYS } from '@financeos/core';
import { convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadConverter } from '@/lib/yahoo-finance';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [accountsRes, profileRes, existingRes] = await Promise.all([
    supabase.from('accounts').select('id, currency').eq('user_id', user.id),
    supabase.from('profiles').select('currency').eq('id', user.id).single(),
    supabase.from('recurring_items').select('vendor_name').eq('user_id', user.id),
  ]);
  const failed = accountsRes.error ?? existingRes.error;
  if (failed) return NextResponse.json({ error: failed.message }, { status: 500 });
  const accounts = accountsRes.data ?? [];

  const today = new Date();
  const since = new Date(today);
  since.setDate(since.getDate() - RECURRING_LOOKBACK_DAYS);

  try {
    const transactions = await fetchAll((from, to) =>
      supabase
        .from('transactions')
        .select('*')
        .in('account_id', accounts.map((account) => account.id))
        .lt('amount', 0)
        .gte('date', since.toISOString().split('T')[0])
        .order('id')
        .range(from, to),
    );

    // Recurring items have no currency of their own, they are kept in the profile currency.
    const { convert } = await loadConverter(
      profileRes.data?.currency ?? DEFAULT_CURRENCY,
      accounts.map((account) => account.currency),
    );
    const detected = detectCurrentRecurring(convertTransactions(transactions, accounts, convert).converted, today);

    const existingNames = new Set((existingRes.data ?? []).map((item) => item.vendor_name.toLowerCase()));
    return NextResponse.json(detected.filter((item) => !existingNames.has(item.vendor_name.toLowerCase())));
  } catch (error) {
    console.error('Recurring detection failed:', error);
    return NextResponse.json({ error: 'Detection failed' }, { status: 500 });
  }
}
