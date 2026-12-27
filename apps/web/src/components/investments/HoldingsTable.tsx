'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { InvestmentHolding, StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';
import { CompanyLogo } from '@/components/investments/CompanyLogo';

const MARKET_ASSET_TYPES = ['stock', 'etf', 'bond', 'crypto', 'mutual_fund'];

type DisplayHolding = InvestmentHolding & {
  holdingIds?: string[];
};

interface HoldingsTableProps {
  holdings: DisplayHolding[];
  quotes: Record<string, StockQuote>;
  logos: Record<string, string | null>;
  currency?: string;
  locale?: string;
}

export function HoldingsTable({ holdings, quotes, logos, currency = 'USD', locale = 'en' }: HoldingsTableProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleteLabel = locale === 'de' ? 'Entf.' : 'Del';
  const deleteTitle = locale === 'de' ? 'Holding löschen' : 'Delete holding';
  const deletingLabel = '...';

  async function handleDelete(ids: string[], ticker: string) {
    const confirmed = window.confirm(
      locale === 'de'
        ? `${ticker} wirklich aus deinen Beständen löschen?`
        : `Delete ${ticker} from your holdings?`,
    );

    if (!confirmed) return;

    setDeletingId(ids.join(','));
    try {
      const res = await fetch('/api/holdings', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || 'Failed to delete holding');
      }

      router.refresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Failed to delete holding');
    } finally {
      setDeletingId(null);
    }
  }

  if (holdings.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl">
        <p className="text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Noch keine Holdings. Füge deine Bestände hinzu, um dein Portfolio zu tracken.'
            : 'No investment holdings yet. Add your holdings to track your portfolio.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
      <div className="border-t border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Bestände' : 'Holdings'}</h3>
      </div>
      {/* Desktop table */}
      <div className="hidden overflow-hidden sm:block">
        <table className="w-full table-fixed text-left text-xs">
          <colgroup>
            <col className="w-[22%]" />
            <col className="w-[8%]" />
            <col className="w-[11%]" />
            <col className="w-[11%]" />
            <col className="w-[14%]" />
            <col className="w-[12%]" />
            <col className="w-[12%]" />
            <col className="w-[10%]" />
          </colgroup>
          <thead>
            <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.12em] text-white/[0.35]">
              <th className="px-3 py-2 font-medium">{locale === 'de' ? 'Unternehmen' : 'Company'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Ø Kosten' : 'Avg Cost'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Aktuell' : 'Price'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Änderung' : 'Change'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'Wert' : 'Value'}</th>
              <th className="px-2 py-2 font-medium text-right">{locale === 'de' ? 'G/V' : 'P/L'}</th>
              <th className="px-3 py-2 font-medium text-right">{locale === 'de' ? 'Aktion' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {holdings.map((h) => {
              const quote = quotes[h.ticker];
              const price = quote?.price ?? h.current_price ?? h.avg_cost_basis ?? 0;
              const value = h.shares * price;
              const cost = h.shares * (h.avg_cost_basis ?? 0);
              const pl = h.avg_cost_basis ? value - cost : null;
              const plPercent = pl !== null && cost > 0 ? (pl / cost) * 100 : null;
              const change = quote?.change ?? 0;
              const changePercent = quote?.changePercent ?? 0;
              const logoUrl = logos[h.ticker];
              const displayName = quote?.name ?? h.name ?? h.ticker;
              const isMarketAsset = MARKET_ASSET_TYPES.includes(h.asset_type);
              const holdingIds = h.holdingIds ?? [h.id];
              const deletingKey = holdingIds.join(',');
              const rowContent = (
                <div className="flex items-center gap-2.5">
                  <CompanyLogo src={logoUrl} ticker={h.ticker} alt={displayName} size="sm" />
                  <div>
                    <div className="font-semibold text-white/[0.9] group-hover:text-[#DA5427]">{h.ticker}</div>
                    <div className="max-w-[120px] truncate text-white/[0.6]">{displayName}</div>
                  </div>
                </div>
              );

              return (
                <tr key={h.id} className="group cursor-pointer hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5">
                    {isMarketAsset ? <a href={`/investments/${h.ticker}`}>{rowContent}</a> : rowContent}
                  </td>
                  <td className="px-2 py-2.5 text-right text-white/[0.6]">{h.shares}</td>
                  <td className="px-2 py-2.5 text-right text-white/[0.6]">
                    {h.avg_cost_basis != null ? formatCurrency(h.avg_cost_basis, currency, locale) : '-'}
                  </td>
                  <td className="px-2 py-2.5 text-right font-medium text-white/[0.9]">
                    {formatCurrency(price, currency, locale)}
                  </td>
                  <td className={`px-2 py-2.5 text-right ${change >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                    {quote ? `${change >= 0 ? '+' : ''}${change.toFixed(2)}` : '-'}
                    <span className="ml-0.5 block text-[10px] lg:inline">
                      {quote ? `(${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)` : ''}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-right font-medium text-white/[0.9]">
                    {formatCurrency(value, currency, locale)}
                  </td>
                  <td className={`px-2 py-2.5 text-right font-medium ${pl !== null ? (pl >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]') : 'text-white/[0.4]'}`}>
                    {pl !== null ? `${pl >= 0 ? '+' : ''}${formatCurrency(pl, currency, locale)}` : '-'}
                    {plPercent !== null && (
                      <span className="ml-1 block lg:inline">({plPercent >= 0 ? '+' : ''}{plPercent.toFixed(1)}%)</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      title={deleteTitle}
                      aria-label={`${deleteTitle}: ${h.ticker}`}
                      onClick={() => handleDelete(holdingIds, h.ticker)}
                      disabled={deletingId === deletingKey}
                      className="inline-flex min-w-11 items-center justify-center rounded-lg border border-[#ef4444]/25 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.04em] text-[#ef4444] transition hover:bg-[#ef4444]/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === deletingKey ? deletingLabel : deleteLabel}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <div className="space-y-2 p-3 sm:hidden">
        {holdings.map((h) => {
          const quote = quotes[h.ticker];
          const price = quote?.price ?? h.current_price ?? h.avg_cost_basis ?? 0;
          const value = h.shares * price;
          const cost = h.shares * (h.avg_cost_basis ?? 0);
          const pl = h.avg_cost_basis ? value - cost : null;
          const logoUrl = logos[h.ticker];
          const displayName = quote?.name ?? h.name ?? h.ticker;
          const change = quote?.change ?? 0;
          const isMarketAsset = MARKET_ASSET_TYPES.includes(h.asset_type);
          const holdingIds = h.holdingIds ?? [h.id];
          const deletingKey = holdingIds.join(',');
          const cardContent = (
            <>
              <CompanyLogo src={logoUrl} ticker={h.ticker} alt={displayName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white/[0.9]">{h.ticker}</span>
                  <span className="font-medium text-white/[0.9]">{formatCurrency(value, currency, locale)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-white/[0.6]">
                  <span className="truncate">{displayName}</span>
                  {quote && (
                    <span className={change >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}>
                      {change >= 0 ? '+' : ''}{change.toFixed(2)}
                    </span>
                  )}
                </div>
                {pl !== null && (
                  <div className={`mt-0.5 text-xs ${pl >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                    {locale === 'de' ? 'G/V' : 'P/L'}: {pl >= 0 ? '+' : ''}{formatCurrency(pl, currency, locale)}
                  </div>
                )}
              </div>
            </>
          );
          const cardClassName = 'flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 hover:bg-white/[0.06]';
          const contentClassName = 'flex min-w-0 flex-1 items-center gap-3';

          return (
            <div key={h.id} className={cardClassName}>
              {isMarketAsset ? (
                <a href={`/investments/${h.ticker}`} className={contentClassName}>{cardContent}</a>
              ) : (
                <div className={contentClassName}>{cardContent}</div>
              )}
              <button
                type="button"
                title={deleteTitle}
                aria-label={`${deleteTitle}: ${h.ticker}`}
                onClick={() => handleDelete(holdingIds, h.ticker)}
                disabled={deletingId === deletingKey}
                className="inline-flex min-w-11 shrink-0 items-center justify-center rounded-lg border border-[#ef4444]/25 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#ef4444] transition hover:bg-[#ef4444]/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId === deletingKey ? deletingLabel : deleteLabel}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
