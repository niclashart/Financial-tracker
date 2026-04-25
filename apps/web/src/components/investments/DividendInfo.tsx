import type { DividendData } from '@financeos/core';

interface DividendInfoProps {
  data: DividendData;
}

export function DividendInfo({ data }: DividendInfoProps) {
  const hasDividends = data.annualPayout !== null || data.currentYield !== null;

  if (!hasDividends) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Dividends</h3>
        <p className="text-xs text-slate-400">This stock does not pay dividends.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">Dividends</h3>
      <div className="space-y-2 text-xs">
        {data.currentYield !== null && (
          <div className="flex justify-between">
            <span className="text-slate-500">Yield</span>
            <span className="font-medium text-slate-900">{data.currentYield.toFixed(2)}%</span>
          </div>
        )}
        {data.annualPayout !== null && (
          <div className="flex justify-between">
            <span className="text-slate-500">Annual Payout</span>
            <span className="font-medium text-slate-900">${data.annualPayout.toFixed(2)}</span>
          </div>
        )}
        {data.payoutRatio !== null && (
          <div className="flex justify-between">
            <span className="text-slate-500">Payout Ratio</span>
            <span className="font-medium text-slate-900">{(data.payoutRatio * 100).toFixed(1)}%</span>
          </div>
        )}
        {data.exDate && (
          <div className="flex justify-between">
            <span className="text-slate-500">Ex-Dividend Date</span>
            <span className="font-medium text-slate-900">{data.exDate}</span>
          </div>
        )}
        {data.payDate && (
          <div className="flex justify-between">
            <span className="text-slate-500">Pay Date</span>
            <span className="font-medium text-slate-900">{data.payDate}</span>
          </div>
        )}
      </div>

      {data.history.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-slate-700">Recent Payments</p>
          <div className="space-y-1">
            {data.history.slice(0, 8).map((h, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="text-slate-500">{h.date}</span>
                <span className="font-medium text-emerald-600">+${h.amount.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
