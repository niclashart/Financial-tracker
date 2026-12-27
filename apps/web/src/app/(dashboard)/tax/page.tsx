import { createClient } from '@/lib/supabase/server';
import { TaxYearSelector } from '@/components/tax/TaxYearSelector';
import { IncomeSummary } from '@/components/tax/IncomeSummary';
import { CapitalGainsTable } from '@/components/tax/CapitalGainsTable';
import { DividendIncomeSummary } from '@/components/tax/DividendIncomeSummary';
import { UnrealizedGainsCard } from '@/components/tax/UnrealizedGainsCard';
import { TaxExportButton } from '@/components/tax/TaxExportButton';
import { MissingRatesNotice } from '@/components/shared/MissingRatesNotice';
import { summarizeCashFlow } from '@financeos/core';
import { convertCapitalGains, convertHoldings, convertTransactions } from '@/lib/currency';
import { fetchAll } from '@/lib/fetch-all';
import { DEFAULT_CURRENCY } from '@/lib/format';
import { loadConverter } from '@/lib/yahoo-finance';

export const dynamic = 'force-dynamic';

interface CapitalGainsEvent {
  ticker: string;
  shares_sold: number;
  sale_price: number;
  cost_basis: number;
  realized_gain: number;
  sale_date: string;
  holding_id?: string | null;
}

interface HoldingWithPurchase {
  id: string;
  ticker: string;
  shares: number;
  avg_cost_basis: number;
  current_price: number;
  purchase_date: string | null;
}

