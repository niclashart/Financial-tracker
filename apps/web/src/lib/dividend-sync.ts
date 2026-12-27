import { createClient } from '@/lib/supabase/server';
import { getDividends, getQuote, loadConverter } from '@/lib/yahoo-finance';
import { estimateToReplace, isReportedByBroker, planDividends } from '@/lib/dividend-plan';
import { fetchAll } from '@/lib/fetch-all';

/** Books dividends of manually entered holdings and returns how many were new. */
export async function syncDividendTransactions(userId: string): Promise<number> {
  const supabase = await createClient();

  const { data: accounts, error: accountsError } = await supabase
    .from('accounts')
    .select('id, currency')
    .eq('user_id', userId);
  if (accountsError) throw new Error(accountsError.message);
  if (accounts.length === 0) return 0;

  const accountIds = accounts.map((a) => a.id);
  const [holdingsRes, trades, brokerDividends] = await Promise.all([
    supabase
      .from('investment_holdings')
      .select('id, account_id, ticker, shares, purchase_date, broker')
      .in('account_id', accountIds),
    fetchAll((from, to) =>
      supabase
        .from('transactions')
        .select('account_id, date, description')
        .in('account_id', accountIds)
        .in('category', ['Investment Buy', 'Investment Sell'])
        .order('id')
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from('transactions')
        .select('account_id, broker, description')
        .in('account_id', accountIds)
        .eq('category', 'Dividend')
        .not('broker', 'is', null)
        .order('id')
        .range(from, to),
    ),
  ]);
  if (holdingsRes.error) throw new Error(holdingsRes.error.message);

  const accountCurrency = new Map(accounts.map((a) => [a.id, a.currency as string]));
  const today = new Date().toISOString().split('T')[0];
  let created = 0;

  for (const holding of holdingsRes.data) {
    if (holding.broker || !holding.purchase_date) continue;
    const inAccount = (row: { account_id: string }) => row.account_id === holding.account_id;
    if (isReportedByBroker(holding.ticker, brokerDividends.filter(inAccount))) continue;
    try {
      const { history } = await getDividends(holding.ticker);
      const dividends = planDividends(holding, history, trades.filter(inAccount), today);
      if (dividends.length === 0) continue;

      const { currency } = await getQuote(holding.ticker);
      const { convert } = await loadConverter(accountCurrency.get(holding.account_id) ?? currency, [currency]);

      const rows = dividends.flatMap(({ date, perShare, shares }) => {
        const amount = convert(shares * perShare, currency);
        if (amount === null) return [];
        return [
          {
            account_id: holding.account_id,
            amount,
            category: 'Dividend',
            vendor: holding.ticker,
            description: `Dividend: ${holding.ticker} (${shares} shares × ${perShare.toFixed(4)} ${currency})`,
            date,
            source: 'dividend_sync',
            holding_id: holding.id,
            dividend_pay_date: date,
          },
        ];
      });

      // With ignoreDuplicates only newly inserted rows come back.
      const { data, error } = await supabase
        .from('transactions')
        .upsert(rows, { onConflict: 'holding_id,dividend_pay_date', ignoreDuplicates: true })
        .select('id');
      if (error) throw new Error(error.message);
      created += data.length;
    } catch (error) {
      console.error(`Dividend sync for ${holding.ticker} failed:`, error);
    }
  }

  return created;
}

/** The broker's figure is the real one, so it takes the place of our estimate for the same payout. */
export async function removeEstimatedDividend(
  supabase: Awaited<ReturnType<typeof createClient>>,
  accountId: string,
  ticker: string,
  payDate: string,
): Promise<void> {
  const { data, error } = await supabase
    .from('transactions')
    .select('id, vendor, date')
    .eq('account_id', accountId)
    .eq('source', 'dividend_sync')
    .lte('date', payDate)
    .order('date', { ascending: false })
    .limit(1000);
  if (error) throw new Error(error.message);
  const estimate = estimateToReplace(ticker, payDate, data);
  if (!estimate) return;
  const { error: deleteError } = await supabase.from('transactions').delete().eq('id', estimate.id);
  if (deleteError) throw new Error(deleteError.message);
}
