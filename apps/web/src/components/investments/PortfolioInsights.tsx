import type { InvestmentHolding, StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface PortfolioInsightsProps {
  holdings: InvestmentHolding[];
  quotes: Record<string, StockQuote>;
  currency?: string;
  locale?: string;
}

interface Insight {
  label: string;
  value: string;
  detail: string;
  tone: 'good' | 'warning' | 'neutral';
}

function holdingPrice(holding: InvestmentHolding, quotes: Record<string, StockQuote>) {
  return quotes[holding.ticker]?.price ?? holding.current_price ?? holding.avg_cost_basis ?? 0;
}

function formatPercent(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;
}

function formatDailyMove(value: number) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;
}

export function PortfolioInsights({
  holdings,
  quotes,
  currency = 'USD',
  locale = 'en',
}: PortfolioInsightsProps) {
  if (holdings.length === 0) return null;

  const valuedHoldings = holdings
    .map((holding) => {
      const price = holdingPrice(holding, quotes);
      const value = Number(holding.shares) * price;
      const cost = Number(holding.shares) * (Number(holding.avg_cost_basis) || 0);
      const gain = holding.avg_cost_basis && cost > 0 ? value - cost : null;
      const gainPercent = gain !== null ? (gain / cost) * 100 : null;

      return {
        holding,
        price,
        value,
        cost,
        gain,
        gainPercent,
      };
    })
    .filter((item) => item.value > 0);

  const totalValue = valuedHoldings.reduce((sum, item) => sum + item.value, 0);
  if (totalValue <= 0) return null;

  const sortedByValue = [...valuedHoldings].sort((a, b) => b.value - a.value);
  const largest = sortedByValue[0];
  const largestWeight = largest ? (largest.value / totalValue) * 100 : 0;
  const holdingsWithCost = valuedHoldings.filter((item) => item.gainPercent !== null);
  const best = [...holdingsWithCost].sort((a, b) => (b.gainPercent ?? 0) - (a.gainPercent ?? 0))[0];
  const worst = [...holdingsWithCost].sort((a, b) => (a.gainPercent ?? 0) - (b.gainPercent ?? 0))[0];
  const holdingsWithDailyQuotes = valuedHoldings
    .map((item) => ({ ...item, quote: quotes[item.holding.ticker] }))
    .filter((item) => item.quote);
  const dailyBest = [...holdingsWithDailyQuotes].sort((a, b) => b.quote.changePercent - a.quote.changePercent)[0];
  const dailyWorst = [...holdingsWithDailyQuotes].sort((a, b) => a.quote.changePercent - b.quote.changePercent)[0];
  const missingCostBasis = holdings.filter((holding) => !holding.avg_cost_basis || Number(holding.avg_cost_basis) <= 0).length;
  const missingLiveQuotes = holdings.filter((holding) => !quotes[holding.ticker]).length;
  const dividendNames = ['dividend', 'yield', 'income'];
  const dividendCandidates = holdings.filter((holding) => {
    const name = `${holding.ticker} ${holding.name ?? ''}`.toLowerCase();
    return dividendNames.some((term) => name.includes(term));
  }).length;

  const insights: Insight[] = [
    {
      label: locale === 'de' ? 'Groesste Position' : 'Largest Position',
      value: largest ? `${largest.holding.ticker} ${largestWeight.toFixed(1)}%` : '—',
      detail: largest
        ? formatCurrency(largest.value, currency, locale)
        : locale === 'de'
          ? 'Kein Wert verfuegbar'
          : 'No value available',
      tone: largestWeight >= 25 ? 'warning' : 'neutral',
    },
    {
      label: locale === 'de' ? 'Tagesbester' : 'Daily Best',
      value: dailyBest
        ? `${dailyBest.holding.ticker} ${formatPercent(dailyBest.quote.changePercent)}`
        : '-',
      detail: dailyBest
        ? formatDailyMove(dailyBest.quote.change)
        : locale === 'de'
          ? 'Kein Tageskurs'
          : 'No daily quote',
      tone: dailyBest && dailyBest.quote.changePercent >= 0 ? 'good' : 'neutral',
    },
    {
      label: locale === 'de' ? 'Tagesschwaechster' : 'Daily Worst',
      value: dailyWorst
        ? `${dailyWorst.holding.ticker} ${formatPercent(dailyWorst.quote.changePercent)}`
        : '-',
      detail: dailyWorst
        ? formatDailyMove(dailyWorst.quote.change)
        : locale === 'de'
          ? 'Kein Tageskurs'
          : 'No daily quote',
      tone: dailyWorst && dailyWorst.quote.changePercent < 0 ? 'warning' : 'neutral',
    },
    {
      label: locale === 'de' ? 'Bester Performer' : 'Best Performer',
      value: best?.gainPercent != null ? `${best.holding.ticker} ${formatPercent(best.gainPercent)}` : '-',
      detail: best?.gain != null
        ? formatCurrency(best.gain, currency, locale)
        : locale === 'de'
          ? 'Kostendaten fehlen'
          : 'Cost basis missing',
      tone: best?.gain != null && best.gain >= 0 ? 'good' : 'neutral',
    },
    {
      label: locale === 'de' ? 'Schwaechster Performer' : 'Weakest Performer',
      value: worst?.gainPercent != null ? `${worst.holding.ticker} ${formatPercent(worst.gainPercent)}` : '-',
      detail: worst?.gain != null
        ? formatCurrency(worst.gain, currency, locale)
        : locale === 'de'
          ? 'Kostendaten fehlen'
          : 'Cost basis missing',
      tone: worst?.gain != null && worst.gain < 0 ? 'warning' : 'neutral',
    },
    {
      label: locale === 'de' ? 'Datenqualität' : 'Data Quality',
      value: missingCostBasis === 0 && missingLiveQuotes === 0
        ? locale === 'de' ? 'Vollstaendig' : 'Complete'
        : `${missingCostBasis + missingLiveQuotes} ${locale === 'de' ? 'Luecken' : 'gaps'}`,
      detail: locale === 'de'
        ? `${missingCostBasis} ohne Kostenbasis, ${missingLiveQuotes} ohne Kurs`
        : `${missingCostBasis} missing cost basis, ${missingLiveQuotes} missing quotes`,
      tone: missingCostBasis + missingLiveQuotes > 0 ? 'warning' : 'good',
    },
  ];

  const toneClass: Record<Insight['tone'], string> = {
    good: 'text-[#4ADE80]',
    warning: 'text-[#f59e0b]',
    neutral: 'text-white/[0.9]',
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Portfolio Insights' : 'Portfolio Insights'}
        </h3>
        <div className="text-xs text-white/[0.45]">
          {locale === 'de'
            ? `${holdings.length} Positionen, ${dividendCandidates} Einkommens-Kandidaten`
            : `${holdings.length} holdings, ${dividendCandidates} income candidates`}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {insights.map((insight) => (
          <div key={insight.label} className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3">
            <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
              {insight.label}
            </div>
            <div className={`mt-2 font-mono text-base font-bold ${toneClass[insight.tone]}`}>
              {insight.value}
            </div>
            <div className="mt-1 text-xs text-white/[0.5]">{insight.detail}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
