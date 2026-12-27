import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { HoldingCreate, HoldingDelete, HoldingUpdate, parseBody } from '@/lib/validation';
import { describeTrade } from '@/lib/trades';
import { loadConverter } from '@/lib/yahoo-finance';

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function getAccountIds(supabase: Supabase, userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('accounts').select('id').eq('user_id', userId);
  if (error) throw new Error(error.message);
  return data.map((account) => account.id);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, HoldingCreate);
  if (response) return response;

  const [accountRes, profileRes, existingRes] = await Promise.all([
    supabase.from('accounts').select('id, currency').eq('id', body.account_id).eq('user_id', user.id).maybeSingle(),
    supabase.from('profiles').select('currency').eq('id', user.id).single(),
    supabase
      .from('investment_holdings')
      .select('*')
      .eq('account_id', body.account_id)
      .eq('ticker', body.ticker)
      .limit(1)
      .maybeSingle(),
  ]);
  if (!accountRes.data) return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  if (existingRes.error) return NextResponse.json({ error: existingRes.error.message }, { status: 500 });

  // The form sends prices in the profile currency, broker positions keep their own.
  const profileCurrency: string = profileRes.data?.currency ?? DEFAULT_CURRENCY;
  const accountCurrency: string = accountRes.data.currency ?? profileCurrency;
  const existing = existingRes.data;
  const holdingCurrency: string = existing?.currency ?? profileCurrency;

  const [toHolding, toAccount] = await Promise.all([
    loadConverter(holdingCurrency, [profileCurrency]),
    loadConverter(accountCurrency, [profileCurrency]),
  ]);
  if (toHolding.missing.length > 0 || toAccount.missing.length > 0) {
    return NextResponse.json({ error: 'Exchange rate unavailable, please try again later' }, { status: 503 });
  }
  const newCost = body.avg_cost_basis ? toHolding.convert(body.avg_cost_basis, profileCurrency) : null;
  const newPrice = body.current_price ? toHolding.convert(body.current_price, profileCurrency) : null;

  let holding;
  if (existing) {
    const existingShares = Number(existing.shares) || 0;
    const existingCost = Number(existing.avg_cost_basis) || null;
    const totalShares = existingShares + body.shares;
    const avgCost =
      existingCost && newCost
        ? (existingShares * existingCost + body.shares * newCost) / totalShares
        : (newCost ?? existingCost);

    holding = await supabase
      .from('investment_holdings')
      .update({
        name: body.name ?? existing.name,
        shares: totalShares,
        avg_cost_basis: avgCost,
        current_price: newPrice ?? existing.current_price,
        asset_type: body.asset_type,
        purchase_date: existing.purchase_date ?? body.purchase_date,
        notes: body.notes ?? existing.notes,
        last_updated: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();
  } else {
    holding = await supabase
      .from('investment_holdings')
      .insert({ ...body, avg_cost_basis: newCost, current_price: newPrice })
      .select()
      .single();
  }
  if (holding.error) return NextResponse.json({ error: holding.error.message }, { status: 500 });

  if (body.avg_cost_basis) {
    const { error } = await supabase.from('transactions').insert({
      account_id: body.account_id,
      amount: -toAccount.convert(body.shares * body.avg_cost_basis, profileCurrency)!,
      category: 'Investment Buy',
      description: describeTrade('buy', body.shares, body.ticker),
      date: body.purchase_date ?? new Date().toISOString().split('T')[0],
      source: 'manual',
    });
    // The holding is saved already; reporting failure would make the user add it twice.
    if (error) console.error('Recording the purchase failed:', error.message);
  }

  return NextResponse.json(holding.data, { status: existing ? 200 : 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: body, response } = await parseBody(request, HoldingUpdate);
  if (response) return response;
  const { id, ...updates } = body;

  const { data, error } = await supabase
    .from('investment_holdings')
    .update({ ...updates, last_updated: new Date().toISOString() })
    .eq('id', id)
    .in('account_id', await getAccountIds(supabase, user.id))
    .select('id')
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: ids, response } = await parseBody(request, HoldingDelete);
  if (response) return response;

  const { error } = await supabase
    .from('investment_holdings')
    .delete()
    .in('id', ids)
    .in('account_id', await getAccountIds(supabase, user.id));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
