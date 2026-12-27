'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function DividendSyncButton({ locale = 'en' }: { locale?: string }) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const de = locale === 'de';

  async function handleSync() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await fetch('/api/dividends/sync', { method: 'POST' });
      if (!res.ok) throw new Error(`Dividend sync failed with ${res.status}`);
      const { created } = (await res.json()) as { created: number };
      setMessage({ text: de ? `${created} Dividenden gebucht` : `${created} dividends recorded`, failed: false });
      router.refresh();
    } catch (error) {
      console.error(error);
      setMessage({
        text: de ? 'Dividenden konnten nicht gebucht werden. Versuche es erneut.' : 'Could not record dividends. Try again.',
        failed: true,
      });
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
        {syncing ? (de ? 'Wird gebucht...' : 'Recording...') : (de ? 'Dividenden buchen' : 'Record dividends')}
      </button>
      {message && (
        <span role="status" className={`text-xs ${message.failed ? 'text-[#ef4444]' : 'text-[#4ADE80]'}`}>
          {message.text}
        </span>
      )}
    </div>
  );
}
