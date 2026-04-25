import type { StockQuote } from '@financeos/core';

interface KeyStatisticsProps {
  quote: StockQuote;
}

function fmt(value: number | null): string {
  if (value === null || value === undefined) return '—';
  if (Math.abs(value) >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  return `$${value.toFixed(2)}`;
}

export function KeyStatistics({ quote }: KeyStatisticsProps) {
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
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Key Statistics</h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
        {stats.map((s) => (
          <div key={s.label} className="flex justify-between">
            <span className="text-slate-500">{s.label}</span>
            <span className="font-medium text-slate-900">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
