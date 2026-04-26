import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { detectRecurring } from '@financeos/core';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', user.id)
    .gte('date', ninetyDaysAgo.toISOString().split('T')[0])
    .order('date', { ascending: false });

  const detected = detectRecurring(transactions ?? []);

  const { data: existing } = await supabase
    .from('recurring_items')
    .select('vendor_name')
    .eq('user_id', user.id);

  const existingNames = new Set((existing ?? []).map(e => e.vendor_name.toLowerCase()));
  const newItems = detected.filter(d => !existingNames.has(d.vendor_name.toLowerCase()));

  return NextResponse.json(newItems);
}