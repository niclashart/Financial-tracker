'use client';

import { useState } from 'react';
import type { MarketSentimentOutput } from '@financeos/ai';

interface SentimentCardProps {
  holdings: { ticker: string; name?: string; shares: number; asset_type: string }[];
  locale?: string;
}

export function SentimentCard({ holdings, locale = 'en' }: SentimentCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MarketSentimentOutput | null>(null);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/market-sentiment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holdings }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to analyze');
      }

      const data: MarketSentimentOutput = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  const severityColors = {
    low: { bg: 'bg-teal-50', border: 'border-teal-200', text: 'text-teal-700' },
    medium: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' },
    high: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' },
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        {locale === 'de' ? 'Marktstimmung vs. Portfolio' : 'Market Sentiment vs. Portfolio'}
      </h3>

      <button
        onClick={handleAnalyze}
        disabled={loading || holdings.length === 0}
        className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {loading
          ? (locale === 'de' ? 'Analysiere...' : 'Analyzing...')
          : (locale === 'de' ? 'Stresstest starten' : 'Run Stress Analysis')}
      </button>

      {error && (
        <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</div>
      )}

      {result && (
        <div className={`mt-4 rounded-md border p-4 ${severityColors[result.severity].bg} ${severityColors[result.severity].border}`}>
          <div className="flex items-center gap-3">
            <div className="text-3xl font-bold text-slate-900">{result.stress_score}</div>
            <div>
              <span className={`text-sm font-semibold capitalize ${severityColors[result.severity].text}`}>
                {locale === 'de'
                  ? `${result.severity === 'low' ? 'Niedriges' : result.severity === 'medium' ? 'Mittleres' : 'Hohes'} Risiko`
                  : `${result.severity} stress`}
              </span>
              <p className="text-xs text-slate-600">{result.summary}</p>
            </div>
          </div>

          {Object.keys(result.sector_breakdown).length > 0 && (
            <div className="mt-3 space-y-1">
              <p className="text-xs font-medium text-slate-700">{locale === 'de' ? 'Sektoraufteilung:' : 'Sector Breakdown:'}</p>
              {Object.entries(result.sector_breakdown).map(([sector, data]) => (
                <div key={sector} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{sector} ({data.percentage.toFixed(0)}%)</span>
                  <span className="text-slate-500">{data.outlook}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
