import type { CompanyProfile, InvestmentHolding, StockQuote } from '@financeos/core';
import { formatCurrency } from '@/lib/format';
import { assetTypeLabel } from '@/lib/asset-type-label';

interface PortfolioXRayProps {
  holdings: InvestmentHolding[];
  quotes: Record<string, StockQuote>;
  /** Trading currency per ticker; `quotes` are already converted. */
  nativeCurrencies: Record<string, string>;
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
    const key = keyForHolding(holding) || '-';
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
      {rows.length === 0 ? (
        <p className="text-xs text-white/[0.35]">
          {locale === 'de' ? 'Keine verwertbaren Daten.' : 'No usable data.'}
        </p>
      ) : (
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
      )}
    </div>
  );
}

function ConcentrationPanel({
  positions,
  currency,
  locale,
}: {
  positions: ExposureRow[];
  currency: string;
  locale: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-white/[0.45]">
        {locale === 'de' ? 'Top Positionen' : 'Top Positions'}
      </h4>
      <div className="space-y-3">
        {positions.slice(0, 6).map((position, index) => (
          <div key={position.name} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 text-xs">
            <span className="font-mono text-[11px] text-white/[0.3]">{String(index + 1).padStart(2, '0')}</span>
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-medium text-white/[0.85]">{position.name}</span>
                <span className="shrink-0 font-mono text-white/[0.55]">{position.percent.toFixed(1)}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#4ADE80]" style={{ width: `${Math.min(position.percent, 100)}%` }} />
              </div>
            </div>
            <span className="hidden shrink-0 font-mono text-[11px] text-white/[0.35] sm:inline">
              {formatCurrency(position.value, currency, locale)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PortfolioXRay({
  holdings,
  quotes,
  nativeCurrencies,
  profiles,
  currency = 'USD',
  locale = 'en',
}: PortfolioXRayProps) {
  if (holdings.length === 0) return null;

  const sectors = buildExposureRows(
    holdings,
    quotes,
    (holding) => profiles[holding.ticker]?.sector ?? assetTypeLabel(holding.asset_type, locale),
  );
  const countries = buildExposureRows(
    holdings,
    quotes,
    (holding) => profiles[holding.ticker]?.country ?? (locale === 'de' ? 'Unbekannt' : 'Unknown'),
  );
  const currencies = buildExposureRows(
    holdings,
    quotes,
    (holding) => nativeCurrencies[holding.ticker] ?? profiles[holding.ticker]?.currency ?? currency,
  );
  const positions = buildExposureRows(holdings, quotes, (holding) => holding.ticker);
  const topPosition = positions[0];
  const topThreeWeight = positions.slice(0, 3).reduce((sum, row) => sum + row.percent, 0);
  const knownProfileCount = holdings.filter((holding) => profiles[holding.ticker]).length;
  const profileCoverage = holdings.length > 0 ? (knownProfileCount / holdings.length) * 100 : 0;
  const concentrationIndex = positions.reduce((sum, row) => sum + row.percent ** 2, 0);
  const concentrationRisk = topThreeWeight >= 60 || (topPosition?.percent ?? 0) >= 35
    ? 'high'
    : topThreeWeight >= 40 || concentrationIndex >= 1800
      ? 'medium'
      : 'low';
  const concentrationLabel = concentrationRisk === 'high'
    ? (locale === 'de' ? 'Hoch' : 'High')
    : concentrationRisk === 'medium'
      ? (locale === 'de' ? 'Mittel' : 'Medium')
      : (locale === 'de' ? 'Niedrig' : 'Low');
  const concentrationColor = concentrationRisk === 'high'
    ? 'text-[#ef4444]'
    : concentrationRisk === 'medium'
      ? 'text-[#f59e0b]'
      : 'text-[#4ADE80]';
  const dataQualityColor = profileCoverage >= 80
    ? 'text-[#4ADE80]'
    : profileCoverage >= 50
      ? 'text-[#f59e0b]'
      : 'text-[#ef4444]';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Portfolio-Analyse' : 'Portfolio X-Ray'}
          </h3>
          <p className="mt-1 text-xs text-white/[0.45]">
            {locale === 'de'
              ? 'Exposures nach Branche, Land, Währung und Konzentration'
              : 'Exposure by sector, country, currency, and concentration'}
          </p>
        </div>
        <div className="text-xs text-white/[0.45]">
          {knownProfileCount}/{holdings.length} {locale === 'de' ? 'Profile erkannt' : 'profiles mapped'}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
            {locale === 'de' ? 'Konzentration' : 'Concentration'}
          </div>
          <div className={`mt-2 font-mono text-base font-bold ${concentrationColor}`}>
            {concentrationLabel}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3">
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
            {locale === 'de' ? 'Datenabdeckung' : 'Data Coverage'}
          </div>
          <div className={`mt-2 font-mono text-base font-bold ${dataQualityColor}`}>
            {profileCoverage.toFixed(0)}%
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-black/[0.14] p-3 sm:col-span-2 xl:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.16em] text-white/[0.35]">
            <span>{locale === 'de' ? 'Diversifikation' : 'Diversification'}</span>
            <span className="font-mono tracking-normal text-white/[0.55]">
              {sectors.length} {locale === 'de' ? 'Bereiche' : 'areas'} · {countries.length} {locale === 'de' ? 'Länder' : 'countries'}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr]">
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-white/[0.45]">
                <span>{locale === 'de' ? 'Sektoren' : 'Sectors'}</span>
                <span>{Math.min(sectors.length, 8)}/8</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#4ADE80]" style={{ width: `${Math.min(sectors.length / 8 * 100, 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-white/[0.45]">
                <span>{locale === 'de' ? 'Länder' : 'Countries'}</span>
                <span>{Math.min(countries.length, 6)}/6</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#4ADE80]" style={{ width: `${Math.min(countries.length / 6 * 100, 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-white/[0.45]">
                <span>{locale === 'de' ? 'Top 3 Streuung' : 'Top 3 Spread'}</span>
                <span>{(100 - Math.min(topThreeWeight, 100)).toFixed(0)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-[#DA5427]" style={{ width: `${100 - Math.min(topThreeWeight, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3">
        <ConcentrationPanel positions={positions} currency={currency} locale={locale} />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <ExposureList title={locale === 'de' ? 'Branchen' : 'Sectors'} rows={sectors} currency={currency} locale={locale} />
        <ExposureList title={locale === 'de' ? 'Länder' : 'Countries'} rows={countries} currency={currency} locale={locale} />
        <ExposureList title={locale === 'de' ? 'Währungen' : 'Currencies'} rows={currencies} currency={currency} locale={locale} />
      </div>
    </div>
  );
}
