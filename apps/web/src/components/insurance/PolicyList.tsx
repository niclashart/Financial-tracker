import type { InsurancePolicy } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface PolicyListProps {
  policies: InsurancePolicy[];
  currency?: string;
  locale?: string;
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

export function PolicyList({ policies, currency = 'USD', locale = 'en' }: PolicyListProps) {
  if (policies.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl">
        <p className="text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Noch keine Versicherungen. Füge eine manuell hinzu oder nutze den KI-Interpreter.'
            : 'No insurance policies yet. Add one manually or use the AI Policy Interpreter.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <div className="border-t border-white/[0.04] px-5 py-3">
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Versicherungen' : 'Insurance Policies'}
        </h3>
      </div>
      <div className="divide-y divide-white/[0.04]">
        {policies.map((policy) => (
          <div key={policy.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <span className="text-lg">{INSURANCE_ICONS[policy.type] ?? '📋'}</span>
              <div>
                <p className="text-sm font-medium text-white/[0.9]">{policy.provider}</p>
                <p className="text-[10px] capitalize text-white/[0.35]">
                  {locale === 'de'
                    ? `${policy.type === 'health' ? 'Kranken' : policy.type === 'auto' ? 'Kfz' : policy.type === 'home' ? 'Hausrat' : policy.type === 'life' ? 'Lebens' : policy.type}-Versicherung`
                    : `${policy.type} Insurance`}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-white/[0.9]">
                {policy.coverage_limit != null ? formatCurrency(policy.coverage_limit, currency, locale) : '—'}
              </p>
              <p className="text-[10px] text-white/[0.35]">
                {policy.premium_monthly != null ? `${formatCurrency(policy.premium_monthly, currency, locale)}/${locale === 'de' ? 'Mo.' : 'mo'}` : '—'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
