'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface ProfileValues {
  display_name: string;
  currency: string;
  risk_profile: string;
  locale: string;
}

const CURRENCIES = [
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'CHF', label: 'CHF (Fr.)' },
  { value: 'JPY', label: 'JPY (¥)' },
];

const RISK_PROFILES: Record<string, { value: string; label: string }[]> = {
  de: [
    { value: 'conservative', label: 'Konservativ' },
    { value: 'moderate', label: 'Moderat' },
    { value: 'aggressive', label: 'Aggressiv' },
  ],
  en: [
    { value: 'conservative', label: 'Conservative' },
    { value: 'moderate', label: 'Moderate' },
    { value: 'aggressive', label: 'Aggressive' },
  ],
};

const LOCALES = [
  { value: 'de', label: 'Deutsch' },
  { value: 'en', label: 'English' },
];

export function SettingsForm({
  userId,
  email,
  locale = 'en',
  defaultValues,
}: {
  userId: string;
  email: string;
  locale?: string;
  defaultValues: ProfileValues;
}) {
  const [form, setForm] = useState<ProfileValues>(defaultValues);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function update<K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setMessage(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: form.display_name || null,
        currency: form.currency,
        risk_profile: form.risk_profile,
        locale: form.locale,
      })
      .eq('id', userId);

    if (error) {
      setMessage({ type: 'err', text: locale === 'de' ? 'Fehler beim Speichern.' : 'Failed to save.' });
    } else {
      setMessage({ type: 'ok', text: locale === 'de' ? 'Gespeichert.' : 'Saved.' });
    }
    setSaving(false);
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          {locale === 'de' ? 'Anzeigename' : 'Display Name'}
        </label>
        <input
          type="text"
          value={form.display_name}
          onChange={(e) => update('display_name', e.target.value)}
          placeholder={email.split('@')[0]}
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
        />
      </div>

      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          {locale === 'de' ? 'Währung' : 'Currency'}
        </label>
        <select
          value={form.currency}
          onChange={(e) => update('currency', e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          {locale === 'de' ? 'Risikoprofil' : 'Risk Profile'}
        </label>
        <select
          value={form.risk_profile}
          onChange={(e) => update('risk_profile', e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
        >
          {(RISK_PROFILES[locale] ?? RISK_PROFILES.en).map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
          {locale === 'de' ? 'Sprache' : 'Language'}
        </label>
        <select
          value={form.locale}
          onChange={(e) => update('locale', e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
        >
          {LOCALES.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {saving ? (locale === 'de' ? 'Speichert…' : 'Saving…') : (locale === 'de' ? 'Speichern' : 'Save')}
        </button>
        {message && (
          <span className={`text-sm ${message.type === 'ok' ? 'text-teal-600' : 'text-red-600'}`}>
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}
