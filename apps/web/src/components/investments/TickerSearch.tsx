'use client';

import { useState, useRef, useEffect } from 'react';
import type { TickerSearchResult } from '@financeos/core';
import { CompanyLogo } from './CompanyLogo';

interface TickerSearchProps {
  onSelect: (result: TickerSearchResult) => void;
  locale?: string;
}

function TickerLogo({ result, size = 'sm' }: { result: TickerSearchResult; size?: 'sm' | 'md' }) {
  return (
    <CompanyLogo
      src={result.logo ?? result.thumbnail}
      ticker={result.symbol}
      alt={result.name}
      size={size}
    />
  );
}

export function TickerSearch({ onSelect, locale = 'en' }: TickerSearchProps) {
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
        placeholder={locale === 'de' ? 'Ticker suchen (z. B. AAPL)' : 'Search ticker (e.g. AAPL)'}
        required
        className="mt-1 block w-full rounded-md border border-white/[0.12] bg-[#1f1f1f] px-3 py-1.5 pr-8 text-sm text-white placeholder:text-white/[0.35] focus:border-white/[0.24] focus:ring-2 focus:ring-white/[0.2]"
      />
      {loading && (
        <div className="absolute right-2 top-2 h-4 w-4 animate-spin rounded-full border-2 border-[#DA5427] border-t-transparent" />
      )}

      {selected && (
        <div className="mt-1.5 flex items-center gap-2.5 rounded-md border border-[#DA5427]/20 bg-[#DA5427]/10 px-3 py-2">
          <TickerLogo result={selected} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white/[0.9]">{selected.symbol}</p>
            <p className="truncate text-xs text-white/[0.6]">{selected.name}</p>
          </div>
          <span className="text-xs text-white/[0.5]">{selected.exchange}</span>
        </div>
      )}

      {topResult && !selected && (
        <button
          type="button"
          onClick={() => handleSelect(topResult)}
          className="mt-1.5 flex w-full items-center gap-2.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-left transition-colors hover:border-[#DA5427]/30 hover:bg-[#DA5427]/10"
        >
          <TickerLogo result={topResult} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white/[0.9]">{topResult.name}</p>
            <p className="text-xs text-white/[0.5]">{topResult.exchange}</p>
          </div>
          <span className="text-xs text-white/[0.5]">Enter ↵</span>
        </button>
      )}

      {open && results.length > 0 && (
        <div className="mt-1 max-h-56 w-full overflow-auto rounded-md border border-white/[0.12] bg-[#202020] shadow-xl">
          {results.map((r, i) => (
            <button
              key={`${r.symbol ?? i}`}
              type="button"
              onClick={() => handleSelect(r)}
              className="flex w-full items-center gap-3 border-b border-white/[0.06] px-3 py-2 text-left text-sm last:border-b-0 hover:bg-white/[0.06]"
            >
              <TickerLogo result={r} />
              <span className="w-16 shrink-0 font-semibold text-white/[0.9]">{r.symbol}</span>
              <span className="min-w-0 flex-1 truncate text-white/[0.6]">{r.name}</span>
              <span className="text-xs text-white/[0.5]">{r.exchange}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
