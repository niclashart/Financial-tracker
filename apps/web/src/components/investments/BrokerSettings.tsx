'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { BrokerSyncResult, T212Environment } from '@/lib/trading212/types';
import { GlassSelect } from '@/components/shared/GlassSelect';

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
  const router = useRouter();
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [environment, setEnvironment] = useState<T212Environment>('live');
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
        setEnvironment(data.environment === 'demo' ? 'demo' : 'live');
        if (!data.has_key) {
          setApiKey('');
          setApiSecret('');
        }
      })
      .catch(() => {});
  }, [selectedAccountId]);

  async function handleSaveKey() {
    if (!apiKey.trim() || !apiSecret.trim() || !selectedAccountId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/broker/api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_id: selectedAccountId,
          api_key: apiKey,
          api_secret: apiSecret,
          environment,
        }),
      });
      if (res.ok) {
        setHasStoredKey(true);
        const check = await fetch(`/api/broker/api-key?account_id=${selectedAccountId}`);
        if (check.ok) {
          const d = await check.json();
          setMaskedKey(d.masked ?? '');
        }
        setApiKey('');
        setApiSecret('');
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveCurrentKey() {
    const res = await fetch('/api/broker/api-key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_id: selectedAccountId,
        api_key: apiKey,
        api_secret: apiSecret,
        environment,
      }),
    });

    if (!res.ok) {
      throw new Error(locale === 'de' ? 'API-Schlüssel konnte nicht gespeichert werden.' : 'Could not save API key.');
    }

    setHasStoredKey(true);
    const check = await fetch(`/api/broker/api-key?account_id=${selectedAccountId}`);
    if (check.ok) {
      const d = await check.json();
      setMaskedKey(d.masked ?? '');
    }
    setApiKey('');
    setApiSecret('');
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
    setApiKey('');
    setApiSecret('');
  }

  async function handleSync() {
    if (!selectedAccountId) return;
    setSyncing(true);
    setSyncResult(null);
    try {
      if (!hasStoredKey && apiKey.trim() && apiSecret.trim()) {
        await saveCurrentKey();
      }

      // Send with or without api_key — server will use stored key if available
      const res = await fetch('/api/broker/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: selectedAccountId }),
      });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(data);
        setTestResult('success');
        router.refresh();
      } else {
        setSyncResult({ processed: 0, imported: 0, skipped: 0, errors: [data.error] });
        setTestResult('error');
      }
    } catch (error) {
      setSyncResult({
        processed: 0,
        imported: 0,
        skipped: 0,
        errors: [error instanceof Error ? error.message : (locale === 'de' ? 'Netzwerkfehler' : 'Network error')],
      });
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

      {/* API credentials */}
      <div>
        <label className="block text-xs font-medium text-white/[0.6]">
          {locale === 'de' ? 'API-Schlüssel' : 'API Key'}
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
          <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label className="sr-only" htmlFor="t212-api-key">
                {locale === 'de' ? 'API-Schlüssel ID' : 'API Key ID'}
              </label>
              <input
                id="t212-api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={locale === 'de' ? 'API-Schlüssel ID' : 'API Key ID'}
                className="block w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
              />
            </div>
            <div>
              <label className="sr-only" htmlFor="t212-api-secret">
                {locale === 'de' ? 'Secret Key' : 'Secret Key'}
              </label>
              <input
                id="t212-api-secret"
                type="password"
                value={apiSecret}
                onChange={(e) => setApiSecret(e.target.value)}
                placeholder={locale === 'de' ? 'Secret Key' : 'Secret Key'}
                className="block w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-sm text-white/[0.9] backdrop-blur-xl focus:border-white/[0.14] focus:outline-none"
              />
            </div>
            <button
              onClick={handleSaveKey}
              disabled={saving || !apiKey.trim() || !apiSecret.trim()}
              className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-sm text-white/[0.6] hover:border-white/[0.14] hover:text-white/[0.9] disabled:opacity-50"
            >
              {saving ? '...' : locale === 'de' ? 'Speichern' : 'Save'}
            </button>
          </div>
        )}
        {testResult === 'error' && (
          <p className="mt-1 text-xs text-[#ef4444]">
            {locale === 'de' ? 'Verbindung fehlgeschlagen. API-Schlüssel ID und Secret Key prüfen.' : 'Connection failed. Check API key ID and secret key.'}
          </p>
        )}
      </div>

      {!hasStoredKey && (
        <div>
          <label className="block text-xs font-medium text-white/[0.6]">
            {locale === 'de' ? 'Trading 212 Umgebung' : 'Trading 212 Environment'}
          </label>
          <GlassSelect
            value={environment}
            onChange={(value) => setEnvironment(value as T212Environment)}
            options={[
              { value: 'live', label: locale === 'de' ? 'Live Konto' : 'Live account' },
              { value: 'demo', label: locale === 'de' ? 'Demo / Paper Trading' : 'Demo / paper trading' },
            ]}
          />
        </div>
      )}

      {/* Sync button */}
      <button
        onClick={handleSync}
        disabled={syncing || (!hasStoredKey && (!apiKey.trim() || !apiSecret.trim())) || !selectedAccountId}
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
