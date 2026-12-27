import type { InsightSeverity } from '@financeos/core';

interface Insight {
  id: string;
  insight_text: string;
  type: string;
  severity: InsightSeverity;
  created_at: string;
}

interface InsightsPanelProps {
  insights: Insight[];
  locale?: string;
}

const severityStyles: Record<InsightSeverity, { bg: string; text: string; icon: string }> = {
  info: { bg: 'bg-[#4ADE80]/20', text: 'text-[#4ADE80]', icon: '✅' },
  warning: { bg: 'bg-[#f59e0b]/20', text: 'text-[#f59e0b]', icon: '⚠️' },
  critical: { bg: 'bg-[#ef4444]/20', text: 'text-[#ef4444]', icon: '🔴' },
};

const GERMAN_TYPES: Record<string, string> = {
  cashflow: 'Cashflow',
  income: 'Einnahmen',
  budget: 'Budget',
  recurring: 'Wiederkehrend',
  goals: 'Sparziele',
  investment: 'Investments',
  spending: 'Ausgaben',
  risk: 'Risiko',
  insurance: 'Versicherungen',
  general: 'Allgemein',
};

export function InsightsPanel({ insights, locale = 'en' }: InsightsPanelProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-4 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'KI-Hinweise' : 'AI Insights'}</p>
      {insights.length === 0 ? (
        <p className="text-sm text-white/[0.35]">
          {locale === 'de'
            ? 'Noch keine Hinweise. Füge Daten hinzu, um personalisierte Empfehlungen zu erhalten.'
            : 'No insights yet. Add some data to get personalized recommendations.'}
        </p>
      ) : (
        <div className="space-y-3">
          {insights.slice(0, 5).map((insight) => {
            const style = severityStyles[insight.severity];
            return (
              <div
                key={insight.id}
                className={`rounded-md border border-white/[0.04] p-3 ${style.bg}`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-sm">{style.icon}</span>
                  <div>
                    <p className={`text-xs font-medium capitalize ${style.text}`}>{locale === 'de' ? GERMAN_TYPES[insight.type] ?? insight.type : insight.type}</p>
                    <p className="mt-0.5 text-xs text-white/[0.6]">{insight.insight_text}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
