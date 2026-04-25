'use client';

import { useState, useRef, useEffect } from 'react';
import type { TickerSearchResult } from '@financeos/core';

interface TickerSearchProps {
  onSelect: (result: TickerSearchResult) => void;
}

export function TickerSearch({ onSelect }: TickerSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.length < 1) {
      setResults([]);
      setOpen(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/stock/lookup?query=${encodeURIComponent(value)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
  }

  function handleSelect(result: TickerSearchResult) {
    setQuery(`${result.symbol} — ${result.name}`);
    setOpen(false);
    onSelect(result);
  }

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="Search ticker (e.g. AAPL)"
        required
        className="block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm pr-8 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
      />
      {loading && (
        <div className="absolute right-2 top-2 h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
      )}
      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white shadow-lg">
          {results.map((r) => (
            <button
              key={r.symbol}
              type="button"
              onClick={() => handleSelect(r)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50"
            >
              <span className="font-semibold text-slate-900">{r.symbol}</span>
              <span className="flex-1 truncate text-slate-500">{r.name}</span>
              <span className="text-xs text-slate-400">{r.exchange}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
