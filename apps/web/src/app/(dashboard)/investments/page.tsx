import { createClient } from '@/lib/supabase/server';
import { HoldingsTable } from '@/components/investments/HoldingsTable';
import { SentimentCard } from '@/components/investments/SentimentCard';

export default async function InvestmentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const [accountsRes, holdingsRes] = await Promise.all([
    supabase.from('accounts').select('id').eq('user_id', user.id).eq('type', 'investment').eq('is_active', true),
    supabase.from('investment_holdings').select('*, accounts!inner(user_id)').eq('accounts.user_id', user.id),
  ]);

  const investmentAccounts = accountsRes.data ?? [];
  const holdings = holdingsRes.data ?? [];

  const totalValue = holdings.reduce((sum, h) => {
    return sum + h.shares * (h.current_price ?? h.avg_cost_basis ?? 0);
  }, 0);

  const holdingsForSentiment = holdings.map((h) => ({
    ticker: h.ticker,
    name: h.name ?? undefined,
    shares: Number(h.shares),
    asset_type: h.asset_type,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Investments</h1>
        <div className="text-sm text-slate-500">
          Portfolio Value: <span className="font-semibold text-slate-900">${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>
      </div>

      <HoldingsTable holdings={holdings} />

      <SentimentCard holdings={holdingsForSentiment} />
    </div>
  );
}
