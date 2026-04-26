'use client';

import { useState, useEffect } from 'react';
import type { FearGreedOutput } from '@financeos/ai';

interface FearGreedCardProps {
  locale?: string;
}

function getGaugeColor(value: number): string {
  if (value <= 25) return '#ef4444';
  if (value <= 45) return '#f59e0b';
  if (value <= 55) return '#eab308';
  if (value <= 75) return '#84cc16';
  return '#22c55e';
}

function getGaugeGradient(value: number): string {
  const color = getGaugeColor(value);
  return `drop-shadow(0 0 8px ${color}40)`;
}

const signalColor: Record<string, string> = {
  Fear: 'text-[#ef4444]',
  Neutral: 'text-[#eab308]',
  Greed: 'text-[#22c55e]',
};

export function FearGreedCard({ locale = 'en' }: FearGreedCardProps) {
  const [data, setData] = useState<FearGreedOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleAnalyze() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/fear-greed', { method: 'POST' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch');
      }
      const json: FearGreedOutput = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!data && !loading) {
      handleAnalyze();
    }
  }, []);

  const rotation = data ? (data.value / 100) * 180 - 90 : 0;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">
        Fear & Greed Index
      </h3>

      <button
        onClick={handleAnalyze}
        disabled={loading}
        className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] disabled:opacity-50 text-sm px-4 py-2"
      >
        {loading
          ? (locale === 'de' ? 'Analysiere...' : 'Analyzing...')
          : (locale === 'de' ? 'Marktanalyse starten' : 'Analyze Market')}
      </button>

      {error && (
        <div className="mt-3 rounded-md bg-[#ef4444]/10 p-2 text-xs text-[#ef4444]">{error}</div>
      )}

      {data && (
        <div className="mt-4">
          {/* Gauge */}
          <div className="flex flex-col items-center">
            <div className="relative mb-2" style={{ filter: getGaugeGradient(data.value) }}>
              <svg width="200" height="110" viewBox="0 0 200 110">
                <path
                  d="M 20 100 A 80 80 0 0 1 180 100"
                  fill="none"
                  stroke="rgba(255,255,255,0.1)"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path d="M 20 100 A 80 80 0 0 1 52 35" fill="none" stroke="#ef4444" strokeWidth="12" strokeLinecap="round" opacity="0.7" />
                <path d="M 56 32 A 80 80 0 0 1 100 20" fill="none" stroke="#f59e0b" strokeWidth="12" strokeLinecap="round" opacity="0.7" />
                <path d="M 108 20 A 80 80 0 0 1 148 33" fill="none" stroke="#84cc16" strokeWidth="12" strokeLinecap="round" opacity="0.7" />
                <path d="M 152 36 A 80 80 0 0 1 180 100" fill="none" stroke="#22c55e" strokeWidth="12" strokeLinecap="round" opacity="0.7" />
                <line
                  x1="100" y1="100" x2="100" y2="30"
                  stroke={getGaugeColor(data.value)}
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform={`rotate(${rotation}, 100, 100)`}
                  style={{ transition: 'transform 1s ease-out' }}
                />
                <circle cx="100" cy="100" r="5" fill={getGaugeColor(data.value)} />
              </svg>
            </div>

            <div className="text-center">
              <span className="text-4xl font-bold text-white/[0.9]">{data.value}</span>
              <p className="mt-1 text-sm font-medium" style={{ color: getGaugeColor(data.value) }}>
                {data.label}
              </p>
            </div>

            <div className="mt-3 flex w-full max-w-[200px] justify-between text-[10px] text-white/[0.4]">
              <span>{locale === 'de' ? 'Extreme Angst' : 'Extreme Fear'}</span>
              <span>{locale === 'de' ? 'Extreme Gier' : 'Extreme Greed'}</span>
            </div>
          </div>

          {data.summary && (
            <p className="mt-3 text-xs text-white/[0.6] leading-relaxed">{data.summary}</p>
          )}

          {data.factors && data.factors.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <p className="text-xs font-medium text-white/[0.7]">
                {locale === 'de' ? 'Einflussfaktoren:' : 'Key Factors:'}
              </p>
              {data.factors.map((f) => (
                <div key={f.name} className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-white/[0.6]">{f.name}</span>
                    {f.detail && <span className="ml-1 text-white/[0.4]">— {f.detail}</span>}
                  </div>
                  <span className={`shrink-0 font-medium ${signalColor[f.signal] ?? 'text-white/[0.5]'}`}>
                    {f.signal === 'Fear' ? (locale === 'de' ? 'Angst' : 'Fear')
                      : f.signal === 'Greed' ? (locale === 'de' ? 'Gier' : 'Greed')
                      : (locale === 'de' ? 'Neutral' : 'Neutral')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
