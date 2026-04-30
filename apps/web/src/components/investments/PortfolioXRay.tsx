import type { CompanyProfile, InvestmentHolding, StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface PortfolioXRayProps {
  holdings: InvestmentHolding[];
  quotes: Record<string, StockQuote>;
  profiles: Record<string, CompanyProfile>;
  currency?: string;
  locale?: string;
}

interface ExposureRow {
  name: string;
  value: number;
  percent: number;
}

function holdingValue(holding: InvestmentHolding, quotes: Record<string, StockQuote>) {
  const price = quotes[holding.ticker]?.price ?? holding.current_price ?? holding.avg_cost_basis ?? 0;
  return Number(holding.shares) * Number(price);
}

function buildExposureRows(
  holdings: InvestmentHolding[],
  quotes: Record<string, StockQuote>,
  keyForHolding: (holding: InvestmentHolding) => string,
) {
  const totals = new Map<string, number>();
  let totalValue = 0;

  for (const holding of holdings) {
    const value = holdingValue(holding, quotes);
    if (value <= 0) continue;
    const key = keyForHolding(holding) || 'Unknown';
    totals.set(key, (totals.get(key) ?? 0) + value);
    totalValue += value;
  }

  return [...totals.entries()]
    .map(([name, value]) => ({
      name,
      value,
      percent: totalValue > 0 ? (value / totalValue) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

function ExposureList({
  title,
  rows,
  currency,
  locale,
}: {
  title: string;
  rows: ExposureRow[];
  currency: string;
  locale: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/[0.45]">{title}</h4>
      <div className="space-y-3">
        {rows.slice(0, 5).map((row) => (
          <div key={row.name}>
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="min-w-0 truncate font-medium text-white/[0.85]">{row.name}</span>
              <span className="shrink-0 font-mono text-white/[0.55]">{row.percent.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full rounded-full bg-[#DA5427]" style={{ width: `${Math.min(row.percent, 100)}%` }} />
            </div>
            <div className="mt-1 text-[11px] text-white/[0.35]">
              {formatCurrency(row.value, currency, locale)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PortfolioXRay({
  holdings,
  quotes,
  profiles,
  currency = 'USD',
  locale = 'en',
}: PortfolioXRayProps) {
  if (holdings.length === 0) return null;

  const sectors = buildExposureRows(
    holdings,
    quotes,
    (holding) => profiles[holding.ticker]?.sector ?? holding.asset_type.replace('_', ' '),
  );
  const countries = buildExposureRows(
    holdings,
    quotes,
    (holding) => profiles[holding.ticker]?.country ?? 'Unknown',
  );
  const currencies = buildExposureRows(
    holdings,
    quotes,
    (holding) => quotes[holding.ticker]?.currency ?? profiles[holding.ticker]?.currency ?? currency,
  );
  const positions = buildExposureRows(holdings, quotes, (holding) => holding.ticker);
  const topPosition = positions[0];
  const topThreeWeight = positions.slice(0, 3).reduce((sum, row) => sum + row.percent, 0);
  const knownProfileCount = holdings.filter((holding) => profiles[holding.ticker]).length;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Portfolio X-Ray' : 'Portfolio X-Ray'}
          </h3>
          <p className="mt-1 text-xs text-white/[0.45]">
            {locale === 'de'
              ? 'Exposures nach Branche, Land, Waehrung und Konzentration'
              : 'Exposure by sector, country, currency, and concentration'}
          </p>
        </div>
        <div className="text-xs text-white/[0.45]">
          {knownProfileCount}/{holdings.length} {locale === 'de' ? 'Profile erkannt' : 'profiles mapped'}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
            {locale === 'de' ? 'Top Position' : 'Top Holding'}
          </div>
          <div className="mt-2 font-mono text-base font-bold text-white/[0.9]">
            {topPosition ? `${topPosition.name} ${topPosition.percent.toFixed(1)}%` : '-'}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
            {locale === 'de' ? 'Top 3 Gewicht' : 'Top 3 Weight'}
          </div>
          <div className={`mt-2 font-mono text-base font-bold ${topThreeWeight >= 50 ? 'text-[#f59e0b]' : 'text-[#4ADE80]'}`}>
            {topThreeWeight.toFixed(1)}%
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
            {locale === 'de' ? 'Diversifikation' : 'Diversification'}
          </div>
          <div className={`mt-2 font-mono text-base font-bold ${sectors.length >= 5 ? 'text-[#4ADE80]' : 'text-[#f59e0b]'}`}>
            {sectors.length} {locale === 'de' ? 'Bereiche' : 'areas'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <ExposureList title={locale === 'de' ? 'Branchen' : 'Sectors'} rows={sectors} currency={currency} locale={locale} />
        <ExposureList title={locale === 'de' ? 'Laender' : 'Countries'} rows={countries} currency={currency} locale={locale} />
        <ExposureList title={locale === 'de' ? 'Waehrungen' : 'Currencies'} rows={currencies} currency={currency} locale={locale} />
      </div>
    </div>
  );
}
