import type { DividendData, InvestmentHolding, StockQuote } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { formatCurrency } from '@/lib/format';

interface DividendRow {
  holding: InvestmentHolding;
  dividend: DividendData;
  quote: StockQuote | null;
  logo: string | null;
}

interface DividendHoldingsTableProps {
  rows: DividendRow[];
  currency?: string;
  locale?: string;
}

export function DividendHoldingsTable({ rows, currency = 'USD', locale = 'en' }: DividendHoldingsTableProps) {
  const filtered = rows.filter((r) => r.dividend.annualPayout !== null && r.dividend.annualPayout > 0);

  if (filtered.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl">
        <p className="text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Keine Holdings mit Dividendenzahlungen gefunden.'
            : 'No holdings with dividend payments found.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl">
      <div className="border-t border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Dividenden-Holdings' : 'Dividend Holdings'}</h3>
      </div>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-t border-white/[0.04] text-[10px] uppercase tracking-[0.18em] text-white/[0.35]">
              <th className="px-5 py-2 font-medium">{locale === 'de' ? 'Unternehmen' : 'Company'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Jährl. Ausschüttung' : 'Annual/Share'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Rendite' : 'Yield'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Jährl. Einkommen' : 'Annual Income'}</th>
              <th className="px-5 py-2 font-medium text-right">{locale === 'de' ? 'Letzte Zahlung' : 'Last Payment'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {filtered.map((r) => {
              const displayName = r.quote?.name ?? r.holding.name ?? r.holding.ticker;
              const annualIncome = r.holding.shares * (r.dividend.annualPayout ?? 0);
              const lastPayment = r.dividend.history.length > 0 ? r.dividend.history[0].date : '-';

              return (
                <tr key={r.holding.id} className="group cursor-pointer hover:bg-white/[0.02]">
                  <td className="px-5 py-2.5">
                    <a href={`/investments/${r.holding.ticker}`} className="flex items-center gap-2.5">
                      <CompanyLogo src={r.logo} ticker={r.holding.ticker} alt={displayName} size="sm" />
                      <div>
                        <div className="font-semibold text-white/[0.9] group-hover:text-[#DA5427]">{r.holding.ticker}</div>
                        <div className="max-w-[120px] truncate text-white/[0.6]">{displayName}</div>
                      </div>
                    </a>
                  </td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">{r.holding.shares}</td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">
                    {r.dividend.annualPayout != null ? formatCurrency(r.dividend.annualPayout, currency, locale) : '-'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-white/[0.9]">
                    {r.dividend.currentYield != null ? `${r.dividend.currentYield.toFixed(2)}%` : '-'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-[#4ADE80]">
                    {formatCurrency(annualIncome, currency, locale)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-white/[0.6]">{lastPayment}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <div className="space-y-2 p-3 sm:hidden">
        {filtered.map((r) => {
          const displayName = r.quote?.name ?? r.holding.name ?? r.holding.ticker;
          const annualIncome = r.holding.shares * (r.dividend.annualPayout ?? 0);
          const lastPayment = r.dividend.history.length > 0 ? r.dividend.history[0].date : '-';

          return (
            <a
              key={r.holding.id}
              href={`/investments/${r.holding.ticker}`}
              className="flex items-center gap-3 rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 hover:bg-white/[0.06]"
            >
              <CompanyLogo src={r.logo} ticker={r.holding.ticker} alt={displayName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white/[0.9]">{r.holding.ticker}</span>
                  <span className="font-medium text-[#4ADE80]">{formatCurrency(annualIncome, currency, locale)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-white/[0.6]">
                  <span className="truncate">{displayName}</span>
                  {r.dividend.currentYield != null && (
                    <span>{r.dividend.currentYield.toFixed(2)}%</span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-white/[0.4]">
                  {locale === 'de' ? 'Letzte Zahlung' : 'Last'}: {lastPayment}
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}