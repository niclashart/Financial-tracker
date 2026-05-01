'use client';

interface TaxExportButtonProps {
  year: number;
  income: number;
  dividends: number;
  shortTermGains: number;
  longTermGains: number;
  unrealizedGains: number;
  currency?: string;
  locale?: string;
}

export function TaxExportButton({
  year,
  income,
  dividends,
  shortTermGains,
  longTermGains,
  unrealizedGains,
  currency = 'USD',
  locale = 'en',
}: TaxExportButtonProps) {
  const handleExport = () => {
    const rows = [
      { category: locale === 'de' ? 'Einnahmen' : 'Income', amount: income },
      { category: locale === 'de' ? 'Dividenden' : 'Dividends', amount: dividends },
      { category: locale === 'de' ? 'Kurzfristige Gewinne' : 'Short-term Gains', amount: shortTermGains },
      { category: locale === 'de' ? 'Langfristige Gewinne' : 'Long-term Gains', amount: longTermGains },
      { category: locale === 'de' ? 'Nicht realisierte Gewinne' : 'Unrealized Gains', amount: unrealizedGains },
    ];

    const header = `Category,Amount (${currency})`;
    const csvRows = rows.map((r) => `${r.category},${r.amount.toFixed(2)}`);
    const csv = [header, ...csvRows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `tax-summary-${year}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex justify-end">
      <button
        onClick={handleExport}
        className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-2 text-sm transition-colors"
      >
        {locale === 'de' ? `Steuerdaten ${year} exportieren (CSV)` : `Export Tax Data ${year} (CSV)`}
      </button>
    </div>
  );
}
