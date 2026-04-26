'use client';

import { useState } from 'react';
import type { RecurringPeriod } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { SUBSCRIPTION_PRESETS, type SubscriptionPreset } from '@/data/subscription-presets';
import { SubscriptionForm } from './SubscriptionForm';

interface SuggestedSubscriptionsProps {
  existingVendors: string[];
  locale?: string;
}

export function SuggestedSubscriptions({ existingVendors, locale = 'en' }: SuggestedSubscriptionsProps) {
  const [open, setOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<SubscriptionPreset | null>(null);

  const existingLower = new Set(existingVendors.map((v) => v.toLowerCase()));
  const filtered = SUBSCRIPTION_PRESETS.filter(
    (p) => !existingLower.has(p.name.toLowerCase())
  );

  if (filtered.length === 0) return null;

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-sm text-white/50 hover:text-white/70 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="m6 9 6 6 6-6"/>
        </svg>
        {locale === 'de' ? 'Vorschläge' : 'Suggestions'} ({filtered.length})
      </button>

      {open && !selectedPreset && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {filtered.map((preset) => (
            <button
              key={preset.name}
              onClick={() => setSelectedPreset(preset)}
              className="flex items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.03] p-3 text-left hover:border-white/20 transition-colors"
            >
              <CompanyLogo
                src={`https://www.google.com/s2/favicons?domain=${preset.domain}&sz=64`}
                ticker={preset.name}
                alt={preset.name}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-white truncate">{preset.name}</p>
                <p className="text-[10px] text-white/40">
                  {preset.defaultAmount.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
                    style: 'currency',
                    currency: 'EUR',
                  })}
                  {preset.period === 'monthly' ? (locale === 'de' ? '/Mo.' : '/mo')
                    : preset.period === 'yearly' ? (locale === 'de' ? '/Jr.' : '/yr')
                    : (locale === 'de' ? '/Wo.' : '/wk')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && selectedPreset && (
        <div className="mt-3">
          <SubscriptionForm
            locale={locale}
            prefill={{
              vendor_name: selectedPreset.name,
              amount: selectedPreset.defaultAmount,
              period: selectedPreset.period,
              category: selectedPreset.category,
              domain: selectedPreset.domain,
            }}
            onCancel={() => setSelectedPreset(null)}
          />
        </div>
      )}
    </div>
  );
}
