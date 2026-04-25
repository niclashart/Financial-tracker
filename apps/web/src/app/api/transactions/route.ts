import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, amount, category, vendor, date, description, source } = body;

    if (!account_id || !amount || !date) {
      return NextResponse.json(
        { error: 'Missing required fields: account_id, amount, date' },
        { status: 400 }
      );
    }

    const { error } = await supabase.from('transactions').insert({
      account_id,
      amount: parseFloat(amount),
      category: category ?? null,
      vendor: vendor ?? null,
      description: description ?? null,
      date,
      source: source ?? 'manual',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
