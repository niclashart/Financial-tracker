import { createClient } from '@/lib/supabase/server';
import { getDividends } from '@/lib/yahoo-finance';

export async function syncDividendTransactions(userId: string): Promise<number> {
  const supabase = await createClient();

  const { data: accounts } = await supabase
    .from('accounts')
    .select('id')
    .eq('user_id', userId);

  if (!accounts || accounts.length === 0) return 0;

  const accountIds = accounts.map((a) => a.id);

  const { data: holdings } = await supabase
    .from('investment_holdings')
    .select('id, account_id, ticker, shares')
    .in('account_id', accountIds);

  if (!holdings || holdings.length === 0) return 0;

  let created = 0;
  const today = new Date().toISOString().split('T')[0];

  for (const holding of holdings) {
    try {
      const dividendData = await getDividends(holding.ticker);

      if (!dividendData.history || dividendData.history.length === 0) continue;

      const pastDividends = dividendData.history.filter((d) => d.date <= today);

      for (const div of pastDividends) {
        const amount = Number(holding.shares) * div.amount;

        const { error } = await supabase.from('transactions').upsert(
          {
            account_id: holding.account_id,
            amount,
            category: 'Dividend',
            vendor: holding.ticker,
            description: `Dividend: ${holding.ticker} (${holding.shares} shares × $${div.amount.toFixed(4)}/share)`,
            date: div.date,
            source: 'dividend_sync',
            holding_id: holding.id,
            dividend_pay_date: div.date,
          },
          {
            onConflict: 'holding_id,dividend_pay_date',
            ignoreDuplicates: true,
          },
        );

        if (!error) created++;
      }
    } catch {
      // Skip holdings with failed Yahoo Finance calls
    }
  }

  return created;
}
