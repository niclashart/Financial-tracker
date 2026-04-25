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

const severityStyles: Record<InsightSeverity, { bg: string; border: string; icon: string }> = {
  info: { bg: 'bg-teal-50', border: 'border-l-teal-500', icon: '✅' },
  warning: { bg: 'bg-amber-50', border: 'border-l-amber-500', icon: '⚠️' },
  critical: { bg: 'bg-red-50', border: 'border-l-red-500', icon: '🔴' },
};

export function InsightsPanel({ insights, locale = 'en' }: InsightsPanelProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-slate-900">AI Insights</h3>
      {insights.length === 0 ? (
        <p className="text-sm text-slate-400">
          {locale === 'de'
            ? 'Noch keine Insights. Füge Daten hinzu, um personalisierte Empfehlungen zu erhalten.'
            : 'No insights yet. Add some data to get personalized recommendations.'}
        </p>
      ) : (
        <div className="space-y-3">
          {insights.slice(0, 5).map((insight) => {
            const style = severityStyles[insight.severity];
            return (
              <div
                key={insight.id}
                className={`rounded-md border-l-3 p-3 ${style.bg} ${style.border}`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-sm">{style.icon}</span>
                  <div>
                    <p className="text-xs font-medium capitalize text-slate-700">{insight.type}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{insight.insight_text}</p>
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
