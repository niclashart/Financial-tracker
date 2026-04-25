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
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{label}</p>
      <p className={`mt-1 font-mono text-[28px] font-extrabold tracking-tight ${color ?? 'text-white'}`}>{value}</p>
      {sub && <p className="mt-0.5 text-sm text-white/[0.6]">{sub}</p>}
    </div>
  );
}

export function PortfolioSummary({ totalValue, totalCost, dailyChange, dailyChangePercent, currency = 'USD', locale = 'en' }: PortfolioSummaryProps) {
  const totalPL = totalValue - totalCost;
  const plPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;
  const plColor = totalPL >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';
  const dailyColor = dailyChange >= 0 ? 'text-[#4ADE80]' : 'text-[#ef4444]';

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
