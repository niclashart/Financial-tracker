import { NextRequest, NextResponse } from 'next/server';
import { CapitalGainCreate, parseBody } from '@/lib/validation';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: body, response } = await parseBody(request, CapitalGainCreate);
  if (response) return response;

  const { data: account } = await supabase
    .from('accounts')
    .select('id')
    .eq('id', body.account_id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!account) return NextResponse.json({ error: 'Account not found' }, { status: 404 });

  const realized_gain = (body.sale_price - body.cost_basis) * body.shares_sold;
  const { data, error } = await supabase
    .from('capital_gains_events')
    .insert({ ...body, user_id: user.id, realized_gain })
    .select('id')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ id: data.id, realized_gain }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year');

    let query = supabase
      .from('capital_gains_events')
      .select('*')
      .eq('user_id', user.id)
      .order('sale_date', { ascending: false });

    if (year) {
      const yearNum = parseInt(year, 10);
      if (Number.isFinite(yearNum)) {
        const startDate = `${yearNum}-01-01`;
        const endDate = `${yearNum}-12-31`;
        query = query.gte('sale_date', startDate).lte('sale_date', endDate);
      }
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch capital gains events' }, { status: 500 });
  }
}
