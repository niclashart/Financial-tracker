import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { syncDividendTransactions } from '@/lib/dividend-sync';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const created = await syncDividendTransactions(user.id);
  return NextResponse.json({ created });
}
