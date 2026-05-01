'use client';

import { useRouter } from 'next/navigation';

interface TaxYearSelectorProps {
  year: number;
  locale?: string;
}

export function TaxYearSelector({ year, locale }: TaxYearSelectorProps) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={() => router.push(`/tax?year=${year - 1}`)}
        className="text-white/[0.4] hover:text-white/[0.9] transition-colors text-lg px-1"
        aria-label={locale === 'de' ? 'Vorheriges Jahr' : 'Previous year'}
      >
        &larr;
      </button>
      <span className="font-mono text-lg text-white">{year}</span>
      <button
        onClick={() => router.push(`/tax?year=${year + 1}`)}
        className="text-white/[0.4] hover:text-white/[0.9] transition-colors text-lg px-1"
        aria-label={locale === 'de' ? 'Naechstes Jahr' : 'Next year'}
      >
        &rarr;
      </button>
    </div>
  );
}
