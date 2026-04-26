'use client';

import { useEffect } from 'react';

interface BrokerAccount {
  account_id: string;
  has_key: boolean;
}

let hasRunAutoBrokerSync = false;

export function AutoBrokerSync() {
  useEffect(() => {
    if (hasRunAutoBrokerSync) return;
    hasRunAutoBrokerSync = true;

    async function syncAccountsWithStoredKeys() {
      try {
        const keysRes = await fetch('/api/broker/api-key');
        if (!keysRes.ok) return;

        const accounts = (await keysRes.json()) as BrokerAccount[];

        for (const account of accounts) {
          if (!account.has_key) continue;

          await fetch('/api/broker/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ account_id: account.account_id }),
          });
        }
      } catch (error) {
        console.warn('Automatic broker sync failed:', error);
      }
    }

    void syncAccountsWithStoredKeys();
  }, []);

  return null;
}
