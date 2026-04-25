'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { CSVUpload } from '@/components/investments/CSVUpload';
import { ImportReviewTable } from '@/components/investments/ImportReviewTable';
import type { ImportPreview, ImportRow } from '@/lib/trading212/types';

interface CSVImportClientProps {
  locale?: string;
}

interface Account {
  id: string;
  name: string;
  currency: string;
}

export function CSVImportClient({ locale = 'en' }: CSVImportClientProps) {
  const router = useRouter();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleParsed = useCallback(async (data: unknown) => {
    const parsed = data as ImportPreview;
    setPreview(parsed);
    setError(null);

    const res = await fetch('/api/broker/accounts');
    if (res.ok) {
      const accs = await res.json();
      setAccounts(accs);
    }
  }, []);

  const handleConfirm = useCallback(async (
    accountId: string,
    rows: ImportRow[],
    type: string,
    fileName: string,
  ) => {
    const res = await fetch('/api/broker/import/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_id: accountId, rows, type, file_name: fileName }),
    });

    const result = await res.json();

    if (!res.ok) {
      setError(result.error || 'Import failed');
      return;
    }

    setSuccess(
      locale === 'de'
        ? `${result.imported} Datensätze importiert${result.skipped > 0 ? `, ${result.skipped} übersprungen` : ''}`
        : `${result.imported} records imported${result.skipped > 0 ? `, ${result.skipped} skipped` : ''}`,
    );
    setPreview(null);

    router.refresh();
  }, [locale, router]);

  return (
    <div className="space-y-6">
      {success && (
        <div className="rounded-lg bg-[#4ADE80]/10 p-4 text-sm text-[#4ADE80]">
          {success}
          <button onClick={() => setSuccess(null)} className="ml-3 text-[#4ADE80]/60 hover:text-[#4ADE80]">
            {locale === 'de' ? 'Schließen' : 'Dismiss'}
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-[#ef4444]/10 p-4 text-sm text-[#ef4444]">
          {error}
          <button onClick={() => setError(null)} className="ml-3 text-[#ef4444]/60 hover:text-[#ef4444]">
            {locale === 'de' ? 'Schließen' : 'Dismiss'}
          </button>
        </div>
      )}

      {preview ? (
        <ImportReviewTable
          preview={preview}
          accounts={accounts}
          onConfirm={handleConfirm}
          onCancel={() => setPreview(null)}
          locale={locale}
        />
      ) : (
        <CSVUpload
          onParsed={handleParsed}
          onError={setError}
          locale={locale}
        />
      )}
    </div>
  );
}
