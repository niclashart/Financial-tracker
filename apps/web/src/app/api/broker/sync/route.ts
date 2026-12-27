import { removeEstimatedDividend } from '@/lib/dividend-sync';
import { describeTrade } from '@/lib/trades';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { fetchPositions, fetchTransactions, fetchDividends, T212ApiError } from '@/lib/trading212/api-client';
import { decrypt } from '@/lib/crypto';
import type { T212Credentials, T212Environment } from '@/lib/trading212/types';

function parseStoredCredentials(value: string): T212Credentials | null {
  try {
    const parsed = JSON.parse(value) as Partial<T212Credentials>;
    if (typeof parsed.apiKey === 'string' && typeof parsed.apiSecret === 'string') {
      return {
        apiKey: parsed.apiKey,
        apiSecret: parsed.apiSecret,
        environment: parsed.environment === 'demo' ? 'demo' : 'live',
      };
    }
  } catch {
    return null;
  }

  return null;
}

function formatTrading212Error(area: string, error: unknown): string {
  if (error instanceof T212ApiError) {
    if (error.status === 403) {
      return `${area} sync failed: Trading 212 returned 403 Forbidden. Enable the matching API permission in Trading 212, check IP restrictions, and make sure the key belongs to the selected Demo/Live environment.`;
    }

    if (error.status === 401) {
      return `${area} sync failed: Trading 212 returned 401 Unauthorized. Check the API key ID and secret key.`;
    }

    return `${area} sync failed: Trading 212 API error ${error.status}${error.body ? `: ${error.body}` : ''}`;
  }

  return `${area} sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, api_key, api_secret, environment } = body as {
      account_id: string;
      api_key?: string;
      api_secret?: string;
      environment?: T212Environment;
    };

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

    let credentials: T212Credentials | null = null;

    if (api_key?.trim() && api_secret?.trim()) {
      credentials = {
        apiKey: api_key.trim(),
        apiSecret: api_secret.trim(),
        environment: environment === 'demo' ? 'demo' : 'live',
      };
    } else if (account.broker_api_key_encrypted) {
      try {
        credentials = parseStoredCredentials(decrypt(account.broker_api_key_encrypted));
      } catch {
        return NextResponse.json({ error: 'Failed to decrypt stored API key' }, { status: 500 });
      }
    }

    if (!credentials) {
      return NextResponse.json({ error: 'No complete Trading 212 API key pair provided or stored' }, { status: 400 });
    }

    let totalProcessed = 0;
    let totalImported = 0;
    let totalSkipped = 0;
    const errors: string[] = [];

    // Sync positions
    try {
      const positions = await fetchPositions(credentials);
      totalProcessed += positions.length;

      for (const pos of positions) {
        const { data: existing } = await supabase
          .from('investment_holdings')
          .select('id')
          .eq('account_id', account_id)
          .eq('ticker', pos.ticker)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from('investment_holdings')
            .update({
              shares: pos.shares,
              avg_cost_basis: pos.avg_price,
              current_price: pos.current_price,
              currency: pos.currency,
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            })
            .eq('id', existing.id);
          if (error) { errors.push(`Position ${pos.ticker}: ${error.message}`); totalSkipped++; }
          else { totalImported++; }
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
              currency: pos.currency,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });
          if (error) { errors.push(`Position ${pos.ticker}: ${error.message}`); totalSkipped++; }
          else { totalImported++; }
        }
      }
    } catch (e) {
      errors.push(formatTrading212Error('Positions', e));
    }

    // Sync transactions
    try {
      const transactions = await fetchTransactions(credentials);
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
            description: describeTrade(tx.action === 'Buy' ? 'buy' : 'sell', tx.shares, tx.ticker),
            date: tx.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: tx.id,
          });
        if (error) { errors.push(`TX ${tx.id}: ${error.message}`); totalSkipped++; }
        else { totalImported++; }
      }
    } catch (e) {
      errors.push(formatTrading212Error('Transactions', e));
    }

    // Sync dividends
    try {
      const dividends = await fetchDividends(credentials);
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
            amount: Math.abs(div.total),
            category: 'Dividend',
            description: `Dividend ${div.ticker}`,
            date: div.date.split('T')[0],
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: div.id,
          });
        if (error) { errors.push(`Div ${div.id}: ${error.message}`); totalSkipped++; }
        else {
          totalImported++;
          await removeEstimatedDividend(supabase, account_id, div.ticker, div.date.split('T')[0]);
        }
      }
    } catch (e) {
      errors.push(formatTrading212Error('Dividends', e));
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

    revalidatePath('/investments');
    revalidatePath('/dashboard');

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
