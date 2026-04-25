'use client';

import { useState } from 'react';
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
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [syncResult, setSyncResult] = useState<BrokerSyncResult | null>(null);
  const [syncHistory, setSyncHistory] = useState<SyncLogEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  async function handleTest() {
    if (!apiKey.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId, api_key: apiKey }),
      });
      setTestResult(res.ok ? 'success' : 'error');
    } catch {
      setTestResult('error');
    } finally {
      setTesting(false);
    }
  }

  async function handleSync() {
    if (!apiKey.trim() || !selectedAccountId) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId, api_key: apiKey }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(data);
      } else {
        setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: [data.error] });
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
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-slate-900">
        Trading 212 {locale === 'de' ? 'Einstellungen' : 'Settings'}
      </h3>

      {/* API Key */}
      <div>
        <label className="block text-xs font-medium text-slate-600">
          API Key
        </label>
        <div className="mt-1 flex gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={locale === 'de' ? 'Dein Trading 212 API Key' : 'Your Trading 212 API Key'}
            className="block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
          <button
            onClick={handleTest}
            disabled={testing || !apiKey.trim()}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {testing ? '...' : locale === 'de' ? 'Testen' : 'Test'}
          </button>
        </div>
        {testResult === 'success' && (
          <p className="mt-1 text-xs text-green-600">
            {locale === 'de' ? 'Verbindung erfolgreich!' : 'Connection successful!'}
          </p>
        )}
        {testResult === 'error' && (
          <p className="mt-1 text-xs text-red-600">
            {locale === 'de' ? 'Verbindung fehlgeschlagen. API Key prüfen.' : 'Connection failed. Check API key.'}
          </p>
        )}
      </div>

      {/* Account selector */}
      <div>
        <label className="block text-xs font-medium text-slate-600">
          {locale === 'de' ? 'Konto' : 'Account'}
        </label>
        <select
          value={selectedAccountId}
          onChange={(e) => setSelectedAccountId(e.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {/* Sync button */}
      <button
        onClick={handleSync}
        disabled={syncing || !apiKey.trim() || !selectedAccountId}
        className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {syncing
          ? (locale === 'de' ? 'Synchronisiert…' : 'Syncing...')
          : (locale === 'de' ? 'Jetzt synchronisieren' : 'Sync Now')}
      </button>

      {/* Sync result */}
      {syncResult && (
        <div className={`rounded-md p-3 text-sm ${syncResult.errors.length > 0 ? 'bg-yellow-50 text-yellow-800' : 'bg-green-50 text-green-800'}`}>
          {syncResult.imported} {locale === 'de' ? 'importiert' : 'imported'}, {syncResult.skipped} {locale === 'de' ? 'übersprungen' : 'skipped'}
          {syncResult.errors.length > 0 && (
            <ul className="mt-1 text-xs">{syncResult.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
          )}
        </div>
      )}

      {/* Sync history toggle */}
      <button
        onClick={loadHistory}
        className="text-xs text-slate-500 hover:text-slate-700"
      >
        {showHistory
          ? (locale === 'de' ? 'Verstecke Verlauf' : 'Hide History')
          : (locale === 'de' ? 'Zeige Verlauf' : 'Show History')}
      </button>

      {showHistory && (
        <div className="space-y-2">
          {syncHistory.length === 0 && (
            <p className="text-xs text-slate-500">{locale === 'de' ? 'Keine Sync-Einträge' : 'No sync entries'}</p>
          )}
          {syncHistory.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded border border-slate-100 px-3 py-2 text-xs">
              <span className="text-slate-600">
                {new Date(entry.created_at).toLocaleString(locale === 'de' ? 'de-DE' : 'en-US')}
              </span>
              <span className={entry.status === 'completed' ? 'text-green-600' : entry.status === 'partial' ? 'text-yellow-600' : 'text-red-600'}>
                {entry.status}
              </span>
              <span className="text-slate-500">
                {entry.records_imported}/{entry.records_processed}
              </span>
              <span className="text-slate-400">{entry.sync_type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
