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
      className={`cursor-pointer rounded-[20px] border-2 border-dashed p-10 text-center backdrop-blur-xl transition-all duration-300 ${
        dragging
          ? 'border-white/[0.2] bg-white/[0.06]'
          : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.14] hover:bg-white/[0.06]'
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
        <p className="text-sm text-white/[0.6]">
          {locale === 'de' ? 'Datei wird verarbeitet…' : 'Processing file…'}
        </p>
      ) : (
        <>
          <p className="text-sm font-medium text-white/[0.9]">
            {locale === 'de' ? 'CSV-Datei hierher ziehen oder klicken' : 'Drag & drop CSV file here, or click to browse'}
          </p>
          <p className="mt-2 text-xs text-white/[0.35]">
            Trading 212 {locale === 'de' ? 'Export' : 'export'} (Positions, Orders, Dividends)
          </p>
        </>
      )}
    </div>
  );
}
