import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type {
  T212PositionRecord,
  T212OrderRecord,
  T212DividendRecord,
  ImportRow,
} from '@/lib/trading212/types';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { account_id, rows, type, file_name } = body as {
      account_id: string;
      rows: ImportRow[];
      type: string;
      file_name?: string;
    };

    if (!account_id || !rows || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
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

    const includedRows = rows.filter((r: ImportRow) => r.included && r.status !== 'duplicate');
    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    if (type === 'positions') {
      for (const row of includedRows) {
        const rec = row.original as T212PositionRecord;
        // Check for existing holding with same ticker in this account
        const { data: existing } = await supabase
          .from('investment_holdings')
          .select('id')
          .eq('account_id', account_id)
          .eq('ticker', rec.ticker)
          .maybeSingle();

        if (existing) {
          // Update existing holding
          const { error } = await supabase
            .from('investment_holdings')
            .update({
              shares: rec.shares,
              avg_cost_basis: rec.avg_price,
              current_price: rec.current_price,
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            })
            .eq('id', existing.id);

          if (error) { errors.push(`${rec.ticker}: ${error.message}`); skipped++; }
          else { imported++; }
        } else {
          // Insert new holding
          const { error } = await supabase
            .from('investment_holdings')
            .insert({
              account_id,
              ticker: rec.ticker,
              name: rec.name,
              shares: rec.shares,
              avg_cost_basis: rec.avg_price,
              current_price: rec.current_price,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });

          if (error) { errors.push(`${rec.ticker}: ${error.message}`); skipped++; }
          else { imported++; }
        }
      }
    } else if (type === 'orders' || type === 'dividends') {
      for (const row of includedRows) {
        let brokerTxId: string;
        let txAmount: number;
        let txDate: string;
        let txDescription: string;
        let txCategory: string;

        if (type === 'orders') {
          const rec = row.original as T212OrderRecord;
          brokerTxId = rec.id;
          txAmount = rec.action === 'Buy' ? -(rec.total) : rec.total;
          txDate = rec.date.split(' ')[0];
          txDescription = `${rec.action} ${rec.shares}x ${rec.ticker}`;
          txCategory = rec.action === 'Buy' ? 'Investment Buy' : 'Investment Sell';
        } else {
          const rec = row.original as T212DividendRecord;
          brokerTxId = rec.id;
          txAmount = Math.abs(rec.total);
          txDate = rec.date.split(' ')[0];
          txDescription = `Dividend ${rec.ticker}`;
          txCategory = 'Dividend';
        }

        // Dedup check
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('account_id', account_id)
          .eq('broker_transaction_id', brokerTxId)
          .maybeSingle();

        if (existing) {
          skipped++;
          continue;
        }

        const { error } = await supabase
          .from('transactions')
          .insert({
            account_id,
            amount: txAmount,
            category: txCategory,
            description: txDescription,
            date: txDate,
            source: 'csv_upload',
            broker: 'trading212',
            broker_transaction_id: brokerTxId,
          });

        if (error) { errors.push(`${brokerTxId}: ${error.message}`); skipped++; }
        else { imported++; }
      }
    }

    // Log sync
    await supabase.from('broker_sync_log').insert({
      user_id: user.id,
      account_id,
      broker: 'trading212',
      sync_type: 'csv_upload',
      status: errors.length > 0 ? (imported > 0 ? 'partial' : 'failed') : 'completed',
      records_processed: includedRows.length,
      records_imported: imported,
      records_skipped: skipped,
      file_name: file_name ?? null,
      error_details: errors.length > 0 ? { errors } : null,
    });

    return NextResponse.json({
      imported,
      skipped,
      errors,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to confirm import' }, { status: 500 });
  }
}
