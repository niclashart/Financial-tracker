'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PolicyAnalyzerOutput } from '@financeos/ai';
import { formatCurrency } from '@/lib/format';

export function PolicyAnalyzer({ locale = 'en', currency = 'USD' }: { locale?: string; currency?: string }) {
  const router = useRouter();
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
    setError(null);
    const failed = locale === 'de'
      ? 'Die Polizze konnte nicht gespeichert werden. Versuche es erneut.'
      : 'The policy could not be saved. Try again.';

    try {
      const res = await fetch('/api/insurance/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result),
      });

      if (!res.ok) {
        setError(failed);
        return;
      }
      setResult(null);
      setText('');
      router.refresh();
    } catch {
      setError(failed);
    }
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <h3 className="mb-3 text-sm font-semibold text-white/[0.9]">
        {locale === 'de' ? 'KI-Polizzen-Interpreter' : 'AI Policy Interpreter'}
      </h3>
      <p className="mb-3 text-xs text-white/[0.35]">
        {locale === 'de'
          ? 'Füge deinen Versicherungspolizzen-Text ein und die KI extrahiert die wichtigsten Details.'
          : 'Paste your insurance policy text and the AI will extract key details.'}
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={locale === 'de' ? 'Füge deinen Versicherungspolizzen-Text hier ein...' : 'Paste your insurance policy text here...'}
        rows={6}
        className="w-full bg-white/[0.03] border border-white/[0.08] px-3 py-2 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] outline-none"
      />

      <button
        onClick={handleAnalyze}
        disabled={loading || !text.trim()}
        className="mt-3 bg-white text-black rounded-none font-semibold hover:bg-white/90 disabled:opacity-50 px-4 py-2 text-sm"
      >
        {loading ? (locale === 'de' ? 'Analysiere...' : 'Analyzing...') : (locale === 'de' ? 'Polizze analysieren' : 'Analyze Policy')}
      </button>

      {error && (
        <div className="mt-3 rounded-xl bg-white/[0.03] border border-[#ef4444]/[0.3] p-2 text-xs text-[#ef4444]">{error}</div>
      )}

      {result && (
        <div className="mt-4 rounded-xl border border-[#DA5427]/[0.3] bg-[#DA5427]/[0.05] p-4">
          <p className="mb-3 text-xs font-medium text-[#DA5427]">
            {locale === 'de' ? 'Extrahierte Polizzen-Details:' : 'Extracted Policy Details:'}
          </p>
          <div className="space-y-2 text-xs">
            <div><span className="text-[#DA5427]">{locale === 'de' ? 'Anbieter' : 'Provider'}:</span> <span className="font-medium text-white/[0.9]">{result.provider}</span></div>
            <div><span className="text-[#DA5427]">{locale === 'de' ? 'Typ' : 'Type'}:</span> <span className="font-medium text-white/[0.9] capitalize">{result.type}</span></div>
            <div><span className="text-[#DA5427]">{locale === 'de' ? 'Deckungssumme' : 'Coverage Limit'}:</span> <span className="font-medium text-white/[0.9]">{result.coverage_limit != null ? formatCurrency(result.coverage_limit, currency, locale) : 'N/A'}</span></div>
            <div><span className="text-[#DA5427]">{locale === 'de' ? 'Monatliche Prämie' : 'Monthly Premium'}:</span> <span className="font-medium text-white/[0.9]">{result.premium_monthly != null ? formatCurrency(result.premium_monthly, currency, locale) : 'N/A'}</span></div>
            <div><span className="text-[#DA5427]">{locale === 'de' ? 'Selbstbehalt' : 'Deductible'}:</span> <span className="font-medium text-white/[0.9]">{result.deductible != null ? formatCurrency(result.deductible, currency, locale) : 'N/A'}</span></div>
            {result.exclusions.length > 0 && (
              <div>
                <span className="text-[#DA5427]">{locale === 'de' ? 'Ausschlüsse' : 'Exclusions'}:</span>
                <ul className="mt-1 ml-4 list-disc text-white/[0.6]">
                  {result.exclusions.map((ex, i) => <li key={i}>{ex}</li>)}
                </ul>
              </div>
            )}
            {result.summary && (
              <div><span className="text-[#DA5427]">{locale === 'de' ? 'Zusammenfassung' : 'Summary'}:</span> <span className="text-white/[0.6]">{result.summary}</span></div>
            )}
          </div>
          <button
            onClick={handleSave}
            className="mt-4 bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-3 py-1.5 text-xs"
          >
            {locale === 'de' ? 'In Datenbank speichern' : 'Save to Database'}
          </button>
        </div>
      )}
    </div>
  );
}
