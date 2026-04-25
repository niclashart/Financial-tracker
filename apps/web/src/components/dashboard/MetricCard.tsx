interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  accentColor: 'teal' | 'amber' | 'red' | 'purple';
}

const accentColors = {
  teal: 'border-l-teal-500',
  amber: 'border-l-amber-500',
  red: 'border-l-red-500',
  purple: 'border-l-purple-500',
};

const trendColors = {
  teal: 'text-teal-600',
  amber: 'text-amber-600',
  red: 'text-red-600',
  purple: 'text-purple-600',
};

export function MetricCard({ title, value, subtitle, trend, accentColor }: MetricCardProps) {
  return (
    <div className={`rounded-lg border border-slate-200 bg-white p-5 border-l-4 ${accentColors[accentColor]}`}>
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {trend && (
        <p className={`mt-1 text-xs font-medium ${trendColors[accentColor]}`}>{trend}</p>
      )}
      {subtitle && (
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      )}
    </div>
  );
}
