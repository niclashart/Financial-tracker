interface MissingRatesNoticeProps {
  currencies: string[];
  locale?: string;
}

/** Totals leave out amounts that cannot be converted, so the page has to say so. */
export function MissingRatesNotice({ currencies, locale = 'en' }: MissingRatesNoticeProps) {
  if (currencies.length === 0) return null;
  const list = currencies.join(', ');

  return (
    <p role="status" className="rounded-xl border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-4 py-3 text-sm text-white/[0.8]">
      {locale === 'de'
        ? `Für ${list} ist gerade kein Wechselkurs verfügbar. Beträge in dieser Währung fehlen in den Summen. Lade die Seite später neu.`
        : `No exchange rate is available for ${list} right now. Amounts in that currency are missing from the totals. Reload the page later.`}
    </p>
  );
}
