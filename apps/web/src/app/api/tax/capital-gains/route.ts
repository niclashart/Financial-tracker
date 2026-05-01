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
    const { account_id, ticker, shares_sold, sale_price, cost_basis, sale_date, holding_id } = body;

    if (!account_id || !ticker || shares_sold == null || sale_price == null || cost_basis == null || !sale_date) {
      return NextResponse.json(
        { error: 'Missing required fields: account_id, ticker, shares_sold, sale_price, cost_basis, sale_date' },
        { status: 400 },
      );
    }

    const sharesSold = parseFloat(shares_sold);
    const salePrice = parseFloat(sale_price);
    const costBasis = parseFloat(cost_basis);

    if (!Number.isFinite(sharesSold) || !Number.isFinite(salePrice) || !Number.isFinite(costBasis)) {
      return NextResponse.json({ error: 'Invalid numeric values' }, { status: 400 });
    }

    const realized_gain = (salePrice - costBasis) * sharesSold;

    const { data, error } = await supabase
      .from('capital_gains_events')
      .insert({
        user_id: user.id,
        account_id,
        ticker,
        shares_sold: sharesSold,
        sale_price: salePrice,
        cost_basis: costBasis,
        realized_gain,
        sale_date,
        holding_id: holding_id ?? null,
      })
      .select('id')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id: data.id, realized_gain }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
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
