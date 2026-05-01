'use client';

import { formatCurrency } from '@/lib/format';

interface TopVendorsListProps {
  vendors: { name: string; total: number; count: number }[];
  currency?: string;
  locale?: string;
}

export function TopVendorsList({ vendors, currency = 'USD', locale = 'en' }: TopVendorsListProps) {
  const maxTotal = vendors.length > 0 ? vendors[0].total : 0;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">
            {locale === 'de' ? 'Top Empfänger' : 'Top Vendors'}
          </h3>
          <p className="mt-1 text-[11px] text-white/[0.4]">
            {locale === 'de'
              ? `${vendors.length} Empfänger im Zeitraum`
              : `${vendors.length} vendors in period`}
          </p>
        </div>
      </div>

      {vendors.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/[0.4]">
          {locale === 'de' ? 'Keine Ausgaben gefunden.' : 'No expenses found.'}
        </p>
      ) : (
        <div className="space-y-3">
          {vendors.map((vendor) => {
            const pct = maxTotal > 0 ? (vendor.total / maxTotal) * 100 : 0;
            return (
              <div key={vendor.name}>
                <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                  <span className="truncate text-white/[0.7]">{vendor.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-white/[0.35]">
                      {vendor.count}x
                    </span>
                    <span className="font-mono text-white/[0.55]">
                      {formatCurrency(vendor.total, currency, locale)}
                    </span>
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#DA5427]"
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
