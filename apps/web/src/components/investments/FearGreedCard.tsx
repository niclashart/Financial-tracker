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
  return `drop-shadow(0 0 10px ${color}33)`;
}

function getGaugePoint(value: number, radius: number) {
  const angle = Math.PI - (value / 100) * Math.PI;
  return {
    x: 120 + Math.cos(angle) * radius,
    y: 120 - Math.sin(angle) * radius,
  };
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
            <div className="relative mb-1 h-[142px] w-full max-w-[260px]" style={{ filter: getGaugeGradient(data.value) }}>
              <svg className="h-full w-full overflow-visible" viewBox="0 0 240 150" aria-hidden="true">
                <defs>
                  <linearGradient id="fearGreedTrack" x1="28" y1="120" x2="212" y2="120" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="30%" stopColor="#f59e0b" />
                    <stop offset="50%" stopColor="#eab308" />
                    <stop offset="70%" stopColor="#84cc16" />
                    <stop offset="100%" stopColor="#22c55e" />
                  </linearGradient>
                </defs>
                <path
                  d="M 28 120 A 92 92 0 0 1 212 120"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
                <path
                  d="M 28 120 A 92 92 0 0 1 212 120"
                  fill="none"
                  stroke="url(#fearGreedTrack)"
                  strokeWidth="14"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                {[0, 25, 50, 75, 100].map((tick) => {
                  const outer = getGaugePoint(tick, 100);
                  const inner = getGaugePoint(tick, 86);
                  return (
                    <line
                      key={tick}
                      x1={outer.x}
                      y1={outer.y}
                      x2={inner.x}
                      y2={inner.y}
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  );
                })}
                <line
                  x1="120" y1="120" x2="120" y2="46"
                  stroke={getGaugeColor(data.value)}
                  strokeWidth="4"
                  strokeLinecap="round"
                  transform={`rotate(${rotation}, 120, 120)`}
                  style={{ transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                <circle cx="120" cy="120" r="10" fill="rgba(8,10,12,0.95)" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
                <circle cx="120" cy="120" r="5" fill={getGaugeColor(data.value)} />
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
                    {f.detail && <span className="ml-1 text-white/[0.4]">({f.detail})</span>}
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
