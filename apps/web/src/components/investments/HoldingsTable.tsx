import type { InvestmentHolding } from '@financeos/core';

interface HoldingsTableProps {
  holdings: InvestmentHolding[];
}

export function HoldingsTable({ holdings }: HoldingsTableProps) {
  if (holdings.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-400">No investment holdings yet. Add your holdings to track your portfolio.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-900">Holdings</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400">
              <th className="px-5 py-2 font-medium">Ticker</th>
              <th className="px-5 py-2 font-medium">Name</th>
              <th className="px-5 py-2 font-medium text-right">Shares</th>
              <th className="px-5 py-2 font-medium text-right">Avg Cost</th>
              <th className="px-5 py-2 font-medium text-right">Current</th>
              <th className="px-5 py-2 font-medium text-right">Value</th>
              <th className="px-5 py-2 font-medium text-right">P/L</th>
              <th className="px-5 py-2 font-medium">Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {holdings.map((h) => {
              const value = h.shares * (h.current_price ?? h.avg_cost_basis ?? 0);
              const cost = h.shares * (h.avg_cost_basis ?? 0);
              const pl = h.current_price && h.avg_cost_basis ? value - cost : null;
              const plPercent = pl !== null && cost > 0 ? (pl / cost) * 100 : null;
              return (
                <tr key={h.id} className="hover:bg-slate-50">
                  <td className="px-5 py-2.5 font-semibold text-slate-900">{h.ticker}</td>
                  <td className="px-5 py-2.5 text-slate-600">{h.name ?? '—'}</td>
                  <td className="px-5 py-2.5 text-right text-slate-600">{h.shares}</td>
                  <td className="px-5 py-2.5 text-right text-slate-600">
                    ${h.avg_cost_basis?.toFixed(2) ?? '—'}
                  </td>
                  <td className="px-5 py-2.5 text-right text-slate-600">
                    ${h.current_price?.toFixed(2) ?? '—'}
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium text-slate-900">
                    ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className={`px-5 py-2.5 text-right font-medium ${pl !== null ? (pl >= 0 ? 'text-emerald-600' : 'text-red-600') : 'text-slate-400'}`}>
                    {pl !== null ? `${pl >= 0 ? '+' : ''}$${pl.toFixed(2)}` : '—'}
                    {plPercent !== null && (
                      <span className="ml-1">({plPercent >= 0 ? '+' : ''}{plPercent.toFixed(1)}%)</span>
                    )}
                  </td>
                  <td className="px-5 py-2.5 capitalize text-slate-500">{h.asset_type.replace('_', ' ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
