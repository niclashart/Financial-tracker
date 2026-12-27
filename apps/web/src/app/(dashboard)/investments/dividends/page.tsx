import { createClient } from '@/lib/supabase/server';
import { getQuote, getProfile, getDividends, loadConverter } from '@/lib/yahoo-finance';
import { convertDividends, convertHoldings, convertQuote } from '@/lib/currency';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { DividendSyncButton } from '@/components/investments/DividendSyncButton';
import { InvestmentTabs } from '@/components/investments/InvestmentTabs';
import { DividendSummary } from '@/components/investments/DividendSummary';
import { DividendHoldingsTable } from '@/components/investments/DividendHoldingsTable';
import { MonthlyDividendChart } from '@/components/investments/MonthlyDividendChart';
import { DividendCalendar } from '@/components/investments/DividendCalendar';
import { TopDividendPayers } from '@/components/investments/TopDividendPayers';
import { DividendAristocrats } from '@/components/investments/DividendAristocrats';
import { DividendNews } from '@/components/investments/DividendNews';
import { MARKET_DIVIDEND_COMPANIES } from '@/lib/dividend-universe';
import { HOLDINGS_ACCOUNT_TYPES } from '@financeos/core';
import type { DividendData, InvestmentHolding, StockQuote } from '@financeos/core';

export const dynamic = 'force-dynamic';

interface DividendRow {
  holding: InvestmentHolding;
  dividend: DividendData;
  quote: StockQuote | null;
  logo: string | null;
}

type DividendTab = 'overview' | 'calendar' | 'top-payers' | 'aristocrats' | 'news';

const DIVIDEND_TABS: { key: DividendTab; labelEn: string; labelDe: string }[] = [
  { key: 'overview', labelEn: 'Overview', labelDe: 'Übersicht' },
  { key: 'calendar', labelEn: 'Calendar', labelDe: 'Kalender' },
  { key: 'top-payers', labelEn: 'Top Payers', labelDe: 'Top-Zahler' },
  { key: 'aristocrats', labelEn: 'Aristocrats & Kings', labelDe: 'Aristokraten & Könige' },
  { key: 'news', labelEn: 'News', labelDe: 'News' },
];

const EMPTY_DIVIDENDS: DividendData = {
  currentYield: null,
  annualPayout: null,
  payoutRatio: null,
  exDate: null,
  payDate: null,
  history: [],
};

