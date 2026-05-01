'use client';

import { useRouter, useSearchParams } from 'next/navigation';

interface DateRangePickerProps {
  from: string;
  to: string;
  locale?: string;
}

interface Preset {
  label: string;
  labelDe: string;
  getRange: () => { from: string; to: string };
}

function toDateStr(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DateRangePicker({ from, to, locale = 'en' }: DateRangePickerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const now = new Date();
  const presets: Preset[] = [
    {
      label: 'This Month',
      labelDe: 'Dieser Monat',
      getRange: () => {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return { from: toDateStr(start), to: toDateStr(end) };
      },
    },
    {
      label: 'Last Month',
      labelDe: 'Letzter Monat',
      getRange: () => {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 1);
        return { from: toDateStr(start), to: toDateStr(end) };
      },
    },
    {
      label: 'Last 3 Months',
      labelDe: 'Letzte 3 Monate',
      getRange: () => {
        const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return { from: toDateStr(start), to: toDateStr(end) };
      },
    },
    {
      label: 'This Year',
      labelDe: 'Dieses Jahr',
      getRange: () => {
        const start = new Date(now.getFullYear(), 0, 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return { from: toDateStr(start), to: toDateStr(end) };
      },
    },
    {
      label: 'Last Year',
      labelDe: 'Letztes Jahr',
      getRange: () => {
        const start = new Date(now.getFullYear() - 1, 0, 1);
        const end = new Date(now.getFullYear(), 0, 1);
        return { from: toDateStr(start), to: toDateStr(end) };
      },
    },
  ];

  function applyRange(newFrom: string, newTo: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('from', newFrom);
    params.set('to', newTo);
    router.push(`/reports?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map((preset) => {
        const range = preset.getRange();
        const active = from === range.from && to === range.to;
        return (
          <button
            key={preset.label}
            onClick={() => applyRange(range.from, range.to)}
            className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[#DA5427] text-white'
                : 'text-white/[0.5] hover:bg-white/[0.06]'
            }`}
          >
            {locale === 'de' ? preset.labelDe : preset.label}
          </button>
        );
      })}

      <div className="flex items-center gap-2 ml-auto">
        <input
          type="date"
          value={from}
          onChange={(e) => applyRange(e.target.value, to)}
          className="rounded border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-xs text-white/[0.7] outline-none focus:border-[#DA5427]/50"
        />
        <span className="text-xs text-white/[0.35]">
          {locale === 'de' ? 'bis' : 'to'}
        </span>
        <input
          type="date"
          value={to}
          onChange={(e) => applyRange(from, e.target.value)}
          className="rounded border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-xs text-white/[0.7] outline-none focus:border-[#DA5427]/50"
        />
      </div>
    </div>
  );
}
