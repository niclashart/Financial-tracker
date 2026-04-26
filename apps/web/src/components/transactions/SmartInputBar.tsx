'use client';

import { useState, useEffect } from 'react';
import type { SmartParseOutput } from '@financeos/ai';
import type { Account } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

export function SmartInputBar({ currency = 'USD', locale = 'en' }: { currency?: string; locale?: string }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<SmartParseOutput | null>(null);
  const [success, setSuccess] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');

  useEffect(() => {
    fetch('/api/accounts')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setAccounts(data);
          if (data.length > 0) setSelectedAccountId(data[0].id);
        }
      })
      .catch(() => {});
  }, []);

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
        body: JSON.stringify({ ...preview, account_id: selectedAccountId, source: 'ai_parse' }),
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
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <div className="flex gap-2">
        <span className="flex items-center text-lg">✨</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleParse()}
          placeholder={locale === 'de' ? 'z.B. "45€ für Lebensmittel bei Aldi ausgegeben"' : 'Try: "Spent $45 on groceries at Trader Joe\'s"'}
          className="flex-1 bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-2 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all disabled:opacity-50"
          disabled={loading}
        />
        <button
          onClick={handleParse}
          disabled={loading || !input.trim()}
          className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-2 text-sm disabled:opacity-50 active:scale-[0.98] transition-all"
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
        <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#ef4444] font-mono">{error}</div>
      )}

      {success && (
        <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#4ADE80]">
          {locale === 'de' ? 'Transaktion erfolgreich gespeichert!' : 'Transaction saved successfully!'}
        </div>
      )}

      {preview && (
        <div className="mt-3 rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-3 backdrop-blur-xl">
          <p className="mb-2 text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Geparste Transaktion — bestätigen zum Hinzufügen:' : 'Parsed transaction — confirm to add:'}
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-5">
            <div>
              <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Betrag:' : 'Amount:'}</span>{' '}
              <span className="font-mono text-white/[0.9]">{formatCurrency(preview.amount, currency, locale)}</span>
            </div>
            <div>
              <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Kategorie:' : 'Category:'}</span>{' '}
              <span className="text-sm text-white/[0.6]">{preview.category}</span>
            </div>
            <div>
              <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Händler:' : 'Vendor:'}</span>{' '}
              <span className="text-sm text-white/[0.6]">{preview.vendor}</span>
            </div>
            <div>
              <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Datum:' : 'Date:'}</span>{' '}
              <span className="text-sm text-white/[0.6]">{preview.date}</span>
            </div>
            <div>
              <span className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
                {locale === 'de' ? 'Konto:' : 'Account:'}
              </span>{' '}
              {accounts.length > 0 ? (
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-2 py-0.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-white/[0.4]">
                  {locale === 'de' ? 'Keine Konten — erstelle eins im Formular unten' : 'No accounts — create one in the form below'}
                </span>
              )}
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={handleConfirm}
              disabled={!selectedAccountId}
              className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-3 py-1 text-xs active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {locale === 'de' ? 'Bestätigen' : 'Confirm'}
            </button>
            <button
              onClick={handleDiscard}
              className="bg-transparent border border-white/[0.08] text-white hover:border-white/[0.2] px-3 py-1 text-xs rounded-xl transition-all"
            >
              {locale === 'de' ? 'Verwerfen' : 'Discard'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
