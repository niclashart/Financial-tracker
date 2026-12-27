import type { StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface KeyStatisticsProps {
  quote: StockQuote;
}

function formatCompact(value: number | null, currency: string): string {
  if (value == null) return '—';
  if (Math.abs(value) < 1e6) return formatCurrency(value, currency);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: 'compact',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function KeyStatistics({ quote }: KeyStatisticsProps) {
  const fmt = (value: number | null) => formatCompact(value, quote.currency);
  const stats = [
    { label: 'Market Cap', value: fmt(quote.marketCap) },
    { label: 'P/E Ratio', value: quote.peRatio?.toFixed(2) ?? '—' },
    { label: 'EPS (TTM)', value: quote.eps?.toFixed(2) ?? '—' },
    { label: '52W High', value: fmt(quote.fiftyTwoWeekHigh) },
    { label: '52W Low', value: fmt(quote.fiftyTwoWeekLow) },
    { label: 'Volume', value: quote.volume?.toLocaleString() ?? '—' },
    { label: 'Avg Volume', value: quote.avgVolume?.toLocaleString() ?? '—' },
    { label: 'Beta', value: quote.beta?.toFixed(2) ?? '—' },
    { label: 'Open', value: fmt(quote.open) },
    { label: 'Prev Close', value: fmt(quote.previousClose) },
    { label: 'Day High', value: fmt(quote.dayHigh) },
    { label: 'Day Low', value: fmt(quote.dayLow) },
  ];

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">Key Statistics</h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
        {stats.map((s) => (
          <div key={s.label} className="flex justify-between">
            <span className="text-white/[0.5]">{s.label}</span>
            <span className="font-medium text-white/[0.9]">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
