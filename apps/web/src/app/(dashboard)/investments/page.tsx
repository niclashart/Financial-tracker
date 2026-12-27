import { parseTrade } from '@/lib/trades';
import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getNews, loadConverter } from '@/lib/yahoo-finance';
import { convertHoldings, convertQuote } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { HoldingsTable } from '@/components/investments/HoldingsTable';
import { SentimentCard } from '@/components/investments/SentimentCard';
import { FearGreedCard } from '@/components/investments/FearGreedCard';
import { AddHoldingForm } from '@/components/investments/AddHoldingForm';
import { PortfolioSummary } from '@/components/investments/PortfolioSummary';
import { PortfolioInsights } from '@/components/investments/PortfolioInsights';
import { AllocationChart } from '@/components/investments/AllocationChart';
import { InvestmentTabs } from '@/components/investments/InvestmentTabs';
import { PortfolioValueChart } from '@/components/investments/PortfolioValueChart';
import { PortfolioXRay } from '@/components/investments/PortfolioXRay';
import { PortfolioNews } from '@/components/investments/PortfolioNews';
import { BrokerSyncButton } from '@/components/dashboard/BrokerSyncButton';
import { HOLDINGS_ACCOUNT_TYPES, normalizeQuoteCurrency } from '@financeos/core';
import type { CompanyProfile, NewsArticle, StockQuote } from '@financeos/core';

export const dynamic = 'force-dynamic';

const MARKET_ASSET_TYPES = ['stock', 'etf', 'bond', 'crypto', 'mutual_fund'];

function aggregateHoldingsByTicker(holdings: any[]) {
  const byTicker = new Map<string, any>();

  for (const holding of holdings) {
    const ticker = String(holding.ticker ?? '').toUpperCase();
    const key = `${ticker}:${holding.asset_type ?? ''}`;
    const shares = Number(holding.shares) || 0;
    const avgCost = Number(holding.avg_cost_basis);
    const current = byTicker.get(key);

    if (!current) {
      byTicker.set(key, {
        ...holding,
        ticker,
        shares,
        avg_cost_basis: Number.isFinite(avgCost) ? avgCost : null,
        current_price: holding.current_price != null ? Number(holding.current_price) : null,
        holdingIds: [holding.id],
      });
      continue;
    }

    const currentShares = Number(current.shares) || 0;
    const totalShares = currentShares + shares;
    const currentAvgCost = Number(current.avg_cost_basis);
    const hasCurrentCost = Number.isFinite(currentAvgCost) && currentAvgCost > 0;
    const hasNextCost = Number.isFinite(avgCost) && avgCost > 0;

    current.shares = totalShares;
    current.avg_cost_basis = hasCurrentCost && hasNextCost
      ? ((currentShares * currentAvgCost) + (shares * avgCost)) / totalShares
      : hasNextCost
        ? avgCost
        : hasCurrentCost
          ? currentAvgCost
          : null;
    current.current_price = holding.current_price != null ? Number(holding.current_price) : current.current_price;
    current.name = current.name ?? holding.name;
    current.purchase_date = earliestDate(current.purchase_date, holding.purchase_date);
    current.notes = current.notes ?? holding.notes;
    current.holdingIds.push(holding.id);
  }

  return [...byTicker.values()];
}

function earliestDate(current: string | null | undefined, next: string | null | undefined) {
  if (!current) return next ?? null;
  if (!next) return current;

  return new Date(next).getTime() < new Date(current).getTime() ? next : current;
}

