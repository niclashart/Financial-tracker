'use client';

import { useState, useRef, useEffect } from 'react';
import type { TickerSearchResult } from '@financeos/core';

interface TickerSearchProps {
  onSelect: (result: TickerSearchResult) => void;
}

function TickerLogo({ ticker, thumbnail, size = 'sm' }: { ticker: string | undefined; thumbnail: string | null | undefined; size?: 'sm' | 'md' }) {
  const px = size === 'sm' ? 24 : 32;
  const [imgError, setImgError] = useState(false);
  const safeTicker = ticker ?? '?';

  if (thumbnail && !imgError) {
    return (
      <img
        src={thumbnail}
        alt=""
        width={px}
        height={px}
        className="rounded object-cover"
        onError={() => setImgError(true)}
      />
    );
  }

  const colors = [
    'bg-teal-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500',
    'bg-rose-500', 'bg-indigo-500', 'bg-emerald-500', 'bg-cyan-500',
  ];
  const colorIndex = safeTicker.charCodeAt(0) % colors.length;

  return (
    <div
      className={`${colors[colorIndex]} flex items-center justify-center rounded text-xs font-bold text-white`}
      style={{ width: px, height: px }}
    >
      {safeTicker.charAt(0).toUpperCase()}
    </div>
  );
}

export function TickerSearch({ onSelect }: TickerSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<TickerSearchResult | null>(null);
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
    setSelected(null);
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
    setQuery(result.symbol);
    setSelected(result);
    setOpen(false);
    onSelect(result);
  }

  const topResult = !selected && results.length > 0 ? results[0] : null;

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="Search ticker (e.g. AAPL)"
        required
        className="block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm pr-8 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
      />
      {loading && (
        <div className="absolute right-2 top-2 h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
      )}

      {selected && (
        <div className="mt-1.5 flex items-center gap-2.5 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 dark:border-teal-800 dark:bg-teal-950">
          <TickerLogo ticker={selected.symbol} thumbnail={selected.thumbnail} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{selected.symbol}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{selected.name}</p>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500">{selected.exchange}</span>
        </div>
      )}

      {topResult && !selected && (
        <button
          type="button"
          onClick={() => handleSelect(topResult)}
          className="mt-1.5 flex w-full items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left transition-colors hover:border-teal-300 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-teal-700 dark:hover:bg-teal-950"
        >
          <TickerLogo ticker={topResult.symbol} thumbnail={topResult.thumbnail} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{topResult.name}</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">{topResult.exchange}</p>
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500">Enter ↵</span>
        </button>
      )}

      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
          {results.map((r, i) => (
            <button
              key={`${r.symbol ?? i}`}
              type="button"
              onClick={() => handleSelect(r)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <TickerLogo ticker={r.symbol} thumbnail={r.thumbnail} />
              <span className="font-semibold text-slate-900 dark:text-slate-100">{r.symbol}</span>
              <span className="flex-1 truncate text-slate-500 dark:text-slate-400">{r.name}</span>
              <span className="text-xs text-slate-400 dark:text-slate-500">{r.exchange}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
