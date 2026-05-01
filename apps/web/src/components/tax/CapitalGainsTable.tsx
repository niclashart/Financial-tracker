'use client';

import { formatCurrency } from '@/lib/format';

interface CapitalGainsEvent {
  ticker: string;
  shares_sold: number;
  sale_price: number;
  cost_basis: number;
  realized_gain: number;
  sale_date: string;
}

interface CapitalGainsTotals {
  short_term: number;
  long_term: number;
  total: number;
}

interface CapitalGainsTableProps {
  events: CapitalGainsEvent[];
  totals: CapitalGainsTotals;
  currency?: string;
  locale?: string;
}

export function CapitalGainsTable({ events, totals, currency = 'USD', locale = 'en' }: CapitalGainsTableProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35] mb-3">
          {locale === 'de' ? 'Realisierte Kursgewinne' : 'Realized Capital Gains'}
        </p>
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Keine realisierten Kursgewinne fuer dieses Jahr.'
            : 'No realized capital gains for this year.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35] mb-4">
        {locale === 'de' ? 'Realisierte Kursgewinne' : 'Realized Capital Gains'}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal">
                {locale === 'de' ? 'Datum' : 'Date'}
              </th>
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal">Ticker</th>
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                {locale === 'de' ? 'Anteile' : 'Shares'}
              </th>
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                {locale === 'de' ? 'Verkaufspreis' : 'Sale Price'}
              </th>
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                {locale === 'de' ? 'Anschaffungskosten' : 'Cost Basis'}
              </th>
              <th className="pb-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                {locale === 'de' ? 'Gewinn/Verlust' : 'Gain/Loss'}
              </th>
            </tr>
          </thead>
          <tbody>
            {events.map((event, i) => (
              <tr key={`${event.ticker}-${event.sale_date}-${i}`} className="border-b border-white/[0.04] last:border-0">
                <td className="py-3 text-white/[0.6] font-mono text-xs">
                  {new Date(event.sale_date).toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US')}
                </td>
                <td className="py-3 text-white font-medium">{event.ticker}</td>
                <td className="py-3 text-white/[0.6] font-mono text-right">
                  {event.shares_sold.toFixed(4)}
                </td>
                <td className="py-3 text-white/[0.6] font-mono text-right">
                  {formatCurrency(event.sale_price, currency, locale)}
                </td>
                <td className="py-3 text-white/[0.6] font-mono text-right">
                  {formatCurrency(event.cost_basis, currency, locale)}
                </td>
                <td
                  className={`py-3 font-mono text-right font-semibold ${
                    event.realized_gain >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
                  }`}
                >
                  {event.realized_gain >= 0 ? '+' : ''}
                  {formatCurrency(event.realized_gain, currency, locale)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-white/[0.08]">
              <td colSpan={5} className="pt-4 text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'Kurzfristig (< 1 Jahr)' : 'Short-term (< 1 year)'}
              </td>
              <td
                className={`pt-4 font-mono text-right font-semibold ${
                  totals.short_term >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
                }`}
              >
                {totals.short_term >= 0 ? '+' : ''}
                {formatCurrency(totals.short_term, currency, locale)}
              </td>
            </tr>
            <tr>
              <td colSpan={5} className="pt-2 text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'Langfristig (>= 1 Jahr)' : 'Long-term (>= 1 year)'}
              </td>
              <td
                className={`pt-2 font-mono text-right font-semibold ${
                  totals.long_term >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
                }`}
              >
                {totals.long_term >= 0 ? '+' : ''}
                {formatCurrency(totals.long_term, currency, locale)}
              </td>
            </tr>
            <tr className="border-t border-white/[0.08]">
              <td colSpan={5} className="pt-3 text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'Gesamt' : 'Net Total'}
              </td>
              <td
                className={`pt-3 font-mono text-right font-extrabold text-lg ${
                  totals.total >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
                }`}
              >
                {totals.total >= 0 ? '+' : ''}
                {formatCurrency(totals.total, currency, locale)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
