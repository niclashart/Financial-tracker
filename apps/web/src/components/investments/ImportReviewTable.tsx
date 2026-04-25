'use client';

import { useState } from 'react';
import type { ImportPreview, ImportRow, T212PositionRecord, T212OrderRecord, T212DividendRecord } from '@/lib/trading212/types';

interface ImportReviewTableProps {
  preview: ImportPreview;
  accounts: { id: string; name: string; currency: string }[];
  onConfirm: (accountId: string, rows: ImportRow[], type: string, fileName: string) => void;
  onCancel: () => void;
  locale?: string;
}

export function ImportReviewTable({ preview, accounts, onConfirm, onCancel, locale = 'en' }: ImportReviewTableProps) {
  const [rows, setRows] = useState<ImportRow[]>(preview.rows);
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id ?? '');
  const [newAccountName, setNewAccountName] = useState('');
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const included = rows.filter((r) => r.included && r.status !== 'duplicate');
  const duplicates = rows.filter((r) => r.status === 'duplicate');
  const errors = rows.filter((r) => r.status === 'error');

  function toggleRow(id: string) {
    setRows((prev) =>
      prev.map((r) => r.id === id ? { ...r, included: !r.included } : r),
    );
  }

  async function handleCreateAccount() {
    if (!newAccountName.trim()) return;
    try {
      const res = await fetch('/api/broker/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newAccountName, currency: 'EUR' }),
      });
      if (!res.ok) throw new Error('Failed to create account');
      const account = await res.json();
      setSelectedAccountId(account.id);
      setCreatingAccount(false);
      setNewAccountName('');
      window.location.reload();
    } catch {
      setError(locale === 'de' ? 'Kontoerstellung fehlgeschlagen' : 'Failed to create account');
    }
  }

  async function handleConfirm() {
    if (!selectedAccountId) return;
    setImporting(true);
    setError(null);
    try {
      onConfirm(selectedAccountId, rows, preview.type, preview.fileName);
    } catch {
      setError(locale === 'de' ? 'Import fehlgeschlagen' : 'Import failed');
      setImporting(false);
    }
  }

  const typeLabels: Record<string, string> = {
    positions: locale === 'de' ? 'Positionen' : 'Positions',
    orders: locale === 'de' ? 'Orders' : 'Orders',
    dividends: locale === 'de' ? 'Dividenden' : 'Dividends',
  };

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm">
        <span className="rounded-full bg-[#4ADE80]/10 px-3 py-1 text-[#4ADE80]">
          {included.length} {locale === 'de' ? 'Neu' : 'New'}
        </span>
        {duplicates.length > 0 && (
          <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-yellow-400">
            {duplicates.length} {locale === 'de' ? 'Duplikate' : 'Duplicates'}
          </span>
        )}
        {errors.length > 0 && (
          <span className="rounded-full bg-[#ef4444]/10 px-3 py-1 text-[#ef4444]">
            {errors.length} {locale === 'de' ? 'Fehler' : 'Errors'}
          </span>
        )}
        <span className="text-white/[0.35]">({typeLabels[preview.type] ?? preview.type})</span>
      </div>

      {/* Account selector */}
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label className="block text-xs font-medium text-white/[0.6]">
            {locale === 'de' ? 'Konto' : 'Account'}
          </label>
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
            ))}
          </select>
        </div>
        {!creatingAccount ? (
          <button
            type="button"
            onClick={() => setCreatingAccount(true)}
            className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-sm text-white/[0.6] hover:border-white/[0.14] hover:text-white/[0.9]"
          >
            + {locale === 'de' ? 'Neues Konto' : 'New Account'}
          </button>
        ) : (
          <div className="flex items-end gap-2">
            <input
              type="text"
              value={newAccountName}
              onChange={(e) => setNewAccountName(e.target.value)}
              placeholder={locale === 'de' ? 'Kontoname' : 'Account name'}
              className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
              autoFocus
            />
            <button onClick={handleCreateAccount} className="rounded-lg bg-[#DA5427] px-3 py-1.5 text-sm text-white hover:bg-[#f26b42]">
              {locale === 'de' ? 'Erstellen' : 'Create'}
            </button>
            <button onClick={() => setCreatingAccount(false)} className="text-sm text-white/[0.35] hover:text-white/[0.6]">
              {locale === 'de' ? 'Abbrechen' : 'Cancel'}
            </button>
          </div>
        )}
      </div>

      {/* Review table */}
      <div className="overflow-x-auto rounded-[20px] border border-white/[0.08] backdrop-blur-xl">
        <table className="min-w-full divide-y divide-white/[0.06]">
          <thead>
            <tr className="bg-white/[0.03]">
              <th className="px-3 py-2 text-left">
                <input
                  type="checkbox"
                  checked={rows.every((r) => r.included)}
                  onChange={() => {
                    const allIncluded = rows.every((r) => r.included);
                    setRows((prev) => prev.map((r) => ({ ...r, included: !allIncluded })));
                  }}
                  className="rounded border-white/[0.2] bg-transparent"
                />
              </th>
              {preview.type === 'positions' && (
                <>
                  <th className="px-3 py-2 text-left text-xs font-medium text-white/[0.35]">Ticker</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Name' : 'Name'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Durchschn. Preis' : 'Avg Price'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Aktueller Preis' : 'Current Price'}</th>
                </>
              )}
              {(preview.type === 'orders' || preview.type === 'dividends') && (
                <>
                  <th className="px-3 py-2 text-left text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Datum' : 'Date'}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-white/[0.35]">Ticker</th>
                  {preview.type === 'orders' && (
                    <th className="px-3 py-2 text-left text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Aktion' : 'Action'}</th>
                  )}
                  <th className="px-3 py-2 text-right text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Anteile' : 'Shares'}</th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-white/[0.35]">{locale === 'de' ? 'Betrag' : 'Amount'}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {rows.map((row) => {
              const bgClass = row.status === 'duplicate'
                ? 'bg-yellow-500/5'
                : row.status === 'error'
                  ? 'bg-[#ef4444]/5'
                  : row.included
                    ? ''
                    : 'bg-white/[0.01] opacity-40';

              return (
                <tr key={row.id} className={`transition-colors ${bgClass}`}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={row.included}
                      onChange={() => toggleRow(row.id)}
                      disabled={row.status === 'duplicate' || row.status === 'error'}
                      className="rounded border-white/[0.2] bg-transparent"
                    />
                  </td>
                  {preview.type === 'positions' && (() => {
                    const rec = row.original as T212PositionRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm font-medium text-white/[0.9]">{rec.ticker}</td>
                        <td className="px-3 py-2 text-sm text-white/[0.6]">{rec.name}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.shares}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.avg_price.toFixed(2)}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.current_price.toFixed(2)}</td>
                      </>
                    );
                  })()}
                  {(preview.type === 'orders') && (() => {
                    const rec = row.original as T212OrderRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm text-white/[0.6]">{rec.date.split(' ')[0]}</td>
                        <td className="px-3 py-2 text-sm font-medium text-white/[0.9]">{rec.ticker}</td>
                        <td className="px-3 py-2 text-sm text-white/[0.6]">{rec.action}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.shares}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.total.toFixed(2)}</td>
                      </>
                    );
                  })()}
                  {(preview.type === 'dividends') && (() => {
                    const rec = row.original as T212DividendRecord;
                    return (
                      <>
                        <td className="px-3 py-2 text-sm text-white/[0.6]">{rec.date.split(' ')[0]}</td>
                        <td className="px-3 py-2 text-sm font-medium text-white/[0.9]">{rec.ticker}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.quantity}</td>
                        <td className="px-3 py-2 text-right text-sm text-white/[0.9]">{rec.total.toFixed(2)}</td>
                      </>
                    );
                  })()}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {error && (
        <div className="rounded-lg bg-[#ef4444]/10 p-3 text-sm text-[#ef4444]">{error}</div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleConfirm}
          disabled={importing || !selectedAccountId || included.length === 0}
          className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-medium text-white hover:bg-[#f26b42] disabled:opacity-50"
        >
          {importing
            ? (locale === 'de' ? 'Wird importiert…' : 'Importing...')
            : `${locale === 'de' ? 'Importieren' : 'Import'} (${included.length})`}
        </button>
        <button
          onClick={onCancel}
          className="rounded-lg px-4 py-2 text-sm text-white/[0.6] hover:bg-white/[0.06] hover:text-white/[0.9]"
        >
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </div>
  );
}
