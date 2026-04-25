interface PortfolioSummaryProps {
  totalValue: number;
  totalCost: number;
  dailyChange: number;
  dailyChangePercent: number;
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

export function PortfolioSummary({ totalValue, totalCost, dailyChange, dailyChangePercent }: PortfolioSummaryProps) {
  const totalPL = totalValue - totalCost;
  const plPercent = totalCost > 0 ? (totalPL / totalCost) * 100 : 0;
  const plColor = totalPL >= 0 ? 'text-emerald-600' : 'text-red-600';
  const dailyColor = dailyChange >= 0 ? 'text-emerald-600' : 'text-red-600';

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricCard
        label="Portfolio Value"
        value={`$${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
      />
      <MetricCard
        label="Total Gain/Loss"
        value={`${totalPL >= 0 ? '+' : ''}$${totalPL.toFixed(2)}`}
        sub={totalCost > 0 ? `${plPercent >= 0 ? '+' : ''}${plPercent.toFixed(1)}%` : undefined}
        color={plColor}
      />
      <MetricCard
        label="Daily Change"
        value={`${dailyChange >= 0 ? '+' : ''}$${dailyChange.toFixed(2)}`}
        sub={`${dailyChangePercent >= 0 ? '+' : ''}${dailyChangePercent.toFixed(2)}%`}
        color={dailyColor}
      />
    </div>
  );
}
