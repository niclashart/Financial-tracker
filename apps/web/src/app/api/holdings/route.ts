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
    const { account_id, ticker, name, shares, avg_cost_basis, current_price, asset_type, purchase_date, notes } = body;

    if (!account_id || !ticker || !shares || !asset_type) {
      return NextResponse.json(
        { error: 'Missing required fields: account_id, ticker, shares, asset_type' },
        { status: 400 },
      );
    }

    // Verify account belongs to user
    const { data: account } = await supabase
      .from('accounts')
      .select('id')
      .eq('id', account_id)
      .eq('user_id', user.id)
      .single();

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const normalizedTicker = ticker.toUpperCase();
    const newShares = parseFloat(shares);
    const newAvgCostBasis = avg_cost_basis ? parseFloat(avg_cost_basis) : null;
    const newCurrentPrice = current_price ? parseFloat(current_price) : null;

    if (!Number.isFinite(newShares) || newShares <= 0) {
      return NextResponse.json({ error: 'Shares must be greater than 0' }, { status: 400 });
    }

    const { data: existingHolding, error: existingError } = await supabase
      .from('investment_holdings')
      .select('*')
      .eq('account_id', account_id)
      .eq('ticker', normalizedTicker)
      .limit(1)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json({ error: existingError.message }, { status: 500 });
    }

    if (existingHolding) {
      const existingShares = Number(existingHolding.shares) || 0;
      const totalShares = existingShares + newShares;
      const existingCost = Number(existingHolding.avg_cost_basis);
      const hasExistingCost = Number.isFinite(existingCost) && existingCost > 0;
      const hasNewCost = newAvgCostBasis !== null && Number.isFinite(newAvgCostBasis) && newAvgCostBasis > 0;
      const avgCostBasis = hasExistingCost && hasNewCost
        ? ((existingShares * existingCost) + (newShares * newAvgCostBasis)) / totalShares
        : hasNewCost
          ? newAvgCostBasis
          : hasExistingCost
            ? existingCost
            : null;

      const { data, error } = await supabase
        .from('investment_holdings')
        .update({
          name: name ?? existingHolding.name,
          shares: totalShares,
          avg_cost_basis: avgCostBasis,
          current_price: newCurrentPrice ?? existingHolding.current_price,
          asset_type,
          purchase_date: existingHolding.purchase_date ?? purchase_date ?? null,
          notes: notes ?? existingHolding.notes,
          last_updated: new Date().toISOString(),
        })
        .eq('id', existingHolding.id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      // Create transaction for the additional shares bought
      if (hasNewCost) {
        await supabase.from('transactions').insert({
          account_id,
          amount: -(newShares * newAvgCostBasis),
          category: 'Investment Buy',
          description: `Buy ${newShares}x ${normalizedTicker}`,
          date: purchase_date ?? new Date().toISOString().split('T')[0],
          source: 'manual',
        });
      }

      return NextResponse.json(data, { status: 200 });
    }

    const { data, error } = await supabase
      .from('investment_holdings')
      .insert({
        account_id,
        ticker: normalizedTicker,
        name: name ?? null,
        shares: newShares,
        avg_cost_basis: newAvgCostBasis,
        current_price: newCurrentPrice,
        asset_type,
        purchase_date: purchase_date ?? null,
        notes: notes ?? null,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Create transaction for the new holding purchase
    if (newAvgCostBasis !== null && Number.isFinite(newAvgCostBasis) && newAvgCostBasis > 0) {
      await supabase.from('transactions').insert({
        account_id,
        amount: -(newShares * newAvgCostBasis),
        category: 'Investment Buy',
        description: `Buy ${newShares}x ${normalizedTicker}`,
        date: purchase_date ?? new Date().toISOString().split('T')[0],
        source: 'manual',
      });
    }

    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing holding id' }, { status: 400 });
    }

    const { error } = await supabase
      .from('investment_holdings')
      .update(updates)
      .eq('id', id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id, ids } = await request.json();
    const holdingIds = Array.isArray(ids) ? ids : id ? [id] : [];

    if (holdingIds.length === 0) {
      return NextResponse.json({ error: 'Missing holding id' }, { status: 400 });
    }

    const { error } = await supabase
      .from('investment_holdings')
      .delete()
      .in('id', holdingIds);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
