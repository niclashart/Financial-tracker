'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface BrokerAccount {
  account_id: string;
  has_key: boolean;
}

let hasRunAutoBrokerSync = false;

export function AutoBrokerSync() {
  const router = useRouter();

  useEffect(() => {
    if (hasRunAutoBrokerSync) return;
    hasRunAutoBrokerSync = true;

    async function syncAccountsWithStoredKeys() {
      try {
        const keysRes = await fetch('/api/broker/api-key');
        if (!keysRes.ok) return;

        const accounts = (await keysRes.json()) as BrokerAccount[];
        let synced = false;

        for (const account of accounts) {
          if (!account.has_key) continue;

          const syncRes = await fetch('/api/broker/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ account_id: account.account_id }),
          });
          synced = synced || syncRes.ok;
        }

        if (synced) {
          router.refresh();
        }
      } catch (error) {
        console.warn('Automatic broker sync failed:', error);
      }
    }

    void syncAccountsWithStoredKeys();
  }, [router]);

  return null;
}
