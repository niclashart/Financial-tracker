import type { z } from 'zod';
import { describeTrade } from '@/lib/trades';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { removeEstimatedDividend } from '@/lib/dividend-sync';
import { BrokerImport, DividendRecord, OrderRecord, PositionRecord, parseBody } from '@/lib/validation';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: body, response } = await parseBody(request, BrokerImport);
  if (response) return response;
  const { account_id, rows, type, file_name } = body;

  try {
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

    const includedRows = [...rows.entries()].filter(([, r]) => r.included && r.status !== 'duplicate');
    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];
    const reject = (row: number, error: z.ZodError) => {
      const issue = error.issues[0];
      errors.push(`Row ${row + 1}: ${[issue.path.join('.'), issue.message].filter(Boolean).join(': ')}`);
      skipped++;
    };

    if (type === 'positions') {
      for (const [index, row] of includedRows) {
        const parsed = PositionRecord.safeParse(row.original);
        if (!parsed.success) { reject(index, parsed.error); continue; }
        const rec = parsed.data;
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
              currency: rec.currency,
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
              currency: rec.currency,
              asset_type: 'stock',
              broker: 'trading212',
              last_updated: new Date().toISOString(),
            });

          if (error) { errors.push(`${rec.ticker}: ${error.message}`); skipped++; }
          else { imported++; }
        }
      }
    } else {
      for (const [index, row] of includedRows) {
        let brokerTxId: string;
        let txAmount: number;
        let txDate: string;
        let txDescription: string;
        let txCategory: string;
        let dividendTicker: string | null = null;

        if (type === 'orders') {
          const parsed = OrderRecord.safeParse(row.original);
          if (!parsed.success) { reject(index, parsed.error); continue; }
          const rec = parsed.data;
          brokerTxId = rec.id;
          txAmount = rec.action === 'Buy' ? -(rec.total) : rec.total;
          txDate = rec.date;
          txDescription = describeTrade(rec.action === 'Buy' ? 'buy' : 'sell', rec.shares, rec.ticker);
          txCategory = rec.action === 'Buy' ? 'Investment Buy' : 'Investment Sell';
        } else {
          const parsed = DividendRecord.safeParse(row.original);
          if (!parsed.success) { reject(index, parsed.error); continue; }
          const rec = parsed.data;
          dividendTicker = rec.ticker;
          brokerTxId = rec.id;
          txAmount = rec.total;
          txDate = rec.date;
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
            source: 'csv_import',
            broker: 'trading212',
            broker_transaction_id: brokerTxId,
          });

        if (error) { errors.push(`${brokerTxId}: ${error.message}`); skipped++; }
        else {
          imported++;
          if (dividendTicker) await removeEstimatedDividend(supabase, account_id, dividendTicker, txDate);
        }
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
      file_name,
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
