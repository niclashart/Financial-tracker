import { formatCurrency } from '@/lib/format';

interface PortfolioSummaryProps {
  totalValue: number;
  totalCost: number;
  dailyChange: number;
  dailyChangePercent: number;
  currency?: string;
  locale?: string;
}

function MetricCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${color ?? 'text-slate-900'}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export function PortfolioSummary({ totalValue, totalCost, dailyChange, dailyChangePercent, currency = 'USD', locale = 'en' }: PortfolioSummaryProps) {
  const totalPL = totalValue - totalCost;
  const plPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;
  const plColor = totalPL >= 0 ? 'text-emerald-600' : 'text-red-600';
  const dailyColor = dailyChange >= 0 ? 'text-emerald-600' : 'text-red-600';

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricCard
        label={locale === 'de' ? 'Portfoliowert' : 'Portfolio Value'}
        value={formatCurrency(totalValue, currency, locale)}
      />
      <MetricCard
        label={locale === 'de' ? 'Gesamtgewinn/-verlust' : 'Total Gain/Loss'}
        value={`${totalPL >= 0 ? '+' : ''}${formatCurrency(totalPL, currency, locale)}`}
        sub={totalCost > 0 ? `${plPercent >= 0 ? '+' : ''}${plPercent.toFixed(1)}%` : undefined}
        color={plColor}
      />
      <MetricCard
        label={locale === 'de' ? 'Tägliche Änderung' : 'Daily Change'}
        value={`${dailyChange >= 0 ? '+' : ''}${formatCurrency(dailyChange, currency, locale)}`}
        sub={`${dailyChangePercent >= 0 ? '+' : ''}${dailyChangePercent.toFixed(2)}%`}
        color={dailyColor}
      />
    </div>
  );
}
