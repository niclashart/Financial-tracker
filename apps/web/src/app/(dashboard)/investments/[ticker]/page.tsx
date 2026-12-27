import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getDividends, getEvents, getNews, loadConverter } from '@/lib/yahoo-finance';
import { StockPriceChart } from '@/components/investments/StockPriceChart';
import { CompanyOverview } from '@/components/investments/CompanyOverview';
import { KeyStatistics } from '@/components/investments/KeyStatistics';
import { DividendInfo } from '@/components/investments/DividendInfo';
import { UpcomingEvents } from '@/components/investments/UpcomingEvents';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { PortfolioNews } from '@/components/investments/PortfolioNews';

import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { HOLDINGS_ACCOUNT_TYPES, normalizeQuoteCurrency } from '@financeos/core';
import { convertDividends, convertHoldings, convertQuote } from '@/lib/currency';
import { DEFAULT_CURRENCY, formatCurrency } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function StockDetailPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;

  if (!ticker) return notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return notFound();

  // Fetch all data in parallel
  const [quoteResult, profileResult, dividendsResult, eventsResult, newsResult, holdingResult, userProfileResult] =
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
          .in('type', [...HOLDINGS_ACCOUNT_TYPES])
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
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
    ]);

  const rawQuote = quoteResult.status === 'fulfilled' ? quoteResult.value : null;
  const profile = profileResult.status === 'fulfilled' ? profileResult.value : null;
  const rawDividends = dividendsResult.status === 'fulfilled' ? dividendsResult.value : { currentYield: null, annualPayout: null, payoutRatio: null, exDate: null, payDate: null, history: [] };
  const events = eventsResult.status === 'fulfilled' ? eventsResult.value : [];
  const newsArticles = newsResult.status === 'fulfilled' ? newsResult.value : [];
  const rawHoldings = holdingResult.status === 'fulfilled' ? holdingResult.value : [];

  if (!rawQuote && !profile) return notFound();

  const profileCurrency: string =
    (userProfileResult.status === 'fulfilled' ? userProfileResult.value.data?.currency : null) ?? DEFAULT_CURRENCY;
  const locale: string =
    (userProfileResult.status === 'fulfilled' ? userProfileResult.value.data?.locale : null) ?? 'en';
  // Everything on this page is shown in the currency the stock trades in (pounds, not pence).
  const quoteCurrency = rawQuote?.currency ?? profile?.currency ?? DEFAULT_CURRENCY;
  const { currency, factor } = normalizeQuoteCurrency(quoteCurrency);
  const holdingsWithCurrency = rawHoldings.map((h: any) => ({ ...h, currency: h.currency ?? profileCurrency }));
  const { convert, missing } = await loadConverter(currency, holdingsWithCurrency.map((h: any) => h.currency));
  const quote = rawQuote && convertQuote(rawQuote, currency, convert);
  const dividends = convertDividends(rawDividends, quoteCurrency, convert) ?? rawDividends;
  const userHoldings = convertHoldings(holdingsWithCurrency, convert).converted;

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
        <Link href="/investments" className="mb-2 inline-flex items-center gap-1 text-xs text-white/[0.4] hover:text-white/[0.7]">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          {locale === 'de' ? 'Zurück zum Portfolio' : 'Back to Portfolio'}
        </Link>
        <div className="flex items-center gap-4">
          <CompanyLogo src={profile?.logo} ticker={ticker} alt={profile?.name ?? ticker} size="lg" />
          <div>
            <h1 className="text-xl font-bold text-white/[0.9]">
              {profile?.name ?? ticker}
              <span className="ml-2 text-sm font-normal text-white/[0.5]">{ticker}</span>
            </h1>
            {quote && (
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-white/[0.9]">{formatCurrency(price, currency, locale)}</span>
                <span className={`font-medium ${change >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                  {change >= 0 ? '+' : ''}{change.toFixed(2)} ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%)
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <MissingRatesNotice currencies={missing} locale={locale} />

      {/* User position */}
      {totalShares > 0 && (
        <div className="rounded-[20px] border border-[#DA5427]/20 bg-[#DA5427]/10 p-4 backdrop-blur-xl">
          <h3 className="mb-2 text-xs font-semibold text-[#DA5427]">{locale === 'de' ? 'Deine Position' : 'Your Position'}</h3>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-[#DA5427]/80">{locale === 'de' ? 'Anteile' : 'Shares'}</p>
              <p className="text-sm font-semibold text-white/[0.9]">{totalShares}</p>
            </div>
            <div>
              <p className="text-[#DA5427]/80">{locale === 'de' ? 'Ø Kosten' : 'Avg Cost'}</p>
              <p className="text-sm font-semibold text-white/[0.9]">{avgCost > 0 ? formatCurrency(avgCost, currency, locale) : '-'}</p>
            </div>
            <div>
              <p className="text-[#DA5427]/80">{locale === 'de' ? 'Wert' : 'Value'}</p>
              <p className="text-sm font-semibold text-white/[0.9]">{formatCurrency(positionValue, currency, locale)}</p>
            </div>
            {positionPL !== null && (
              <div>
                <p className="text-[#DA5427]/80">{locale === 'de' ? 'G/V' : 'P/L'}</p>
                <p className={`text-sm font-semibold ${positionPL >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                  {positionPL >= 0 ? '+' : ''}{formatCurrency(positionPL, currency, locale)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Price chart (client component) */}
      <StockPriceChart ticker={ticker} currency={currency} priceFactor={factor} locale={locale} />

      {/* Two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {profile && <CompanyOverview profile={profile} locale={locale} />}
        {quote && <KeyStatistics quote={quote} locale={locale} />}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DividendInfo data={dividends} currency={currency} locale={locale} />
        <UpcomingEvents events={events} locale={locale} />
      </div>

      <PortfolioNews articles={newsArticles} title={`${ticker} News`} showTicker={false} locale={locale} />
    </div>
  );
}
