import { formatCurrency } from '@/lib/format';

interface PortfolioSummaryProps {
  totalValue: number;
  totalCost: number;
  dailyChange: number;
  dailyChangePercent: number;
  currency?: string;
  locale?: string;
}

export function PortfolioSummary({
  totalValue,
  totalCost,
  dailyChange,
  dailyChangePercent,
  currency = 'USD',
  locale = 'en',
}: PortfolioSummaryProps) {
  const totalPL = totalValue - totalCost;
  const plPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;
  const plColor = totalPL >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';
  const dailyColor = dailyChange >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';
  const plSign = totalPL >= 0 ? '+' : '';
  const dailySign = dailyChange >= 0 ? '+' : '';

  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        </span>{' '}
        <span className="font-mono text-xl font-extrabold tracking-tight text-white">
          {formatCurrency(totalValue, currency, locale)}
        </span>
      </div>
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'G/V' : 'P/L'}
        </span>{' '}
        <span className={`font-mono text-lg font-bold ${plColor}`}>
          {plSign}{formatCurrency(totalPL, currency, locale)}
          {totalCost > 0 && (
            <span className="ml-1 text-xs">({plSign}{plPercent.toFixed(1)}%)</span>
          )}
        </span>
      </div>
      <div>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/[0.35]">
          {locale === 'de' ? 'Täglich' : 'Today'}
        </span>{' '}
        <span className={`font-mono text-lg font-bold ${dailyColor}`}>
          {dailySign}{formatCurrency(dailyChange, currency, locale)}
          <span className="ml-1 text-xs">({dailySign}{dailyChangePercent.toFixed(2)}%)</span>
        </span>
      </div>
    </div>
  );
}
