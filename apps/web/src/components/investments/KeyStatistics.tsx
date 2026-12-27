import type { StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface KeyStatisticsProps {
  quote: StockQuote;
  locale?: string;
}

function formatCompact(value: number | null, currency: string, locale: string): string {
  if (value == null) return '-';
  if (Math.abs(value) < 1e6) return formatCurrency(value, currency, locale);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: 'compact',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function KeyStatistics({ quote, locale = 'en' }: KeyStatisticsProps) {
  const label = (de: string, en: string) => (locale === 'de' ? de : en);
  const fmt = (value: number | null) => formatCompact(value, quote.currency, locale);
  const stats = [
    { label: label('Marktkapitalisierung', 'Market Cap'), value: fmt(quote.marketCap) },
    { label: label('KGV', 'P/E Ratio'), value: quote.peRatio?.toFixed(2) ?? '-' },
    { label: label('Gewinn je Aktie', 'EPS (TTM)'), value: quote.eps?.toFixed(2) ?? '-' },
    { label: label('52W-Hoch', '52W High'), value: fmt(quote.fiftyTwoWeekHigh) },
    { label: label('52W-Tief', '52W Low'), value: fmt(quote.fiftyTwoWeekLow) },
    { label: label('Volumen', 'Volume'), value: quote.volume?.toLocaleString(locale) ?? '-' },
    { label: label('Ø Volumen', 'Avg Volume'), value: quote.avgVolume?.toLocaleString(locale) ?? '-' },
    { label: 'Beta', value: quote.beta?.toFixed(2) ?? '-' },
    { label: label('Eröffnung', 'Open'), value: fmt(quote.open) },
    { label: label('Vortagesschluss', 'Prev Close'), value: fmt(quote.previousClose) },
    { label: label('Tageshoch', 'Day High'), value: fmt(quote.dayHigh) },
    { label: label('Tagestief', 'Day Low'), value: fmt(quote.dayLow) },
  ];

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Kennzahlen' : 'Key Statistics'}</h3>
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
