import type { InsurancePolicy } from '@financeos/core';

interface PolicyListProps {
  policies: InsurancePolicy[];
}

const INSURANCE_ICONS: Record<string, string> = {
  health: '🏥',
  auto: '🚗',
  home: '🏠',
  life: '❤️',
  umbrella: '☂️',
  disability: '♿',
  travel: '✈️',
};

export function PolicyList({ policies }: PolicyListProps) {
  if (policies.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-400">No insurance policies yet. Add one manually or use the AI Policy Interpreter.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-900">Insurance Policies</h3>
      </div>
      <div className="divide-y divide-slate-100">
        {policies.map((policy) => (
          <div key={policy.id} className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="text-lg">{INSURANCE_ICONS[policy.type] ?? '📋'}</span>
              <div>
                <p className="text-sm font-medium text-slate-900">{policy.provider}</p>
                <p className="text-[10px] capitalize text-slate-400">{policy.type} Insurance</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-900">
                ${policy.coverage_limit?.toLocaleString() ?? '—'}
              </p>
              <p className="text-[10px] text-slate-400">
                ${policy.premium_monthly?.toFixed(2) ?? '—'}/mo
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