interface DividendsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function DividendsPage({ searchParams }: DividendsPageProps) {
  try {
    const params = await searchParams;
    const activeTab: DividendTab = (params.tab as DividendTab) ?? 'overview';

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const [profileRes, accountsRes] = await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id).in('type', [...HOLDINGS_ACCOUNT_TYPES]).eq('is_active', true),
    ]);

    const currency = profileRes.data?.currency ?? DEFAULT_CURRENCY;
    const locale = profileRes.data?.locale ?? 'en';
    const accounts = accountsRes.data ?? [];
    const accountIds = accounts.map((a: any) => a.id);

    let holdings: any[] = [];
    if (accountIds.length > 0) {
      const { data } = await supabase
        .from('investment_holdings')
        .select('*')
        .in('account_id', accountIds);
      holdings = data ?? [];
    }

    const uniqueTickers = [...new Set(holdings.map((h: any) => String(h.ticker).toUpperCase()))];
    const tickerResults = await Promise.allSettled(
      uniqueTickers.map(async (ticker) => {
        const [quote, profile, dividends] = await Promise.allSettled([
          getQuote(ticker),
          getProfile(ticker),
          getDividends(ticker),
        ]);
        return {
          ticker,
          quote: quote.status === 'fulfilled' ? quote.value : null,
          logo: profile.status === 'fulfilled' ? profile.value.logo : null,
          dividends: dividends.status === 'fulfilled'
            ? dividends.value
            : EMPTY_DIVIDENDS,
        };
      }),
    );

    const marketTickerResults = activeTab === 'calendar'
      ? await Promise.allSettled(
        MARKET_DIVIDEND_COMPANIES.map(async (company) => {
          const [quote, dividends] = await Promise.allSettled([
            getQuote(company.ticker),
            getDividends(company.ticker),
          ]);
          return {
            ticker: company.ticker,
            name: company.name,
            quote: quote.status === 'fulfilled' ? quote.value : null,
            dividends: dividends.status === 'fulfilled' ? dividends.value : EMPTY_DIVIDENDS,
          };
        }),
      )
      : [];

    const loadedQuotes = [...tickerResults, ...marketTickerResults].flatMap((r) =>
      r.status === 'fulfilled' && r.value.quote ? [r.value.quote.currency] : [],
    );
    const { convert, missing } = await loadConverter(currency, [
      ...holdings.map((h: any) => h.currency),
      ...loadedQuotes,
    ]);
    // Without a quote the currency of the dividends is unknown.
    const toProfileCurrency = (dividends: DividendData, quote: StockQuote | null) =>
      (quote && convertDividends(dividends, quote.currency, convert)) ?? {
        ...dividends,
        annualPayout: null,
        history: [],
      };

    const quoteMap: Record<string, StockQuote> = {};
    const logoMap: Record<string, string | null> = {};
    const dividendMap: Record<string, DividendData> = {};

    for (const r of tickerResults) {
      if (r.status === 'fulfilled' && r.value) {
        const quote = r.value.quote && convertQuote(r.value.quote, currency, convert);
        if (quote) quoteMap[r.value.ticker] = quote;
        logoMap[r.value.ticker] = r.value.logo ?? null;
        dividendMap[r.value.ticker] = toProfileCurrency(r.value.dividends, r.value.quote);
      }
    }

    const rows: DividendRow[] = convertHoldings(holdings, convert).converted.map((h: any) => {
      const ticker = String(h.ticker).toUpperCase();
      return {
        holding: { ...h, ticker } as InvestmentHolding,
        dividend: dividendMap[ticker] ?? EMPTY_DIVIDENDS,
        quote: quoteMap[ticker] ?? null,
        logo: logoMap[ticker] ?? null,
      };
    });

    let totalAnnualIncome = 0;
    let weightedYield = 0;
    let totalValue = 0;
    let nextExDate: string | null = null;

    for (const r of rows) {
      const price = r.quote?.price ?? r.holding.current_price ?? r.holding.avg_cost_basis ?? 0;
      const val = r.holding.shares * price;
      totalValue += val;
      totalAnnualIncome += r.holding.shares * (r.dividend.annualPayout ?? 0);
      weightedYield += (r.dividend.currentYield ?? 0) * val;

      if (r.dividend.exDate) {
        if (!nextExDate || r.dividend.exDate < nextExDate) {
          const exDate = new Date(r.dividend.exDate);
          if (exDate >= new Date()) {
            nextExDate = r.dividend.exDate;
          }
        }
      }
    }

    const avgYield = totalValue > 0 ? weightedYield / totalValue : 0;

    const monthlyMap: Record<string, number> = {};
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap[key] = 0;
    }

    for (const r of rows) {
      for (const payment of r.dividend.history) {
        const month = payment.date.substring(0, 7);
        if (month in monthlyMap) {
          monthlyMap[month] += r.holding.shares * payment.amount;
        }
      }
    }

    const chartData = Object.entries(monthlyMap).map(([month, income]) => ({
      month: new Date(month + '-01').toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', { month: 'short', year: '2-digit' }),
      income,
    }));

    // Market-wide calendar events
    const calendarEvents = marketTickerResults.flatMap((r) => {
      if (r.status !== 'fulfilled') return [];
      const company = r.value;
      const dividend = toProfileCurrency(company.dividends, company.quote);
      const evts: { ticker: string; name: string; type: 'ex_date' | 'pay_date'; amount: number | null; rawDate: string }[] = [];
      if (dividend.exDate) {
        evts.push({ ticker: company.ticker, name: company.quote?.name ?? company.name, type: 'ex_date', amount: dividend.annualPayout ? dividend.annualPayout / 4 : null, rawDate: dividend.exDate });
      }
      if (dividend.payDate) {
        evts.push({ ticker: company.ticker, name: company.quote?.name ?? company.name, type: 'pay_date', amount: dividend.annualPayout ? dividend.annualPayout / 4 : null, rawDate: dividend.payDate });
      }
      return evts;
    });

    // Portfolio payers for TopDividendPayers
    const portfolioPayers = rows
      .filter((r) => r.dividend.annualPayout !== null && r.dividend.annualPayout > 0)
      .map((r) => ({
        ticker: r.holding.ticker,
        name: r.quote?.name ?? r.holding.name ?? r.holding.ticker,
        price: r.quote?.price ?? r.holding.current_price ?? 0,
        shares: r.holding.shares,
        dividendRate: r.dividend.annualPayout,
        dividendYield: r.dividend.currentYield,
        annualIncome: r.holding.shares * (r.dividend.annualPayout ?? 0),
      }));

    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Investments' : 'Investments'}</h1>
        <InvestmentTabs active="dividends" locale={locale} />
        <MissingRatesNotice currencies={missing} locale={locale} />

        <div className="flex gap-4 border-b border-white/[0.06]">
          {DIVIDEND_TABS.map((t) => (
            <a
              key={t.key}
              href={`/investments/dividends?tab=${t.key}`}
              className={
                activeTab === t.key
                  ? 'border-b-2 border-[#DA5427] px-1 pb-2 text-sm font-medium text-[#DA5427]'
                  : 'border-b-2 border-transparent px-1 pb-2 text-sm font-medium text-white/[0.35] hover:border-white/[0.14] hover:text-white/[0.9]'
              }
            >
              {locale === 'de' ? t.labelDe : t.labelEn}
            </a>
          ))}
        </div>

        {activeTab === 'overview' && (
          holdings.length === 0 ? (
            <p className="text-sm text-white/[0.6]">
              {locale === 'de' ? 'Noch keine Holdings vorhanden.' : 'No holdings yet.'}
            </p>
          ) : (
            <>
              <DividendSyncButton locale={locale} />
              <DividendSummary
                totalAnnualIncome={totalAnnualIncome}
                avgYield={avgYield}
                nextExDate={nextExDate}
                currency={currency}
                locale={locale}
              />

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <DividendHoldingsTable rows={rows} currency={currency} locale={locale} />
                </div>
                <div>
                  <MonthlyDividendChart data={chartData} currency={currency} locale={locale} />
                </div>
              </div>
            </>
          )
        )}

        {activeTab === 'calendar' && (
          <DividendCalendar events={calendarEvents} currency={currency} locale={locale} />
        )}

        {activeTab === 'top-payers' && (
          <TopDividendPayers portfolioPayers={portfolioPayers} locale={locale} currency={currency} />
        )}

        {activeTab === 'aristocrats' && (
          <DividendAristocrats heldTickers={uniqueTickers} locale={locale} />
        )}

        {activeTab === 'news' && (
          <DividendNews
            tickers={MARKET_DIVIDEND_COMPANIES.map((company) => company.ticker)}
            heldTickers={uniqueTickers}
            locale={locale}
          />
        )}
      </div>
    );
  } catch (e) {
    console.error('Dividends page error:', e);
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">Investments</h1>
        <p className="text-sm text-[#ef4444]">Failed to load dividend data.</p>
      </div>
    );
  }
}
