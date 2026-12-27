'use client';

import { useState, useEffect } from 'react';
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
      setError(
        locale === 'de'
          ? 'Analyse fehlgeschlagen. Bitte versuche es später erneut.'
          : err instanceof Error ? err.message : 'Something went wrong',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (holdings.length > 0 && !result && !loading) {
      handleAnalyze();
    }
  }, [holdings.length > 0]);

  const severityColors = {
    low: { bg: 'bg-[#4ADE80]/10', border: 'border-[#4ADE80]/20', text: 'text-[#4ADE80]' },
    medium: { bg: 'bg-[#f59e0b]/10', border: 'border-[#f59e0b]/20', text: 'text-[#f59e0b]' },
    high: { bg: 'bg-[#ef4444]/10', border: 'border-[#ef4444]/20', text: 'text-[#ef4444]' },
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">
        {locale === 'de' ? 'Marktstimmung vs. Portfolio' : 'Market Sentiment vs. Portfolio'}
      </h3>

      <button
        onClick={handleAnalyze}
        disabled={loading || holdings.length === 0}
        className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] disabled:opacity-50 text-sm px-4 py-2"
      >
        {loading
          ? (locale === 'de' ? 'Analysiere...' : 'Analyzing...')
          : (locale === 'de' ? 'Stresstest starten' : 'Run Stress Analysis')}
      </button>

      {error && (
        <div className="mt-3 rounded-md bg-[#ef4444]/10 p-2 text-xs text-[#ef4444]">{error}</div>
      )}

      {result && (
        <div className={`mt-4 rounded-md border p-4 ${severityColors[result.severity].bg} ${severityColors[result.severity].border}`}>
          <div className="flex items-center gap-3">
            <div className="text-3xl font-bold text-white/[0.9]">{result.stress_score}</div>
            <div>
              <span className={`text-sm font-semibold capitalize ${severityColors[result.severity].text}`}>
                {locale === 'de'
                  ? `${result.severity === 'low' ? 'Niedriges' : result.severity === 'medium' ? 'Mittleres' : 'Hohes'} Risiko`
                  : `${result.severity} stress`}
              </span>
              <p className="text-xs text-white/[0.6]">{result.summary}</p>
            </div>
          </div>

          {Object.keys(result.sector_breakdown).length > 0 && (
            <div className="mt-3 space-y-1">
              <p className="text-xs font-medium text-white/[0.7]">{locale === 'de' ? 'Sektoraufteilung:' : 'Sector Breakdown:'}</p>
              {Object.entries(result.sector_breakdown).map(([sector, data]) => (
                <div key={sector} className="flex items-center justify-between text-xs">
                  <span className="text-white/[0.6]">{sector} ({data.percentage.toFixed(0)}%)</span>
                  <span className="text-white/[0.5]">{data.outlook}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
