'use client';

import { useState, useRef, useCallback } from 'react';

interface CSVUploadProps {
  onParsed: (data: unknown) => void;
  onError: (error: string) => void;
  locale?: string;
}

export function CSVUpload({ onParsed, onError, locale = 'en' }: CSVUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = useCallback(async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/broker/import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        onError(data.error || 'Upload failed');
        return;
      }

      onParsed(data);
    } catch {
      onError(locale === 'de' ? 'Upload fehlgeschlagen' : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [onParsed, onError, locale]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  }, [upload]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
  }, [upload]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
        dragging
          ? 'border-teal-500 bg-teal-50'
          : 'border-slate-300 hover:border-teal-400 hover:bg-slate-50'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="hidden"
      />
      {uploading ? (
        <p className="text-sm text-slate-600">
          {locale === 'de' ? 'Datei wird verarbeitet…' : 'Processing file…'}
        </p>
      ) : (
        <>
          <p className="text-sm font-medium text-slate-700">
            {locale === 'de' ? 'CSV-Datei hierher ziehen oder klicken' : 'Drag & drop CSV file here, or click to browse'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Trading 212 {locale === 'de' ? 'Export' : 'export'} (Positions, Orders, Dividends)
          </p>
        </>
      )}
    </div>
  );
}
