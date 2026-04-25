'use client';

import { useState } from 'react';
import type { SmartParseOutput } from '@financeos/ai';
import { formatCurrency } from '@/lib/format';

export function SmartInputBar({ currency = 'USD', locale = 'en' }: { currency?: string; locale?: string }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<SmartParseOutput | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleParse() {
    if (!input.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/smart-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: input.trim() }),
      });

      if (!res.ok) {
        let message = 'Failed to parse';
        try {
          const err = await res.json();
          message = err.error || message;
        } catch {
          // Response wasn't JSON (e.g. Next.js 500 HTML page)
          message = `Server error (${res.status}). Check your DEEPSEEK_API_KEY in .env.local`;
        }
        throw new Error(message);
      }

      const data: SmartParseOutput = await res.json();
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!preview) return;

    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...preview, source: 'ai_parse' }),
      });

      if (!res.ok) {
        let message = 'Failed to save';
        try {
          const err = await res.json();
          message = err.error || message;
        } catch {
          message = `Server error (${res.status})`;
        }
        throw new Error(message);
      }

      setInput('');
      setPreview(null);
      setError(null);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction');
    }
  }

  function handleDiscard() {
    setPreview(null);
    setError(null);
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex gap-2">
        <span className="flex items-center text-lg">✨</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleParse()}
          placeholder={locale === 'de' ? 'z.B. "45€ für Lebensmittel bei Aldi ausgegeben"' : 'Try: "Spent $45 on groceries at Trader Joe\'s"'}
          className="flex-1 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          disabled={loading}
        />
        <button
          onClick={handleParse}
          disabled={loading || !input.trim()}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? (
            <span className="flex items-center gap-1">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              {locale === 'de' ? 'Analysiere...' : 'Parsing...'}
            </span>
          ) : (
            locale === 'de' ? 'Smart Parse' : 'Smart Parse'
          )}
        </button>
      </div>

      {error && (
        <div className="mt-2 rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</div>
      )}

      {success && (
        <div className="mt-2 rounded-md bg-teal-50 p-2 text-xs text-teal-700">
          {locale === 'de' ? 'Transaktion erfolgreich gespeichert!' : 'Transaction saved successfully!'}
        </div>
      )}

      {preview && (
        <div className="mt-3 rounded-md border border-teal-200 bg-teal-50 p-3">
          <p className="mb-2 text-xs font-medium text-teal-800">
            {locale === 'de' ? 'Geparste Transaktion — bestätigen zum Hinzufügen:' : 'Parsed transaction — confirm to add:'}
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
            <div>
              <span className="text-teal-600">{locale === 'de' ? 'Betrag:' : 'Amount:'}</span>{' '}
              <span className="font-medium text-slate-900">{formatCurrency(preview.amount, currency, locale)}</span>
            </div>
            <div>
              <span className="text-teal-600">{locale === 'de' ? 'Kategorie:' : 'Category:'}</span>{' '}
              <span className="font-medium text-slate-900">{preview.category}</span>
            </div>
            <div>
              <span className="text-teal-600">{locale === 'de' ? 'Händler:' : 'Vendor:'}</span>{' '}
              <span className="font-medium text-slate-900">{preview.vendor}</span>
            </div>
            <div>
              <span className="text-teal-600">{locale === 'de' ? 'Datum:' : 'Date:'}</span>{' '}
              <span className="font-medium text-slate-900">{preview.date}</span>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={handleConfirm}
              className="rounded-md bg-teal-600 px-3 py-1 text-xs font-medium text-white hover:bg-teal-700"
            >
              {locale === 'de' ? 'Bestätigen' : 'Confirm'}
            </button>
            <button
              onClick={handleDiscard}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {locale === 'de' ? 'Verwerfen' : 'Discard'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
