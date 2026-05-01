'use client';

import { formatCurrency } from '@/lib/format';

interface UnrealizedHolding {
  ticker: string;
  shares: number;
  avg_cost: number;
  current_price: number;
  unrealized_gain: number;
}

interface UnrealizedGainsCardProps {
  holdings: UnrealizedHolding[];
  totalUnrealized: number;
  currency?: string;
  locale?: string;
}

export function UnrealizedGainsCard({
  holdings,
  totalUnrealized,
  currency = 'USD',
  locale = 'en',
}: UnrealizedGainsCardProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
        {locale === 'de' ? 'Nicht realisierte Gewinne' : 'Unrealized Gains'}
      </p>
      <p
        className={`mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight ${
          totalUnrealized >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
        }`}
      >
        {totalUnrealized >= 0 ? '+' : ''}
        {formatCurrency(totalUnrealized, currency, locale)}
      </p>

      {holdings.length === 0 ? (
        <p className="mt-4 text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Keine offenen Positionen mit Preisen gefunden.'
            : 'No open positions with pricing found.'}
        </p>
      ) : (
        <div className="mt-4 space-y-2">
          {holdings.map((h) => (
            <div
              key={h.ticker}
              className="flex items-center justify-between py-2 border-b border-white/[0.04] last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="text-white font-medium text-sm truncate">{h.ticker}</p>
                <p className="text-[11px] text-white/[0.35]">
                  {h.shares.toFixed(4)} {locale === 'de' ? 'Anteile' : 'shares'} &middot;{' '}
                  {locale === 'de' ? 'Kosten' : 'Cost'}: {formatCurrency(h.avg_cost, currency, locale)}
                </p>
              </div>
              <div className="text-right ml-3">
                <p className="text-white/[0.7] font-mono text-sm">
                  {formatCurrency(h.current_price * h.shares, currency, locale)}
                </p>
                <p
                  className={`font-mono text-xs font-semibold ${
                    h.unrealized_gain >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]'
                  }`}
                >
                  {h.unrealized_gain >= 0 ? '+' : ''}
                  {formatCurrency(h.unrealized_gain, currency, locale)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
