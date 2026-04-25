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
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl">
        <p className="mb-3 text-sm text-white/[0.6]">
          {locale === 'de' ? 'Du benötigst ein Investmentkonto, um Wertpapiere hinzuzufügen.' : 'You need an investment account to add holdings.'}
        </p>
        <button
          onClick={() => setCreatingAccount(true)}
          className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42]"
        >
          + {locale === 'de' ? 'Investmentkonto erstellen' : 'Create Investment Account'}
        </button>
      </div>
    );
  }

  if (accounts.length === 0 && creatingAccount) {
    return (
      <form onSubmit={handleCreateAccount} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-4 backdrop-blur-xl">
        <p className="mb-3 text-sm text-white/[0.6]">{locale === 'de' ? 'Erstelle dein Investmentkonto:' : 'Create your investment account:'}</p>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Kontoname' : 'Account Name'}</label>
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              required
              placeholder={locale === 'de' ? 'z.B. Depot, IRA' : 'e.g. Brokerage, IRA'}
              autoFocus
              className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42]"
          >
            {locale === 'de' ? 'Erstellen' : 'Create'}
          </button>
          <button
            type="button"
            onClick={() => { setCreatingAccount(false); setAccountError(null); }}
            className="text-white/[0.45] hover:text-white/[0.9] hover:bg-white/[0.04] px-3 py-1.5 text-sm"
          >
            {locale === 'de' ? 'Abbrechen' : 'Cancel'}
          </button>
        </div>
        {accountError && (
          <div className="mt-2 rounded-md bg-[#ef4444]/10 p-2 text-xs text-[#ef4444]">{accountError}</div>
        )}
      </form>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42]"
      >
        + {locale === 'de' ? 'Wertpapier hinzufügen' : 'Add Holding'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/[0.9]">{locale === 'de' ? 'Wertpapier hinzufügen' : 'Add Holding'}</h3>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-white/[0.45] hover:text-white/[0.9]">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Ticker' : 'Ticker'}</label>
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
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Konto' : 'Account'}</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Anlageart' : 'Asset Type'}</label>
          <select
            value={assetType}
            onChange={(e) => setAssetType(e.target.value as AssetType)}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          >
            {(ASSET_TYPES[locale] ?? ASSET_TYPES.en).map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Anteile' : 'Shares'}</label>
          <input
            type="number"
            step="any"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
            placeholder="0"
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Durchschn. Kaufpreis' : 'Avg Cost Basis'}</label>
          <input
            type="number"
            step="0.01"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
            placeholder="0.00"
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Kaufdatum' : 'Purchase Date'}</label>
          <input
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Notizen' : 'Notes'}</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={locale === 'de' ? 'Optional' : 'Optional'}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-md bg-[#ef4444]/10 p-2 text-xs text-[#ef4444]">{error}</div>
      )}

      <button
        type="submit"
        disabled={loading || !ticker}
        className="mt-4 bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] disabled:opacity-50"
      >
        {loading ? (locale === 'de' ? 'Wird hinzugefügt…' : 'Adding...') : (locale === 'de' ? 'Hinzufügen' : 'Add Holding')}
      </button>
    </form>
  );
}
