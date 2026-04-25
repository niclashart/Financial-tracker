import { createClient } from '@/lib/supabase/server';
import { HoldingsTable } from '@/components/investments/HoldingsTable';
import { SentimentCard } from '@/components/investments/SentimentCard';
import { formatCurrency } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function InvestmentsPage() {
  let holdings: any[] = [];
  let currency = 'USD';
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const profileRes = await supabase.from('profiles').select('currency, locale').eq('id', user.id).single();
    currency = profileRes.data?.currency ?? 'USD';
    locale = profileRes.data?.locale ?? 'en';

    // Get investment account IDs
    const { data: invAccounts } = await supabase
      .from('accounts')
      .select('id')
      .eq('user_id', user.id)
      .eq('type', 'investment')
      .eq('is_active', true);

    const invAccountIds = (invAccounts ?? []).map((a: any) => a.id);

    if (invAccountIds.length > 0) {
      const { data: holdingsData } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', invAccountIds);
      holdings = holdingsData ?? [];
    }
  } catch (e) {
    console.error('Investments page error:', e);
  }

  const totalValue = holdings.reduce((sum: number, h: any) => {
    return sum + Number(h.shares) * (Number(h.current_price) || Number(h.avg_cost_basis) || 0);
  }, 0);

  const holdingsForSentiment = holdings.map((h: any) => ({
    ticker: h.ticker,
    name: h.name ?? undefined,
    shares: Number(h.shares),
    asset_type: h.asset_type,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">
          {locale === 'de' ? 'Investments' : 'Investments'}
        </h1>
        <div className="text-sm text-slate-500">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}:{' '}
          <span className="font-semibold text-slate-900">{formatCurrency(totalValue, currency, locale)}</span>
        </div>
      </div>

      <HoldingsTable holdings={holdings} currency={currency} locale={locale} />

      <SentimentCard holdings={holdingsForSentiment} locale={locale} />
    </div>
  );
}
