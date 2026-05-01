'use client';

import { formatCurrency } from '@/lib/format';

interface DividendEntry {
  ticker: string;
  total: number;
  count: number;
}

interface DividendIncomeSummaryProps {
  dividends: DividendEntry[];
  totalDividendIncome: number;
  currency?: string;
  locale?: string;
}

export function DividendIncomeSummary({
  dividends,
  totalDividendIncome,
  currency = 'USD',
  locale = 'en',
}: DividendIncomeSummaryProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Dividendeneinkommen' : 'Dividend Income'}
      </p>
      <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-white">
        {formatCurrency(totalDividendIncome, currency, locale)}
      </p>

      {dividends.length === 0 ? (
        <p className="mt-4 text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Keine Dividenden fuer diesen Zeitraum.'
            : 'No dividends for this period.'}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="pb-2 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal">Ticker</th>
                <th className="pb-2 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                  {locale === 'de' ? 'Gesamt' : 'Total'}
                </th>
                <th className="pb-2 text-[10px] uppercase tracking-[0.2em] text-white/[0.35] font-normal text-right">
                  {locale === 'de' ? 'Anzahl' : 'Count'}
                </th>
              </tr>
            </thead>
            <tbody>
              {dividends.map((div) => (
                <tr key={div.ticker} className="border-b border-white/[0.04] last:border-0">
                  <td className="py-2 text-white font-medium">{div.ticker}</td>
                  <td className="py-2 text-white/[0.7] font-mono text-right">
                    {formatCurrency(div.total, currency, locale)}
                  </td>
                  <td className="py-2 text-white/[0.5] font-mono text-right">{div.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
