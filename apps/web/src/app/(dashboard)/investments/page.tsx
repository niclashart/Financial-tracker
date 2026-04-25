import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile } from '@/lib/yahoo-finance';
import { HoldingsTable } from '@/components/investments/HoldingsTable';
import { SentimentCard } from '@/components/investments/SentimentCard';
import { AddHoldingForm } from '@/components/investments/AddHoldingForm';
import { PortfolioSummary } from '@/components/investments/PortfolioSummary';
import { AllocationChart } from '@/components/investments/AllocationChart';
import type { StockQuote } from '@financeos/core';

export const dynamic = 'force-dynamic';

export default async function InvestmentsPage() {
  let holdings: any[] = [];
  let accounts: any[] = [];
  let currency = 'USD';
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const [profileRes, accountsRes] = await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id).eq('type', 'investment').eq('is_active', true),
    ]);

    currency = profileRes.data?.currency ?? 'USD';
    locale = profileRes.data?.locale ?? 'en';
    accounts = accountsRes.data ?? [];

    const accountIds = accounts.map((a: any) => a.id);

    if (accountIds.length > 0) {
      const { data: holdingsData } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', accountIds);
      holdings = holdingsData ?? [];
    }

    // Background: refresh prices and fetch quotes/logos for all tickers
    const uniqueTickers = [...new Set(holdings.map((h: any) => h.ticker))];
    const quoteResults = await Promise.allSettled(
      uniqueTickers.map(async (ticker) => {
        const [quote, profile] = await Promise.allSettled([
          getQuote(ticker),
          getProfile(ticker),
        ]);
        return {
          ticker,
          quote: quote.status === 'fulfilled' ? quote.value : null,
          logo: profile.status === 'fulfilled' ? profile.value.logo : null,
        };
      }),
    );

    const quotes: Record<string, StockQuote> = {};
    const logos: Record<string, string | null> = {};

    for (const r of quoteResults) {
      if (r.status === 'fulfilled' && r.value) {
        if (r.value.quote) quotes[r.value.ticker] = r.value.quote;
        logos[r.value.ticker] = r.value.logo ?? null;
      }
    }

    // Compute portfolio metrics
    let totalValue = 0;
    let totalCost = 0;
    let dailyChange = 0;
    let previousValue = 0;

    for (const h of holdings) {
      const q = quotes[h.ticker];
      const price = q?.price ?? Number(h.current_price) ?? Number(h.avg_cost_basis) ?? 0;
      const prevClose = q?.previousClose ?? price;
      const val = Number(h.shares) * price;
      totalValue += val;
      totalCost += Number(h.shares) * (Number(h.avg_cost_basis) || 0);
      dailyChange += Number(h.shares) * (price - prevClose);
      previousValue += Number(h.shares) * prevClose;
    }

    const dailyChangePercent = previousValue > 0 ? (dailyChange / previousValue) * 100 : 0;

    const holdingsForSentiment = holdings.map((h: any) => ({
      ticker: h.ticker,
      name: h.name ?? undefined,
      shares: Number(h.shares),
      asset_type: h.asset_type,
    }));

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
          <AddHoldingForm accounts={accounts} locale={locale} />
        </div>

        <div className="flex gap-4 border-b border-white/[0.06]">
          <a
            href="/investments"
            className="border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]"
          >
            {locale === 'de' ? 'Portfolio' : 'Portfolio'}
          </a>
          <a
            href="/investments/import"
            className="border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]"
          >
            {locale === 'de' ? 'Import' : 'Import'}
          </a>
        </div>

        <PortfolioSummary
          totalValue={totalValue}
          totalCost={totalCost}
          dailyChange={dailyChange}
          dailyChangePercent={dailyChangePercent}
          currency={currency}
          locale={locale}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <HoldingsTable holdings={holdings} quotes={quotes} logos={logos} currency={currency} locale={locale} />
          </div>
          <div>
            <AllocationChart holdings={holdings} currency={currency} locale={locale} />
          </div>
        </div>

        <SentimentCard holdings={holdingsForSentiment} locale={locale} />
      </div>
    );
  } catch (e) {
    console.error('Investments page error:', e);
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">Investments</h1>
        <p className="text-sm text-[#ef4444]">Failed to load investments data.</p>
      </div>
    );
  }
}
