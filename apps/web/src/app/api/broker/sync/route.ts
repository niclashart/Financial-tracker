import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { fetchPositions, fetchTransactions, fetchDividends, testConnection } from '@/lib/trading212/api-client';
import { decrypt } from '@/lib/crypto';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, api_key } = body as { account_id: string; api_key?: string };

    if (!account_id) {
      return NextResponse.json({ error: 'Missing account_id' }, { status: 400 });
    }

    // Verify account belongs to user and get stored key
    const { data: account } = await supabase
      .from('accounts')
      .select('id, broker_api_key_encrypted')
      .eq('id', account_id)
      .eq('user_id', user.id)
      .single();

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // Use provided key, or fall back to stored encrypted key
    let resolvedApiKey = api_key;
    if (!resolvedApiKey && account.broker_api_key_encrypted) {
      try {
        resolvedApiKey = decrypt(account.broker_api_key_encrypted);
      } catch {
        return NextResponse.json({ error: 'Failed to decrypt stored API key' }, { status: 500 });
      }
    }

    if (!resolvedApiKey) {
      return NextResponse.json({ error: 'No API key provided or stored' }, { status: 400 });
    }

    // Test connection first
    const connected = await testConnection(resolvedApiKey);
    if (!connected) {
      return NextResponse.json({ error: 'Invalid Trading 212 API key' }, { status: 401 });
    }

    let totalProcessed = 0;
    let totalImported = 0;
    let totalSkipped = 0;
    const errors: string[] = [];

    // Sync positions
    try {
      const positions = await fetchPositions(resolvedApiKey);
      totalProcessed += positions.length;

      for (const pos of positions) {
        const { data: existing } = await supabase
          .from('investment_holdings')
          .select('id')
          .eq('account_id', account_id)
          .eq('ticker', pos.ticker)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('investment_holdings')
            .update({
              shares: pos.shares,
              avg_cost_basis: pos.avg_price,
              current_price: pos.current_price,
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            })
            .eq('id', existing.id);
          totalImported++;
        } else {
          const { error } = await supabase
            .from('investment_holdings')
            .insert({
              account_id,
              ticker: pos.ticker,
              name: pos.name,
              shares: pos.shares,
              avg_cost_basis: pos.avg_price,
              current_price: pos.current_price,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });
          if (error) { errors.push(`Position ${pos.ticker}: ${error.message}`); totalSkipped++; }
          else { totalImported++; }
        }
      }
    } catch (e) {
      errors.push(`Positions sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Sync transactions
    try {
      const transactions = await fetchTransactions(resolvedApiKey);
      totalProcessed += transactions.length;

      for (const tx of transactions) {
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', tx.id)
          .maybeSingle();

        if (existing) { totalSkipped++; continue; }

        const txAmount = tx.action === 'Buy' ? -(tx.total) : tx.total;
        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: txAmount,
            category: tx.action === 'Buy' ? 'Investment Buy' : 'Investment Sell',
            description: `${tx.action} ${tx.shares}x ${tx.ticker}`,
            date: tx.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: tx.id,
          });
        if (error) { errors.push(`TX ${tx.id}: ${error.message}`); totalSkipped++; }
        else { totalImported++; }
      }
    } catch (e) {
      errors.push(`Transactions sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Sync dividends
    try {
      const dividends = await fetchDividends(resolvedApiKey);
      totalProcessed += dividends.length;

      for (const div of dividends) {
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', div.id)
          .maybeSingle();

        if (existing) { totalSkipped++; continue; }

        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: div.total,
            category: 'Dividend',
            description: `Dividend ${div.ticker}`,
            date: div.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: div.id,
          });
        if (error) { errors.push(`Div ${div.id}: ${error.message}`); totalSkipped++; }
        else { totalImported++; }
      }
    } catch (e) {
      errors.push(`Dividends sync failed: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }

    // Log sync
    await supabase.from('broker_sync_log').insert({
      user_id: user.id,
      account_id,
      broker: 'trading212',
      sync_type: 'api_sync',
      status: errors.length > 0 ? (totalImported > 0 ? 'partial' : 'failed') : 'completed',
      records_processed: totalProcessed,
      records_imported: totalImported,
      records_skipped: totalSkipped,
      error_details: errors.length > 0 ? { errors } : null,
    });

    return NextResponse.json({
      imported: totalImported,
      skipped: totalSkipped,
      processed: totalProcessed,
      errors,
    });
  } catch {
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const accountId = searchParams.get('account_id');

  let query = supabase
    .from('broker_sync_log')
    .select('*')
    .eq('user_id', user.id)
    .eq('broker', 'trading212')
    .order('created_at', { ascending: false })
    .limit(20);

  if (accountId) {
    query = query.eq('account_id', accountId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