export default async function InvestmentsPage() {
  let rawHoldings: any[] = [];
  let holdings: any[] = [];
  let investmentTransactions: any[] = [];
  let accounts: any[] = [];
  let currency = DEFAULT_CURRENCY;
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const [profileRes, accountsRes] = await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id).in('type', [...HOLDINGS_ACCOUNT_TYPES]).eq('is_active', true),
    ]);

    currency = profileRes.data?.currency ?? DEFAULT_CURRENCY;
    locale = profileRes.data?.locale ?? 'en';
    accounts = accountsRes.data ?? [];

    const accountIds = accounts.map((a: any) => a.id);

    if (accountIds.length > 0) {
      const [holdingsRes, tradeRows] = await Promise.all([
        supabase
          .from('investment_holdings')
          .select('*')
          .in('account_id', accountIds),
        fetchAll((from, to) =>
          supabase
            .from('transactions')
            .select('description, date')
            .in('account_id', accountIds)
            .in('category', ['Investment Buy', 'Investment Sell'])
            .order('date', { ascending: true })
            .order('id')
            .range(from, to),
        ),
      ]);

      if (holdingsRes.error) throw new Error(holdingsRes.error.message);
      rawHoldings = holdingsRes.data ?? [];
      investmentTransactions = tradeRows
        .flatMap((tx: any) => {
          const trade = parseTrade(tx.description);
          return trade ? [{ ...trade, date: tx.date }] : [];
        });
    }

    // Background: refresh prices and fetch quotes/logos for all tickers
    const marketHoldings = rawHoldings.filter((h: any) => MARKET_ASSET_TYPES.includes(h.asset_type));
    const uniqueTickers = [...new Set(marketHoldings.map((h: any) => String(h.ticker ?? '').toUpperCase()))];
    const [quoteResults, newsResults] = await Promise.all([
      Promise.allSettled(
        uniqueTickers.map(async (ticker) => {
          const [quote, profile] = await Promise.allSettled([
            getQuote(ticker),
            getProfile(ticker),
          ]);
          return {
            ticker,
            quote: quote.status === 'fulfilled' ? quote.value : null,
            profile: profile.status === 'fulfilled' ? profile.value : null,
          };
        }),
      ),
      Promise.allSettled(
        uniqueTickers.map(async (ticker) => ({
          ticker,
          news: await getNews(ticker, 4),
        })),
      ),
    ]);

    const nativeQuotes: Record<string, StockQuote> = {};
    const logos: Record<string, string | null> = {};
    const profiles: Record<string, CompanyProfile> = {};

    for (const r of quoteResults) {
      if (r.status === 'fulfilled' && r.value) {
        if (r.value.quote) nativeQuotes[r.value.ticker] = r.value.quote;
        if (r.value.profile) profiles[r.value.ticker] = r.value.profile;
        logos[r.value.ticker] = r.value.profile?.logo ?? null;
      }
    }

    const { convert, missing } = await loadConverter(currency, [
      ...rawHoldings.map((h: any) => h.currency),
      ...Object.values(nativeQuotes).map((quote) => quote.currency),
    ]);
    holdings = aggregateHoldingsByTicker(convertHoldings(rawHoldings, convert).converted);

    const quotes: Record<string, StockQuote> = {};
    const nativeCurrencies: Record<string, string> = {};
    for (const [ticker, quote] of Object.entries(nativeQuotes)) {
      nativeCurrencies[ticker] = normalizeQuoteCurrency(quote.currency).currency;
      const converted = convertQuote(quote, currency, convert);
      if (converted) quotes[ticker] = converted;
    }

    const articleMap = new Map<string, NewsArticle>();
    for (const r of newsResults) {
      if (r.status === 'fulfilled') {
        for (const article of r.value.news) {
          articleMap.set(article.id || article.url, article);
        }
      }
    }
    const newsArticles = [...articleMap.values()]
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, 10);

    // Compute portfolio metrics
    let totalValue = 0;
    let totalCost = 0;
    let dailyChange = 0;
    let previousValue = 0;

    for (const h of holdings) {
      const q = quotes[h.ticker];
      const price = q?.price ?? h.current_price ?? h.avg_cost_basis ?? 0;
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

    const chartHoldings = holdings.map((h: any) => ({
      ticker: String(h.ticker ?? '').toUpperCase(),
      shares: Number(h.shares),
      purchaseDate: h.purchase_date ?? h.last_updated?.split('T')[0] ?? null,
      currentPrice: quotes[String(h.ticker ?? '').toUpperCase()]?.price
        ?? (h.current_price != null ? Number(h.current_price) : null),
      fxRate: nativeQuotes[h.ticker] ? convert(1, nativeQuotes[h.ticker].currency) : null,
    }));

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
          <div className="flex items-center gap-3">
            <BrokerSyncButton locale={locale} />
            <AddHoldingForm accounts={accounts.filter((a: any) => a.type === 'investment')} locale={locale} currency={currency} />
          </div>
        </div>

        <InvestmentTabs active="portfolio" locale={locale} />
        <MissingRatesNotice currencies={missing} locale={locale} />

        <PortfolioSummary
          totalValue={totalValue}
          totalCost={totalCost}
          dailyChange={dailyChange}
          dailyChangePercent={dailyChangePercent}
          currency={currency}
          locale={locale}
        />

        <PortfolioInsights holdings={holdings} quotes={quotes} currency={currency} locale={locale} />

        <PortfolioValueChart
          holdings={chartHoldings}
          transactions={investmentTransactions}
          currency={currency}
          locale={locale}
        />

        <PortfolioXRay holdings={holdings} quotes={quotes} nativeCurrencies={nativeCurrencies} profiles={profiles} currency={currency} locale={locale} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <HoldingsTable holdings={holdings} quotes={quotes} logos={logos} currency={currency} locale={locale} />
          </div>
          <div className="min-w-0">
            <AllocationChart holdings={holdings} currency={currency} locale={locale} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SentimentCard holdings={holdingsForSentiment} locale={locale} />
          <FearGreedCard locale={locale} />
        </div>

        <PortfolioNews articles={newsArticles} locale={locale} />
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
