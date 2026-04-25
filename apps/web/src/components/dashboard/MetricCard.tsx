interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'neutral';
}

export function MetricCard({ title, value, subtitle, trend, trendDirection = 'neutral' }: MetricCardProps) {
  const trendColor = trendDirection === 'up'
    ? 'text-[#4ADE80]'
    : trendDirection === 'down'
      ? 'text-[#ef4444]'
      : 'text-white/[0.35]';

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14] hover:bg-white/[0.06]">
      <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{title}</p>
      <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-white">{value}</p>
      {trend && (
        <p className={`mt-2 text-[11px] font-medium ${trendColor}`}>{trend}</p>
      )}
      {subtitle && (
        <p className="mt-1 text-[11px] text-white/[0.35]">{subtitle}</p>
      )}
    </div>
  );
}
