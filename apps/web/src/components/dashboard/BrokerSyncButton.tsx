'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BrokerSyncResult } from '@/lib/trading212/types';

interface BrokerAccount {
  account_id: string;
  has_key: boolean;
}

interface BrokerSyncButtonProps {
  locale?: string;
}

export function BrokerSyncButton({ locale = 'en' }: BrokerSyncButtonProps) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  async function handleSync() {
    setSyncing(true);
    setMessage(null);
    setHasError(false);

    try {
      const keysRes = await fetch('/api/broker/api-key');
      if (!keysRes.ok) throw new Error(locale === 'de' ? 'API-Schlüssel konnten nicht geladen werden.' : 'Could not load API keys.');

      const accounts = (await keysRes.json()) as BrokerAccount[];
      let syncedAccounts = 0;
      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const account of accounts) {
        if (!account.has_key) continue;

        syncedAccounts++;
        const syncRes = await fetch('/api/broker/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ account_id: account.account_id }),
        });
        const syncData = (await syncRes.json()) as Partial<BrokerSyncResult> & { error?: string };

        if (!syncRes.ok) {
          errors.push(syncData.error ?? (locale === 'de' ? 'Sync fehlgeschlagen.' : 'Sync failed.'));
          continue;
        }

        imported += syncData.imported ?? 0;
        skipped += syncData.skipped ?? 0;
        errors.push(...(syncData.errors ?? []));
      }

      if (syncedAccounts === 0) {
        setHasError(true);
        setMessage(locale === 'de' ? 'Kein gespeicherter Trading 212 API-Schlüssel gefunden.' : 'No saved Trading 212 API key found.');
        return;
      }

      setHasError(errors.length > 0);
      setMessage(
        locale === 'de'
          ? `${imported} importiert, ${skipped} übersprungen`
          : `${imported} imported, ${skipped} skipped`,
      );
      router.refresh();
    } catch (error) {
      setHasError(true);
      setMessage(error instanceof Error ? error.message : (locale === 'de' ? 'Sync fehlgeschlagen.' : 'Sync failed.'));
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleSync}
        disabled={syncing}
        className="rounded-lg bg-[#DA5427] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#f26b42] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {syncing
          ? (locale === 'de' ? 'Synchronisiert...' : 'Syncing...')
          : (locale === 'de' ? 'Trading 212 synchronisieren' : 'Sync Trading 212')}
      </button>
      {message && (
        <span className={`text-xs ${hasError ? 'text-yellow-300' : 'text-[#4ADE80]'}`}>
          {message}
        </span>
      )}
    </div>
  );
}
