'use client';

import { useState } from 'react';
import type { PolicyAnalyzerOutput } from '@financeos/ai';
import { formatCurrency } from '@/lib/format';

export function PolicyAnalyzer({ locale = 'en', currency = 'USD' }: { locale?: string; currency?: string }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PolicyAnalyzerOutput | null>(null);

  async function handleAnalyze() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/analyze-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to analyze');
      }

      const data: PolicyAnalyzerOutput = await res.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result) return;

    try {
      const res = await fetch('/api/insurance/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result),
      });

      if (res.ok) {
        setResult(null);
        setText('');
      }
    } catch {
      setError('Failed to save policy');
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">
        {locale === 'de' ? 'KI-Polizzen-Interpreter' : 'AI Policy Interpreter'}
      </h3>
      <p className="mb-3 text-xs text-slate-500">
        {locale === 'de'
          ? 'Füge deinen Versicherungspolizzen-Text ein und die KI extrahiert die wichtigsten Details.'
          : 'Paste your insurance policy text and the AI will extract key details.'}
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={locale === 'de' ? 'Füge deinen Versicherungspolizzen-Text hier ein...' : 'Paste your insurance policy text here...'}
        rows={6}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      />

      <button
        onClick={handleAnalyze}
        disabled={loading || !text.trim()}
        className="mt-3 rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {loading ? (locale === 'de' ? 'Analysiere...' : 'Analyzing...') : (locale === 'de' ? 'Polizze analysieren' : 'Analyze Policy')}
      </button>

      {error && (
        <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</div>
      )}

      {result && (
        <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4">
          <p className="mb-3 text-xs font-medium text-teal-800">
            {locale === 'de' ? 'Extrahierte Polizzen-Details:' : 'Extracted Policy Details:'}
          </p>
          <div className="space-y-2 text-xs">
            <div><span className="text-teal-600">{locale === 'de' ? 'Anbieter' : 'Provider'}:</span> <span className="font-medium text-slate-900">{result.provider}</span></div>
            <div><span className="text-teal-600">{locale === 'de' ? 'Typ' : 'Type'}:</span> <span className="font-medium text-slate-900 capitalize">{result.type}</span></div>
            <div><span className="text-teal-600">{locale === 'de' ? 'Deckungssumme' : 'Coverage Limit'}:</span> <span className="font-medium text-slate-900">{result.coverage_limit != null ? formatCurrency(result.coverage_limit, currency, locale) : 'N/A'}</span></div>
            <div><span className="text-teal-600">{locale === 'de' ? 'Monatliche Prämie' : 'Monthly Premium'}:</span> <span className="font-medium text-slate-900">{result.premium_monthly != null ? formatCurrency(result.premium_monthly, currency, locale) : 'N/A'}</span></div>
            <div><span className="text-teal-600">{locale === 'de' ? 'Selbstbehalt' : 'Deductible'}:</span> <span className="font-medium text-slate-900">{result.deductible != null ? formatCurrency(result.deductible, currency, locale) : 'N/A'}</span></div>
            {result.exclusions.length > 0 && (
              <div>
                <span className="text-teal-600">{locale === 'de' ? 'Ausschlüsse' : 'Exclusions'}:</span>
                <ul className="mt-1 ml-4 list-disc text-slate-600">
                  {result.exclusions.map((ex, i) => <li key={i}>{ex}</li>)}
                </ul>
              </div>
            )}
            {result.summary && (
              <div><span className="text-teal-600">{locale === 'de' ? 'Zusammenfassung' : 'Summary'}:</span> <span className="text-slate-600">{result.summary}</span></div>
            )}
          </div>
          <button
            onClick={handleSave}
            className="mt-4 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
          >
            {locale === 'de' ? 'In Datenbank speichern' : 'Save to Database'}
          </button>
        </div>
      )}
    </div>
  );
}
