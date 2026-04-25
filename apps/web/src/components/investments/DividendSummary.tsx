import { formatCurrency } from '@/lib/format';

interface DividendSummaryProps {
  totalAnnualIncome: number;
  avgYield: number;
  nextExDate: string | null;
  currency?: string;
  locale?: string;
}

function MetricCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{label}</p>
      <p className={`mt-1 font-mono text-[28px] font-extrabold tracking-tight ${color ?? 'text-white'}`}>{value}</p>
    </div>
  );
}

export function DividendSummary({ totalAnnualIncome, avgYield, nextExDate, currency = 'USD', locale = 'en' }: DividendSummaryProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <MetricCard
        label={locale === 'de' ? 'Jahresdividende' : 'Annual Dividend Income'}
        value={formatCurrency(totalAnnualIncome, currency, locale)}
        color="text-[#4ADE80]"
      />
      <MetricCard
        label={locale === 'de' ? 'Durchschn. Rendite' : 'Avg Yield'}
        value={`${avgYield.toFixed(2)}%`}
      />
      <MetricCard
        label={locale === 'de' ? 'Nächster Ex-Tag' : 'Next Ex-Div Date'}
        value={nextExDate ?? (locale === 'de' ? 'Keine bekannt' : 'None upcoming')}
      />
    </div>
  );
}