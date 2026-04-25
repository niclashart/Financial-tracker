'use client';

import { useState, useRef, useEffect } from 'react';

interface GlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function GlassSelect({ value, onChange, options, placeholder = 'Select...' }: GlassSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mt-1 flex w-full items-center justify-between bg-white/[0.03] border border-white/[0.08] px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2]"
      >
        <span className={selected ? 'text-white/[0.9]' : 'text-white/[0.3]'}>
          {selected?.label ?? placeholder}
        </span>
        <svg
          className={`h-4 w-4 text-white/[0.4] transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full overflow-auto rounded-md border border-white/[0.08] bg-[#1a1a2e]/95 backdrop-blur-xl shadow-lg max-h-60">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`flex w-full items-center px-3 py-2 text-left text-sm hover:bg-white/[0.06] ${
                opt.value === value ? 'text-[#DA5427] font-medium' : 'text-white/[0.8]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
