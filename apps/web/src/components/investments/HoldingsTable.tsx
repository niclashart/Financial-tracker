import Image from 'next/image';
import type { InvestmentHolding, StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface HoldingsTableProps {
  holdings: InvestmentHolding[];
  quotes: Record<string, StockQuote>;
  logos: Record<string, string | null>;
  currency?: string;
  locale?: string;
}

export function HoldingsTable({ holdings, quotes, logos, currency = 'USD', locale = 'en' }: HoldingsTableProps) {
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
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.18em] text-white/[0.35]">
              <th className="px-5 py-2 font-medium">Company</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Ø Kosten' : 'Avg Cost'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Aktuell' : 'Price'}</th>
              <th className="px-5 py-2 font-medium text-right">Change</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Wert' : 'Value'}</th>
              <th className="px-5 py-2 font-medium text-right">P/L</th>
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

              return (
                <tr key={h.id} className="group cursor-pointer hover:bg-white/[0.02]">
                  <td className="px-5 py-2.5">
                    <a href={`/investments/${h.ticker}`} className="flex items-center gap-2.5">
                      {logoUrl ? (
                        <Image
                          src={logoUrl}
                          alt={displayName}
                          width={24}
                          height={24}
                          className="rounded-sm"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-6 w-6 items-center justify-center rounded-sm bg-[#DA5427]/20 text-[10px] font-bold text-[#DA5427]">
                          {h.ticker.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="font-semibold text-white/[0.9] group-hover:text-[#DA5427]">{h.ticker}</div>
                        <div className="max-w-[120px] truncate text-white/[0.6]">{displayName}</div>
                      </div>
                    </a>
                  </td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">{h.shares}</td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">
                    {h.avg_cost_basis != null ? formatCurrency(h.avg_cost_basis, currency, locale) : '—'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-white/[0.9]">
                    {formatCurrency(price, currency, locale)}
                  </td>
                  <td className={`px-5 py-2.5 text-right ${change >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'}`}>
                    {quote ? `${change >= 0 ? '+' : ''}${change.toFixed(2)}` : '—'}
                    <span className="ml-0.5 text-[10px]">
                      {quote ? `(${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%)` : ''}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-white/[0.9]">
                    {formatCurrency(value, currency, locale)}
                  </td>
                  <td className={`px-5 py-2.5 text-right font-medium ${pl !== null ? (pl >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]') : 'text-white/[0.4]'}`}>
                    {pl !== null ? `${pl >= 0 ? '+' : ''}${formatCurrency(pl, currency, locale)}` : '—'}
                    {plPercent !== null && (
                      <span className="ml-1">({plPercent >= 0 ? '+' : ''}{plPercent.toFixed(1)}%)</span>
                    )}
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

          return (
            <a
              key={h.id}
              href={`/investments/${h.ticker}`}
              className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 hover:bg-white/[0.06]"
            >
              {logoUrl ? (
                <Image src={logoUrl} alt={displayName} width={32} height={32} className="rounded-sm" unoptimized />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#DA5427]/20 text-xs font-bold text-[#DA5427]">
                  {h.ticker.charAt(0)}
                </div>
              )}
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
                    P/L: {pl >= 0 ? '+' : ''}{formatCurrency(pl, currency, locale)}
                  </div>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
