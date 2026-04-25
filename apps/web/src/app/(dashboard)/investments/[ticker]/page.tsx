import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getDividends, getEvents, getNews } from '@/lib/yahoo-finance';
import { StockPriceChart } from '@/components/investments/StockPriceChart';
import { CompanyOverview } from '@/components/investments/CompanyOverview';
import { KeyStatistics } from '@/components/investments/KeyStatistics';
import { DividendInfo } from '@/components/investments/DividendInfo';
import { UpcomingEvents } from '@/components/investments/UpcomingEvents';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { PortfolioNews } from '@/components/investments/PortfolioNews';

export const dynamic = 'force-dynamic';

export default async function StockDetailPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;

  if (!ticker) return notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return notFound();

  // Fetch all data in parallel
  const [quoteResult, profileResult, dividendsResult, eventsResult, newsResult, holdingResult] =
    await Promise.allSettled([
      getQuote(ticker),
      getProfile(ticker),
      getDividends(ticker),
      getEvents(ticker),
      getNews(ticker, 8),
      (async () => {
        // Get user's investment accounts
        const { data: invAccounts } = await supabase
          .from('accounts')
          .select('id')
          .eq('user_id', user.id)
          .eq('type', 'investment')
          .eq('is_active', true);
        const ids = (invAccounts ?? []).map((a) => a.id);
        if (ids.length === 0) return [];
        const { data } = await supabase
          .from('investment_holdings')
          .select('*')
          .in('account_id', ids)
          .ilike('ticker', ticker);
        return data ?? [];
      })(),
    ]);

  const quote = quoteResult.status === 'fulfilled' ? quoteResult.value : null;
  const profile = profileResult.status === 'fulfilled' ? profileResult.value : null;
  const dividends = dividendsResult.status === 'fulfilled' ? dividendsResult.value : { currentYield: null, annualPayout: null, payoutRatio: null, exDate: null, payDate: null, history: [] };
  const events = eventsResult.status === 'fulfilled' ? eventsResult.value : [];
  const newsArticles = newsResult.status === 'fulfilled' ? newsResult.value : [];
  const userHoldings = holdingResult.status === 'fulfilled' ? holdingResult.value : [];

  if (!quote && !profile) return notFound();

  const price = quote?.price ?? 0;
  const change = quote?.change ?? 0;
  const changePercent = quote?.changePercent ?? 0;

  // Compute user's position
  const totalShares = userHoldings.reduce((sum: number, h: any) => sum + Number(h.shares), 0);
  const avgCost = totalShares > 0
    ? userHoldings.reduce((sum: number, h: any) => sum + Number(h.shares) * (Number(h.avg_cost_basis) || 0), 0) / totalShares
    : 0;
  const positionValue = totalShares * price;
  const positionCost = totalShares * avgCost;
  const positionPL = avgCost > 0 ? positionValue - positionCost : null;

  return (
    <div className="space-y-6">
      {/* Back button + header */}
      <div>
        <a href="/investments" className="mb-2 inline-flex items-center gap-1 text-xs text-white/[0.4] hover:text-white/[0.7]">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          Back to Portfolio
        </a>
        <div className="flex items-center gap-4">
          <CompanyLogo src={profile?.logo} ticker={ticker} alt={profile?.name ?? ticker} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-white/[0.9]">
              {profile?.name ?? ticker}
              <span className="ml-2 text-sm font-normal text-white/[0.5]">{ticker}</span>
            </h1>
            {quote && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-white/[0.9]">${price.toFixed(2)}</span>
                <span className={`font-medium ${change >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                  {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%)
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User position */}
      {totalShares > 0 && (
        <div className="rounded-[20px] border border-[#DA5427]/20 bg-[#DA5427]/10 p-4 backdrop-blur-xl">
          <h3 className="mb-2 text-xs font-semibold text-[#DA5427]">Your Position</h3>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[#DA5427]/80">Shares</p>
              <p className="text-sm font-semibold text-white/[0.9]">{totalShares}</p>
            </div>
            <div>
              <p className="text-[#DA5427]/80">Avg Cost</p>
              <p className="text-sm font-semibold text-white/[0.9]">${avgCost.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-[#DA5427]/80">Value</p>
              <p className="text-sm font-semibold text-white/[0.9]">${positionValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
            {positionPL !== null && (
              <div>
                <p className="text-[#DA5427]/80">P/L</p>
                <p className={`text-sm font-semibold ${positionPL >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                  {positionPL >= 0 ? '+' : ''}${positionPL.toFixed(2)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Price chart (client component) */}
      <StockPriceChart ticker={ticker} />

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {profile && <CompanyOverview profile={profile} />}
        {quote && <KeyStatistics quote={quote} />}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DividendInfo data={dividends} />
        <UpcomingEvents events={events} />
      </div>

      <PortfolioNews articles={newsArticles} title={`${ticker} News`} showTicker={false} />
    </div>
  );
}
