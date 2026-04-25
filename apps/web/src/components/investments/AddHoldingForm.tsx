'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Account, AssetType } from '@financeos/core';
import type { TickerSearchResult } from '@financeos/core';
import { TickerSearch } from './TickerSearch';

const ASSET_TYPES: Record<string, { value: AssetType; label: string }[]> = {
  de: [
    { value: 'stock', label: 'Aktie' },
    { value: 'etf', label: 'ETF' },
    { value: 'bond', label: 'Anleihe' },
    { value: 'crypto', label: 'Krypto' },
    { value: 'mutual_fund', label: 'Fonds' },
    { value: 'other', label: 'Sonstiges' },
  ],
  en: [
    { value: 'stock', label: 'Stock' },
    { value: 'etf', label: 'ETF' },
    { value: 'bond', label: 'Bond' },
    { value: 'crypto', label: 'Crypto' },
    { value: 'mutual_fund', label: 'Mutual Fund' },
    { value: 'other', label: 'Other' },
  ],
};

interface AddHoldingFormProps {
  accounts: Account[];
  locale?: string;
}

export function AddHoldingForm({ accounts: initialAccounts, locale = 'en' }: AddHoldingFormProps) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);
  const [open, setOpen] = useState(false);
  const [ticker, setTicker] = useState<TickerSearchResult | null>(null);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [shares, setShares] = useState('');
  const [costBasis, setCostBasis] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [assetType, setAssetType] = useState<AssetType>('stock');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Inline account creation state
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => {
    setAccounts(initialAccounts);
    if (initialAccounts.length > 0 && !accountId) {
      setAccountId(initialAccounts[0].id);
    }
  }, [initialAccounts, accountId]);

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setAccountError(null);

    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newAccountName, type: 'investment' }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create account');
      }

      const account = await res.json();
      setAccounts((prev) => [...prev, account]);
      setAccountId(account.id);
      setNewAccountName('');
      setCreatingAccount(false);
      router.refresh();
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : 'Failed to create account');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticker) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/holdings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_id: accountId,
          ticker: ticker.symbol,
          name: ticker.name,
          shares,
          avg_cost_basis: costBasis,
          asset_type: assetType,
          purchase_date: purchaseDate,
          notes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to add holding');
      }

      setOpen(false);
      setTicker(null);
      setShares('');
      setCostBasis('');
      setNotes('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add holding');
    } finally {
      setLoading(false);
    }
  }

  if (accounts.length === 0 && !creatingAccount) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="mb-3 text-sm text-amber-800">
          {locale === 'de' ? 'Du benötigst ein Investmentkonto, um Wertpapiere hinzuzufügen.' : 'You need an investment account to add holdings.'}
        </p>
        <button
          onClick={() => setCreatingAccount(true)}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          + {locale === 'de' ? 'Investmentkonto erstellen' : 'Create Investment Account'}
        </button>
      </div>
    );
  }

  if (accounts.length === 0 && creatingAccount) {
    return (
      <form onSubmit={handleCreateAccount} className="rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="mb-3 text-sm text-amber-800">{locale === 'de' ? 'Erstelle dein Investmentkonto:' : 'Create your investment account:'}</p>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Kontoname' : 'Account Name'}</label>
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              required
              placeholder={locale === 'de' ? 'z.B. Depot, IRA' : 'e.g. Brokerage, IRA'}
              autoFocus
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-md bg-teal-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-teal-700"
          >
            {locale === 'de' ? 'Erstellen' : 'Create'}
          </button>
          <button
            type="button"
            onClick={() => { setCreatingAccount(false); setAccountError(null); }}
            className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
          >
            {locale === 'de' ? 'Abbrechen' : 'Cancel'}
          </button>
        </div>
        {accountError && (
          <div className="mt-2 rounded-md bg-red-50 p-2 text-xs text-red-700">{accountError}</div>
        )}
      </form>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
      >
        + {locale === 'de' ? 'Wertpapier hinzufügen' : 'Add Holding'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{locale === 'de' ? 'Wertpapier hinzufügen' : 'Add Holding'}</h3>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-slate-500 hover:text-slate-700">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Ticker' : 'Ticker'}</label>
          <TickerSearch
            onSelect={(result) => {
              setTicker(result);
              const type = result.type.toLowerCase();
              if (type === 'etf') setAssetType('etf');
              else if (type === 'mutualfund') setAssetType('mutual_fund');
              else if (type === 'cryptocurrency') setAssetType('crypto');
              else setAssetType('stock');
            }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Konto' : 'Account'}</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            required
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Anlageart' : 'Asset Type'}</label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as AssetType)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            {(ASSET_TYPES[locale] ?? ASSET_TYPES.en).map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Anteile' : 'Shares'}</label>
          <input
            type="number"
            step="any"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
            placeholder="0"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Durchschn. Kaufpreis' : 'Avg Cost Basis'}</label>
          <input
            type="number"
            step="0.01"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
            placeholder="0.00"
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Kaufdatum' : 'Purchase Date'}</label>
          <input
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">{locale === 'de' ? 'Notizen' : 'Notes'}</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={locale === 'de' ? 'Optional' : 'Optional'}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</div>
      )}

      <button
        type="submit"
        disabled={loading || !ticker}
        className="mt-4 rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {loading ? (locale === 'de' ? 'Wird hinzugefügt…' : 'Adding...') : (locale === 'de' ? 'Hinzufügen' : 'Add Holding')}
      </button>
    </form>
  );
}
