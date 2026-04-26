'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface DetectButtonProps {
  locale?: string;
}

export function DetectButton({ locale = 'en' }: DetectButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDetect = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/recurring/detect', { method: 'POST' });
      const detected = await res.json();

      if (detected.length === 0) {
        alert(locale === 'de' ? 'Keine neuen Abonnements gefunden' : 'No new subscriptions detected');
        return;
      }

      for (const item of detected) {
        await fetch('/api/recurring', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item),
        });
      }
      router.refresh();
    } catch {
      alert('Detection failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleDetect}
      disabled={loading}
      className="rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
    >
      {loading
        ? (locale === 'de' ? 'Scanne...' : 'Scanning...')
        : (locale === 'de' ? 'Erkennen' : 'Detect')}
    </button>
  );
}
