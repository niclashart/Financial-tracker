'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Account } from '@financeos/core';

const ACCOUNT_TYPES = [
  { value: 'bank', de: 'Bankkonto', en: 'Bank account' },
  { value: 'cash', de: 'Bargeld', en: 'Cash' },
  { value: 'credit', de: 'Kreditkarte', en: 'Credit card' },
  { value: 'investment', de: 'Depot', en: 'Investment' },
  { value: 'loan', de: 'Kredit', en: 'Loan' },
  { value: 'insurance', de: 'Versicherung', en: 'Insurance' },
];

const FIELD_CLASS =
  'mt-1 block w-full rounded-none border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white transition-all placeholder:text-white/[0.3] focus:border-white/[0.2] focus:ring-2 focus:ring-white/[0.2]';
const LABEL_CLASS = 'block text-xs text-white/[0.45]';

interface CreateAccountFormProps {
  onCreated: (account: Account) => void;
  onCancel?: () => void;
  locale: string;
}

/** Not a <form>: it is also shown inside the transaction form, and forms cannot be nested. */
export function CreateAccountForm({ onCreated, onCancel, locale }: CreateAccountFormProps) {
  const router = useRouter();
  const fieldId = useId();
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [balance, setBalance] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const de = locale === 'de';
  const isDebt = type === 'credit' || type === 'loan';

  async function handleCreate() {
    if (!name.trim()) {
      setError(de ? 'Gib einen Namen für das Konto ein.' : 'Enter a name for the account.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The value of an investment account comes from its holdings.
        body: JSON.stringify({ name, type, balance: type === 'investment' ? '' : balance }),
      });
      if (!res.ok) throw new Error(`Creating the account failed with ${res.status}`);
      onCreated(await res.json());
      router.refresh();
    } catch (err) {
      console.error(err);
      setError(de ? 'Das Konto konnte nicht angelegt werden. Versuche es erneut.' : 'Could not create the account. Try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    if (!loading) void handleCreate();
  }

  return (
    <div onKeyDown={handleKeyDown} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${fieldId}-name`} className={LABEL_CLASS}>{de ? 'Kontoname' : 'Account name'}</label>
          <input
            id={`${fieldId}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder={de ? 'z. B. Girokonto' : 'e.g. Checking'}
            className={FIELD_CLASS}
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-type`} className={LABEL_CLASS}>{de ? 'Kontotyp' : 'Account type'}</label>
          <select id={`${fieldId}-type`} value={type} onChange={(e) => setType(e.target.value)} className={FIELD_CLASS}>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{de ? t.de : t.en}</option>
            ))}
          </select>
        </div>
        {type !== 'investment' && (
          <div className="sm:col-span-2">
            <label htmlFor={`${fieldId}-balance`} className={LABEL_CLASS}>
              {isDebt ? (de ? 'Offener Betrag' : 'Amount owed') : de ? 'Aktueller Kontostand' : 'Current balance'}
            </label>
            <input
              id={`${fieldId}-balance`}
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              placeholder="0.00"
              className={FIELD_CLASS}
            />
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCreate}
          disabled={loading}
          className="rounded-xl bg-[#DA5427] px-4 py-1.5 text-sm font-semibold text-white transition-all hover:bg-[#f26b42] active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? (de ? 'Wird angelegt...' : 'Creating...') : de ? 'Konto anlegen' : 'Create account'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-white/[0.08] px-4 py-1.5 text-sm text-white transition-all hover:border-white/[0.2]"
          >
            {de ? 'Abbrechen' : 'Cancel'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-[#ef4444]">{error}</p>}
    </div>
  );
}
