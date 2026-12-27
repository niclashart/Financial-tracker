'use client';

import { useEffect, useState } from 'react';
import { formatCurrency } from '@/lib/format';
import { MARKET_CURRENCY } from '@/lib/dividend-universe';

type TabType = 'aristocrats' | 'kings';

interface Stock {
  ticker: string;
  name: string;
  years: number;
  sector: string;
  price: number;
  dividendYield: number | null;
  dividendRate: number | null;
}

interface DividendAristocratsProps {
  heldTickers: string[];
  locale?: string;
}

export function DividendAristocrats({
  heldTickers,
  locale = 'en',
}: DividendAristocratsProps) {
  const [activeTab, setActiveTab] = useState<TabType>('aristocrats');
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);

  const labels = {
    aristocrats: locale === 'de' ? 'Aristokraten (25+)' : 'Aristocrats (25+)',
    kings: locale === 'de' ? 'Könige (50+)' : 'Kings (50+)',
    inPortfolio: locale === 'de' ? 'In deinem Portfolio' : 'In Your Portfolio',
    noneHeld: locale === 'de' ? 'Keine gehalten' : 'None held',
    company: locale === 'de' ? 'Unternehmen' : 'Company',
    years: locale === 'de' ? 'Jahre' : 'Years',
    sector: locale === 'de' ? 'Sektor' : 'Sector',
    yield: locale === 'de' ? 'Dividenden %' : 'Dividend %',
    dividend: locale === 'de' ? 'Dividende' : 'Dividend',
    loading: locale === 'de' ? 'Laden...' : 'Loading...',
    error: locale === 'de' ? 'Fehler beim Laden' : 'Error loading',
  };

  useEffect(() => {
    async function fetchStocks() {
      setLoading(true);
      try {
        const endpoint =
          activeTab === 'aristocrats'
            ? '/api/stock/dividend/aristocrats'
            : '/api/stock/dividend/kings';
        const res = await fetch(endpoint);
        if (res.ok) {
          const data = await res.json();
          setStocks(data);
        }
      } catch (err) {
        console.error('Error fetching dividend stocks:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchStocks();
  }, [activeTab]);

  const heldStocks = stocks.filter((s) => heldTickers.includes(s.ticker));

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      {/* Header with tabs */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {activeTab === 'aristocrats'
            ? (locale === 'de' ? 'Dividenden-Aristokraten' : 'Dividend Aristocrats')
            : (locale === 'de' ? 'Dividenden-Könige' : 'Dividend Kings')}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('aristocrats')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              activeTab === 'aristocrats'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : 'text-white/[0.5] hover:text-white/[0.8]'
            }`}
          >
            {labels.aristocrats}
          </button>
          <button
            onClick={() => setActiveTab('kings')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              activeTab === 'kings'
                ? 'bg-[#DA5427]/15 text-[#DA5427]'
                : 'text-white/[0.5] hover:text-white/[0.8]'
            }`}
          >
            {labels.kings}
          </button>
        </div>
      </div>

      {/* In Your Portfolio section */}
      <div className="mb-4">
        <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-white/[0.35]">
          {labels.inPortfolio}
        </div>
        {heldStocks.length === 0 ? (
          <p className="text-xs text-white/[0.4]">{labels.noneHeld}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {heldStocks.map((stock) => (
              <div
                key={stock.ticker}
                className="rounded-full border border-[#DA5427]/30 bg-[#DA5427]/10 px-2.5 py-1 text-xs font-medium text-[#DA5427]"
              >
                {stock.ticker}
                <span className="ml-1 text-[10px] opacity-75">({stock.years}y)</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-8 text-center text-xs text-white/[0.4]">{labels.loading}</div>
      ) : stocks.length === 0 ? (
        <div className="py-8 text-center text-xs text-white/[0.4]">{labels.error}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-xs">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[10%]" />
              <col className="w-[15%]" />
              <col className="w-[15%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead>
              <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.12em] text-white/[0.35]">
                <th className="px-2 py-2 font-medium">{labels.company}</th>
                <th className="px-2 py-2 font-medium">{labels.sector}</th>
                <th className="px-2 py-2 font-medium text-right">{labels.years}</th>
                <th className="px-2 py-2 font-medium text-right">{labels.yield}</th>
                <th className="px-2 py-2 font-medium text-right">{labels.dividend}</th>
                <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Kurs' : 'Price'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {stocks.map((stock) => {
                const isHeld = heldTickers.includes(stock.ticker);
                return (
                  <tr
                    key={stock.ticker}
                    className={isHeld ? 'bg-[#DA5427]/[0.03]' : ''}
                  >
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white/[0.9]">{stock.ticker}</span>
                        {isHeld && (
                          <span className="rounded-full bg-[#DA5427]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#DA5427]">
                            HELD
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[10px] text-white/[0.5]">{stock.name}</div>
                    </td>
                    <td className="px-2 py-2.5 text-white/[0.6]">{stock.sector}</td>
                    <td className="px-2 py-2.5 text-right font-medium text-white/[0.9]">{stock.years}</td>
                    <td className="px-2 py-2.5 text-right font-medium text-white/[0.9]">
                      {stock.dividendYield !== null
                        ? `${stock.dividendYield.toFixed(2)}%`
                        : '-'}
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/[0.6]">
                      {stock.dividendRate !== null
                        ? formatCurrency(stock.dividendRate, MARKET_CURRENCY, locale)
                        : '-'}
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/[0.6]">
                      {formatCurrency(stock.price, MARKET_CURRENCY, locale)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
