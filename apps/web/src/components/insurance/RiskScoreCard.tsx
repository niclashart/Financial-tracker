import type { RiskLevel } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface RiskScoreCardProps {
  score: number;
  level: RiskLevel;
  runwayMonths: number;
  coverageGap: number;
  breakdown: {
    runway: number;
    coverage: number;
    diversification: number;
    debtRatio: number;
  };
  currency?: string;
  locale?: string;
}

const levelColors: Record<RiskLevel, { bg: string; text: string; ring: string }> = {
  healthy: { bg: 'bg-teal-500', text: 'text-teal-700', ring: 'ring-teal-500' },
  moderate: { bg: 'bg-amber-500', text: 'text-amber-700', ring: 'ring-amber-500' },
  warning: { bg: 'bg-orange-500', text: 'text-orange-700', ring: 'ring-orange-500' },
  critical: { bg: 'bg-red-500', text: 'text-red-700', ring: 'ring-red-500' },
};

export function RiskScoreCard({ score, level, runwayMonths, coverageGap, breakdown, currency = 'USD', locale = 'en' }: RiskScoreCardProps) {
  const colors = levelColors[level];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-slate-900">
        {locale === 'de' ? 'Finanzielles Risikoprofil' : 'Financial Risk Score'}
      </h3>

      <div className="flex items-center gap-4">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.5" fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray={`${score} ${100 - score}`}
              strokeLinecap="round"
              className={colors.text}
            />
          </svg>
          <span className={`absolute text-xl font-bold ${colors.text}`}>{score}</span>
        </div>
        <div>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${colors.text} bg-opacity-10`}>
            {level}
          </span>
          <p className="mt-1 text-xs text-slate-500">
            {locale === 'de' ? 'Laufzeit' : 'Runway'}: {runwayMonths === Infinity ? '∞' : `${runwayMonths.toFixed(1)} ${locale === 'de' ? 'Monate' : 'months'}`}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {locale === 'de' ? 'Deckungslücke' : 'Coverage gap'}: {coverageGap > 0 ? `-${formatCurrency(coverageGap, currency, locale)}` : (locale === 'de' ? 'Ausreichend' : 'Adequate')}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {[
          { label: locale === 'de' ? 'Laufzeit' : 'Runway', value: breakdown.runway, max: 40 },
          { label: locale === 'de' ? 'Deckung' : 'Coverage', value: breakdown.coverage, max: 30 },
          { label: locale === 'de' ? 'Diversifikation' : 'Diversification', value: breakdown.diversification, max: 20 },
          { label: locale === 'de' ? 'Schuldenquote' : 'Debt Ratio', value: breakdown.debtRatio, max: 10 },
        ].map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">{item.label}</span>
              <span className="font-medium text-slate-700">{item.value}/{item.max}</span>
            </div>
            <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-100">
              <div
                className={`h-1.5 rounded-full ${colors.bg}`}
                style={{ width: `${(item.value / item.max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
