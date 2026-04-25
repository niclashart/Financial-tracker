'use client';

import { useState, useEffect } from 'react';
import type { BrokerSyncResult } from '@/lib/trading212/types';

interface SyncLogEntry {
  id: string;
  sync_type: string;
  status: string;
  records_processed: number;
  records_imported: number;
  records_skipped: number;
  created_at: string;
}

interface BrokerSettingsProps {
  accounts: { id: string; name: string }[];
  locale?: string;
}

export function BrokerSettings({ accounts, locale = 'en' }: BrokerSettingsProps) {
  const [apiKey, setApiKey] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id ?? '');
  const [hasStoredKey, setHasStoredKey] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [syncResult, setSyncResult] = useState<BrokerSyncResult | null>(null);
  const [syncHistory, setSyncHistory] = useState<SyncLogEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load stored key status when account changes
  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`/api/broker/api-key?account_id=${selectedAccountId}`)
      .then((res) => res.json())
      .then((data) => {
        setHasStoredKey(data.has_key ?? false);
        setMaskedKey(data.masked ?? '');
        if (!data.has_key) setApiKey('');
      })
      .catch(() => {});
  }, [selectedAccountId]);

  async function handleSaveKey() {
    if (!apiKey.trim() || !selectedAccountId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/broker/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId, api_key: apiKey }),
      });
      if (res.ok) {
        setHasStoredKey(true);
        const data = await res.json();
        // Re-fetch to get masked key
        const check = await fetch(`/api/broker/api-key?account_id=${selectedAccountId}`);
        if (check.ok) {
          const d = await check.json();
          setMaskedKey(d.masked ?? '');
        }
        setApiKey('');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteKey() {
    if (!selectedAccountId) return;
    await fetch('/api/broker/api-key', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_id: selectedAccountId }),
    });
    setHasStoredKey(false);
    setMaskedKey('');
  }

  async function handleSync() {
    if (!selectedAccountId) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      // Send with or without api_key — server will use stored key if available
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_id: selectedAccountId,
          ...(apiKey.trim() ? { api_key: apiKey } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(data);
        setTestResult('success');
      } else {
        setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: [data.error] });
        setTestResult('error');
      }
    } catch {
      setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: ['Network error'] });
    } finally {
      setSyncing(false);
    }
  }

  async function loadHistory() {
    setShowHistory(!showHistory);
    if (!showHistory) {
      const res = await fetch(`/api/broker/sync?account_id=${selectedAccountId}`);
      if (res.ok) {
        setSyncHistory(await res.json());
      }
    }
  }

  return (
    <div className="space-y-4 rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-xl transition-all duration-300 hover:border-white/[0.14]">
      <h3 className="text-sm font-semibold text-white/[0.9]">
        Trading 212 {locale === 'de' ? 'Einstellungen' : 'Settings'}
      </h3>

      {/* Account selector */}
      <div>
        <label className="block text-xs font-medium text-white/[0.6]">
          {locale === 'de' ? 'Konto' : 'Account'}
        </label>
        <select
          value={selectedAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {/* API Key */}
      <div>
        <label className="block text-xs font-medium text-white/[0.6]">
          API Key
        </label>
        {hasStoredKey ? (
          <div className="mt-1 space-y-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.6]">
                {maskedKey}
              </span>
              <span className="text-xs text-[#4ADE80]">
                {locale === 'de' ? 'Gespeichert' : 'Saved'}
              </span>
              <button
                onClick={handleDeleteKey}
                className="text-xs text-white/[0.35] hover:text-[#ef4444]"
              >
                {locale === 'de' ? 'Löschen' : 'Delete'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-1 flex gap-2">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={locale === 'de' ? 'Dein Trading 212 API Key' : 'Your Trading 212 API Key'}
              className="block w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
            />
            <button
              onClick={handleSaveKey}
              disabled={saving || !apiKey.trim()}
              className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-sm text-white/[0.6] hover:border-white/[0.14] hover:text-white/[0.9] disabled:opacity-50"
            >
              {saving ? '...' : locale === 'de' ? 'Speichern' : 'Save'}
            </button>
          </div>
        )}
        {testResult === 'error' && (
          <p className="mt-1 text-xs text-[#ef4444]">
            {locale === 'de' ? 'Verbindung fehlgeschlagen. API Key prüfen.' : 'Connection failed. Check API key.'}
          </p>
        )}
      </div>

      {/* Sync button */}
      <button
        onClick={handleSync}
        disabled={syncing || (!hasStoredKey && !apiKey.trim()) || !selectedAccountId}
        className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-medium text-white hover:bg-[#f26b42] disabled:opacity-50"
      >
        {syncing
          ? (locale === 'de' ? 'Synchronisiert…' : 'Syncing...')
          : (locale === 'de' ? 'Jetzt synchronisieren' : 'Sync Now')}
      </button>

      {/* Sync result */}
      {syncResult && (
        <div className={`rounded-lg p-3 text-sm ${syncResult.errors.length > 0 ? 'bg-yellow-500/10 text-yellow-300' : 'bg-[#4ADE80]/10 text-[#4ADE80]'}`}>
          {syncResult.imported} {locale === 'de' ? 'importiert' : 'imported'}, {syncResult.skipped} {locale === 'de' ? 'übersprungen' : 'skipped'}
          {syncResult.errors.length > 0 && (
            <ul className="mt-1 text-xs">{syncResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          )}
        </div>
      )}

      {/* Sync history toggle */}
      <button
        onClick={loadHistory}
        className="text-xs text-white/[0.35] hover:text-white/[0.6]"
      >
        {showHistory
          ? (locale === 'de' ? 'Verstecke Verlauf' : 'Hide History')
          : (locale === 'de' ? 'Zeige Verlauf' : 'Show History')}
      </button>

      {showHistory && (
        <div className="space-y-2">
          {syncHistory.length === 0 && (
            <p className="text-xs text-white/[0.35]">{locale === 'de' ? 'Keine Sync-Einträge' : 'No sync entries'}</p>
          )}
          {syncHistory.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded-lg border border-white/[0.06] px-3 py-2 text-xs">
              <span className="text-white/[0.6]">
                {new Date(entry.created_at).toLocaleString(locale === 'de' ? 'de-DE' : 'en-US')}
              </span>
              <span className={entry.status === 'completed' ? 'text-[#4ADE80]' : entry.status === 'partial' ? 'text-yellow-400' : 'text-[#ef4444]'}>
                {entry.status}
              </span>
              <span className="text-white/[0.35]">
                {entry.records_imported}/{entry.records_processed}
              </span>
              <span className="text-white/[0.25]">{entry.sync_type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
