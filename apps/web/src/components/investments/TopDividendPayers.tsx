'use client';

import { useState, useEffect } from 'react';
import { formatCurrency } from '@/lib/format';
import { CompanyLogo } from '@/components/investments/CompanyLogo';

interface PortfolioPayer {
  ticker: string;
  name: string;
  price: number;
  shares: number;
  dividendRate: number | null;
  dividendYield: number | null;
  annualIncome: number;
}

interface MarketPayer {
  ticker: string;
  name: string;
  price: number;
  dividendRate: number | null;
  dividendYield: number | null;
  marketCap: number | null;
}

type SortOption = 'yield' | 'dividend' | 'income';

interface TopDividendPayersProps {
  portfolioPayers: PortfolioPayer[];
  locale?: string;
  currency?: string;
}

export function TopDividendPayers({
  portfolioPayers,
  locale = 'en',
  currency = 'USD',
}: TopDividendPayersProps) {
  const [activeTab, setActiveTab] = useState<'portfolio' | 'market'>('portfolio');
  const [sortBy, setSortBy] = useState<SortOption>('yield');
  const [marketPayers, setMarketPayers] = useState<MarketPayer[]>([]);
  const [isLoadingMarket, setIsLoadingMarket] = useState(false);

  // Fetch market data on mount
  useEffect(() => {
    if (activeTab === 'market' && marketPayers.length === 0) {
      setIsLoadingMarket(true);
      fetch('/api/stock/dividend/top-payers')
        .then((res) => res.json())
        .then((data) => {
          setMarketPayers(data);
        })
        .catch((error) => {
          console.error('Error fetching top dividend payers:', error);
        })
        .finally(() => {
          setIsLoadingMarket(false);
        });
    }
  }, [activeTab, marketPayers.length]);

  // Translations
  const labels = {
    portfolioTab: locale === 'de' ? 'Portfolio' : 'Portfolio',
    marketTab: locale === 'de' ? 'Markt' : 'Market',
    sortYield: locale === 'de' ? 'Rendite' : 'Yield %',
    sortDividend: locale === 'de' ? 'Div/Aktie' : 'Div/Share',
    sortIncome: locale === 'de' ? 'Einkommen' : 'Income',
    company: locale === 'de' ? 'Unternehmen' : 'Company',
    price: locale === 'de' ? 'Preis' : 'Price',
    emptyPortfolio: locale === 'de'
      ? 'Keine dividendenzahlenden Bestände in deinem Portfolio.'
      : 'No dividend-paying holdings in your portfolio.',
    emptyMarket: locale === 'de'
      ? 'Keine Marktdaten verfügbar.'
      : 'No market data available.',
    loading: locale === 'de' ? 'Laden...' : 'Loading...',
  };

  // Sort portfolio payers
  const sortedPortfolioPayers = [...portfolioPayers].sort((a, b) => {
    if (sortBy === 'yield') {
      const aYield = a.dividendYield ?? 0;
      const bYield = b.dividendYield ?? 0;
      return bYield - aYield;
    }
    if (sortBy === 'dividend') {
      const aDiv = a.dividendRate ?? 0;
      const bDiv = b.dividendRate ?? 0;
      return bDiv - aDiv;
    }
    // sortBy === 'income'
    return b.annualIncome - a.annualIncome;
  });

  // Sort market payers
  const sortedMarketPayers = [...marketPayers].sort((a, b) => {
    if (sortBy === 'yield') {
      const aYield = a.dividendYield ?? 0;
      const bYield = b.dividendYield ?? 0;
      return bYield - aYield;
    }
    // sortBy === 'dividend'
    const aDiv = a.dividendRate ?? 0;
    const bDiv = b.dividendRate ?? 0;
    return bDiv - aDiv;
  });

  const displayPayers = activeTab === 'portfolio' ? sortedPortfolioPayers : sortedMarketPayers;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
      {/* Header with tabs */}
      <div className="flex items-center justify-between border-t border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Top Dividendenzahler' : 'Top Dividend Payers'}
        </h3>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              activeTab === 'portfolio'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : 'text-white/[0.6] hover:text-white/[0.9]'
            }`}
          >
            {labels.portfolioTab}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('market')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              activeTab === 'market'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : 'text-white/[0.6] hover:text-white/[0.9]'
            }`}
          >
            {labels.marketTab}
          </button>
        </div>
      </div>

      {/* Sort buttons */}
      <div className="flex gap-2 border-t border-white/[0.04] px-5 py-2">
        <button
          type="button"
          onClick={() => setSortBy('yield')}
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
            sortBy === 'yield'
              ? 'bg-[#DA5427] text-white'
              : 'bg-white/[0.06] text-white/[0.6] hover:bg-white/[0.1]'
          }`}
        >
          {labels.sortYield}
        </button>
        <button
          type="button"
          onClick={() => setSortBy('dividend')}
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
            sortBy === 'dividend'
              ? 'bg-[#DA5427] text-white'
              : 'bg-white/[0.06] text-white/[0.6] hover:bg-white/[0.1]'
          }`}
        >
          {labels.sortDividend}
        </button>
        {activeTab === 'portfolio' && (
          <button
            type="button"
            onClick={() => setSortBy('income')}
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
              sortBy === 'income'
                ? 'bg-[#DA5427] text-white'
                : 'bg-white/[0.06] text-white/[0.6] hover:bg-white/[0.1]'
            }`}
          >
            {labels.sortIncome}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="hidden overflow-hidden sm:block">
        <table className="w-full table-fixed text-left text-xs">
          <colgroup>
            <col className="w-[35%]" />
            <col className="w-[15%]" />
            <col className="w-[20%]" />
            <col className="w-[20%]" />
            {activeTab === 'portfolio' && <col className="w-[10%]" />}
          </colgroup>
          <thead>
            <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.12em] text-white/[0.35]">
              <th className="px-3 py-2 font-medium">{labels.company}</th>
              <th className="px-2 py-2 font-medium text-right">{labels.price}</th>
              <th className="px-2 py-2 font-medium text-right">{labels.sortYield}</th>
              <th className="px-2 py-2 font-medium text-right">{labels.sortDividend}</th>
              {activeTab === 'portfolio' && (
                <th className="px-2 py-2 font-medium text-right">{labels.sortIncome}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {isLoadingMarket ? (
              <tr>
                <td colSpan={activeTab === 'portfolio' ? 5 : 4} className="px-3 py-8 text-center text-white/[0.6]">
                  {labels.loading}
                </td>
              </tr>
            ) : displayPayers.length === 0 ? (
              <tr>
                <td colSpan={activeTab === 'portfolio' ? 5 : 4} className="px-3 py-8 text-center text-sm text-white/[0.6]">
                  {activeTab === 'portfolio' ? labels.emptyPortfolio : labels.emptyMarket}
                </td>
              </tr>
            ) : (
              displayPayers.map((payer) => {
                const ticker = 'ticker' in payer ? payer.ticker : payer.ticker;
                const name = 'name' in payer ? payer.name : payer.ticker;
                const price = 'price' in payer ? payer.price : 0;
                const dividendYield = 'dividendYield' in payer ? payer.dividendYield : null;
                const dividendRate = 'dividendRate' in payer ? payer.dividendRate : null;
                const annualIncome = 'annualIncome' in payer ? payer.annualIncome : null;

                return (
                  <tr key={ticker} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <CompanyLogo ticker={ticker} alt={name} size="sm" />
                        <div>
                          <div className="font-semibold text-white/[0.9]">{ticker}</div>
                          <div className="max-w-[120px] truncate text-white/[0.6]">{name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/[0.6]">
                      {formatCurrency(price, currency, locale)}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      {dividendYield !== null ? (
                        <span className="text-[#4ADE80]">{dividendYield.toFixed(2)}%</span>
                      ) : (
                        <span className="text-white/[0.4]">—</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/[0.6]">
                      {dividendRate !== null
                        ? formatCurrency(dividendRate, currency, locale)
                        : '—'}
                    </td>
                    {activeTab === 'portfolio' && (
                      <td className="px-2 py-2.5 text-right text-white/[0.6]">
                        {annualIncome !== null
                          ? formatCurrency(annualIncome, currency, locale)
                          : '—'}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2 p-3 sm:hidden">
        {isLoadingMarket ? (
          <div className="text-center py-8 text-white/[0.6]">{labels.loading}</div>
        ) : displayPayers.length === 0 ? (
          <div className="text-center py-8 text-sm text-white/[0.6]">
            {activeTab === 'portfolio' ? labels.emptyPortfolio : labels.emptyMarket}
          </div>
        ) : (
          displayPayers.map((payer) => {
            const ticker = 'ticker' in payer ? payer.ticker : payer.ticker;
            const name = 'name' in payer ? payer.name : payer.ticker;
            const price = 'price' in payer ? payer.price : 0;
            const dividendYield = 'dividendYield' in payer ? payer.dividendYield : null;
            const dividendRate = 'dividendRate' in payer ? payer.dividendRate : null;
            const annualIncome = 'annualIncome' in payer ? payer.annualIncome : null;

            return (
              <div
                key={ticker}
                className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3"
              >
                <CompanyLogo ticker={ticker} alt={name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white/[0.9]">{ticker}</span>
                    <span className="text-xs text-white/[0.6]">
                      {formatCurrency(price, currency, locale)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-3 text-xs">
                    {dividendYield !== null ? (
                      <span className="text-[#4ADE80]">{dividendYield.toFixed(2)}%</span>
                    ) : (
                      <span className="text-white/[0.4]">—</span>
                    )}
                    {dividendRate !== null && (
                      <span className="text-white/[0.6]">
                        {formatCurrency(dividendRate, currency, locale)}
                      </span>
                    )}
                    {activeTab === 'portfolio' && annualIncome !== null && (
                      <span className="text-white/[0.6]">
                        {formatCurrency(annualIncome, currency, locale)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
