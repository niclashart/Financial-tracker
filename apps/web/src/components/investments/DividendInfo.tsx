import type { DividendData } from '@financeos/core';
import { formatCurrency, getCurrencySymbol } from '@/lib/format';

interface DividendInfoProps {
  data: DividendData;
  currency: string;
  locale?: string;
}

export function DividendInfo({ data, currency, locale = 'en' }: DividendInfoProps) {
  const hasDividends = data.annualPayout !== null || data.currentYield !== null;

  if (!hasDividends) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Dividenden' : 'Dividends'}</h3>
        <p className="text-xs text-white/[0.4]">{locale === 'de' ? 'Diese Aktie zahlt keine Dividende.' : 'This stock does not pay dividends.'}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Dividenden' : 'Dividends'}</h3>
      <div className="space-y-2 text-xs">
        {data.currentYield !== null && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Rendite' : 'Yield'}</span>
            <span className="font-medium text-white/[0.9]">{data.currentYield.toFixed(2)}%</span>
          </div>
        )}
        {data.annualPayout !== null && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Jährliche Ausschüttung' : 'Annual Payout'}</span>
            <span className="font-medium text-white/[0.9]">{formatCurrency(data.annualPayout, currency, locale)}</span>
          </div>
        )}
        {data.payoutRatio !== null && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Ausschüttungsquote' : 'Payout Ratio'}</span>
            <span className="font-medium text-white/[0.9]">{(data.payoutRatio * 100).toFixed(1)}%</span>
          </div>
        )}
        {data.exDate && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Ex-Tag' : 'Ex-Dividend Date'}</span>
            <span className="font-medium text-white/[0.9]">{data.exDate}</span>
          </div>
        )}
        {data.payDate && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Zahltag' : 'Pay Date'}</span>
            <span className="font-medium text-white/[0.9]">{data.payDate}</span>
          </div>
        )}
      </div>

      {data.history.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-white/[0.7]">{locale === 'de' ? 'Letzte Zahlungen' : 'Recent Payments'}</p>
          <div className="space-y-1">
            {data.history.slice(0, 8).map((h, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="text-white/[0.5]">{h.date}</span>
                <span className="font-medium text-[#4ADE80]">+{getCurrencySymbol(currency)}{h.amount.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