export default async function TaxPage({
  searchParams,
}: {
  searchParams?: Promise<{ year?: string }>;
}) {
  const params = await searchParams;
  const yearParam = params?.year;
  const currentYear = new Date().getFullYear();
  const year = yearParam ? parseInt(yearParam, 10) : currentYear;

  // Set as soon as the profile is read, so the error screen speaks the same language.
  let locale = 'en';

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return null;

    const [profileRes, accountsRes] = await Promise.all([
      supabase.from('profiles').select('currency, locale').eq('id', user.id).single(),
      supabase.from('accounts').select('*').eq('user_id', user.id),
    ]);

    const currency = profileRes.data?.currency ?? DEFAULT_CURRENCY;
    locale = profileRes.data?.locale ?? 'en';

    if (!Number.isFinite(year)) {
      return (
        <div className="space-y-6">
          <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Steuer-Center' : 'Tax Center'}</h1>
          <p className="text-sm text-[#ef4444]">{locale === 'de' ? 'Ungültiges Jahr.' : 'Invalid year parameter.'}</p>
        </div>
      );
    }
    const accounts = accountsRes.data ?? [];
    const accountIds = accounts.map((a: { id: string }) => a.id);

    if (accountIds.length === 0) {
      return (
        <div className="space-y-6">
          <h1 className="text-xl font-bold text-white/[0.9]">
            {locale === 'de' ? 'Steuer-Center' : 'Tax Center'}
          </h1>
          <p className="text-sm text-white/[0.35]">
            {locale === 'de'
              ? 'Keine Konten gefunden. Bitte zuerst ein Konto hinzufügen.'
              : 'No accounts found. Please add an account first.'}
          </p>
        </div>
      );
    }

    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;

    const [capitalGainsRes, holdingsRes, yearRows] = await Promise.all([
      supabase
        .from('capital_gains_events')
        .select('*')
        .eq('user_id', user.id)
        .gte('sale_date', yearStart)
        .lte('sale_date', yearEnd)
        .order('sale_date', { ascending: false }),
      supabase.from('investment_holdings').select('*').in('account_id', accountIds),
      fetchAll((from, to) =>
        supabase
          .from('transactions')
          .select('account_id, description, amount, category, date')
          .in('account_id', accountIds)
          .gte('date', yearStart)
          .lte('date', yearEnd)
          .order('id')
          .range(from, to),
      ),
    ]);

    const failed = [capitalGainsRes, holdingsRes].find((res) => res.error);
    if (failed?.error) throw new Error(failed.error.message);

    const { convert, missing } = await loadConverter(currency, [
      ...accounts.map((a: { currency: string | null }) => a.currency),
      ...(holdingsRes.data ?? []).map((h) => h.currency),
    ]);
    const yearTxs = convertTransactions(yearRows, accounts, convert).converted;
    const dividendTxs = yearTxs.filter((tx) => /dividend/i.test(tx.category ?? ''));
    const incomeTxs = yearTxs.filter((tx) => tx.category === 'Income');

    const capitalGainsEvents: CapitalGainsEvent[] = convertCapitalGains(capitalGainsRes.data ?? [], accounts, convert).converted.map(
      (e: Record<string, unknown>) => ({
        ticker: String(e.ticker ?? ''),
        shares_sold: Number(e.shares_sold) || 0,
        sale_price: Number(e.sale_price) || 0,
        cost_basis: Number(e.cost_basis) || 0,
        realized_gain: Number(e.realized_gain) || 0,
        sale_date: String(e.sale_date ?? ''),
        holding_id: e.holding_id ? String(e.holding_id) : null,
      }),
    );

    const allHoldings: HoldingWithPurchase[] = convertHoldings(holdingsRes.data ?? [], convert).converted.map(
      (h: Record<string, unknown>) => ({
        id: String(h.id ?? ''),
        ticker: String(h.ticker ?? ''),
        shares: Number(h.shares) || 0,
        avg_cost_basis: Number(h.avg_cost_basis) || 0,
        current_price: Number(h.current_price) || 0,
        purchase_date: h.purchase_date ? String(h.purchase_date) : null,
      }),
    );

    // Build a map of holding_id -> purchase_date for short/long term classification
    const holdingPurchaseDateMap = new Map<string, string | null>();
    for (const h of allHoldings) {
      holdingPurchaseDateMap.set(h.id, h.purchase_date);
    }

    // 1. Realized Gains: split into short_term (< 1 year hold) and long_term
    let shortTermTotal = 0;
    let longTermTotal = 0;

    const realizedEvents = capitalGainsEvents.map((e) => {
      let purchaseDate: string | null = null;
      if (e.holding_id) {
        purchaseDate = holdingPurchaseDateMap.get(e.holding_id) ?? null;
      }

      let isLongTerm = false;
      if (purchaseDate) {
        const purchase = new Date(purchaseDate);
        const sale = new Date(e.sale_date);
        const holdDays = (sale.getTime() - purchase.getTime()) / (1000 * 60 * 60 * 24);
        isLongTerm = holdDays >= 365;
      }

      if (isLongTerm) {
        longTermTotal += e.realized_gain;
      } else {
        shortTermTotal += e.realized_gain;
      }

      return {
        ticker: e.ticker,
        shares_sold: e.shares_sold,
        sale_price: e.sale_price,
        cost_basis: e.cost_basis,
        realized_gain: e.realized_gain,
        sale_date: e.sale_date,
      };
    });

    const totalRealizedGains = shortTermTotal + longTermTotal;

    // 2. Dividend Income: group by ticker from description
    const dividendMap = new Map<string, { ticker: string; total: number; count: number }>();

    for (const tx of dividendTxs) {
      const description = String(tx.description ?? '');
      // Extract ticker from description patterns like "Dividend: AAPL" or just use description
      const tickerMatch = description.match(/\b([A-Z]{2,5})\b/);
      const ticker = tickerMatch ? tickerMatch[1] : description.slice(0, 20);
      const amount = Math.abs(Number(tx.amount) || 0);

      const existing = dividendMap.get(ticker);
      if (existing) {
        existing.total += amount;
        existing.count += 1;
      } else {
        dividendMap.set(ticker, { ticker, total: amount, count: 1 });
      }
    }

    const dividends = [...dividendMap.values()];
    const totalDividendIncome = dividends.reduce((sum, d) => sum + d.total, 0);

    // 3. Unrealized Gains: for each holding with current_price and avg_cost_basis
    const unrealizedHoldings = allHoldings
      .filter((h) => h.current_price > 0 && h.avg_cost_basis > 0 && h.shares > 0)
      .map((h) => {
        const unrealized_gain = (h.current_price - h.avg_cost_basis) * h.shares;
        return {
          ticker: h.ticker,
          shares: h.shares,
          avg_cost: h.avg_cost_basis,
          current_price: h.current_price,
          unrealized_gain,
        };
      });

    const totalUnrealized = unrealizedHoldings.reduce((sum, h) => sum + h.unrealized_gain, 0);

    // 4. Income Summary
    const totalIncome = incomeTxs.reduce(
      (sum, tx) => sum + Math.abs(tx.amount),
      0,
    );

    const totalExpenses = summarizeCashFlow(yearTxs).expenses;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white/[0.9]">
            {locale === 'de' ? 'Steuer-Center' : 'Tax Center'}
          </h1>
          <TaxYearSelector year={year} locale={locale} />
        </div>
        <MissingRatesNotice currencies={missing} locale={locale} />

        <IncomeSummary
          income={totalIncome}
          expenses={totalExpenses}
          dividends={totalDividendIncome}
          realizedGains={totalRealizedGains}
          currency={currency}
          locale={locale}
        />

        <CapitalGainsTable
          events={realizedEvents}
          totals={{ short_term: shortTermTotal, long_term: longTermTotal, total: totalRealizedGains }}
          currency={currency}
          locale={locale}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <DividendIncomeSummary
            dividends={dividends}
            totalDividendIncome={totalDividendIncome}
            currency={currency}
            locale={locale}
          />
          <UnrealizedGainsCard
            holdings={unrealizedHoldings}
            totalUnrealized={totalUnrealized}
            currency={currency}
            locale={locale}
          />
        </div>

        <TaxExportButton
          year={year}
          income={totalIncome}
          dividends={totalDividendIncome}
          shortTermGains={shortTermTotal}
          longTermGains={longTermTotal}
          unrealizedGains={totalUnrealized}
          currency={currency}
          locale={locale}
        />
      </div>
    );
  } catch (e) {
    console.error('Tax page error:', e);
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-bold text-white/[0.9]">{locale === 'de' ? 'Steuer-Center' : 'Tax Center'}</h1>
        <p className="text-sm text-[#ef4444]">{locale === 'de' ? 'Steuerdaten konnten nicht geladen werden.' : 'Failed to load tax data.'}</p>
      </div>
    );
  }
}
