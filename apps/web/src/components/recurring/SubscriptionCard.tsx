'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RecurringItem } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';
import { SubscriptionForm } from './SubscriptionForm';

interface SubscriptionCardProps {
  item: RecurringItem;
  currency: string;
  locale?: string;
}

export function SubscriptionCard({ item, currency, locale = 'en' }: SubscriptionCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency,
  });

  const yearlyTotal = item.period === 'weekly' ? item.amount * 52
    : item.period === 'monthly' ? item.amount * 12
    : item.amount;

  const handleDelete = async () => {
    if (!confirm(locale === 'de' ? 'Wirklich löschen?' : 'Delete this subscription?')) return;
    await fetch(`/api/recurring?id=${item.id}`, { method: 'DELETE' });
    router.refresh();
  };

  if (editing) {
    return (
      <SubscriptionForm
        locale={locale}
        initialData={item}
        onCancel={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex items-start gap-3">
        <CompanyLogo
          src={item.logo_url}
          ticker={item.vendor_name}
          alt={item.vendor_name}
          size="md"
        />
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-white truncate">{item.vendor_name}</h3>
          <p className="text-xs text-white/40 mt-0.5">
            {item.period === 'weekly' ? (locale === 'de' ? 'Wöchentlich' : 'Weekly')
              : item.period === 'monthly' ? (locale === 'de' ? 'Monatlich' : 'Monthly')
              : (locale === 'de' ? 'Jährlich' : 'Yearly')} · {fmt(item.amount)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setEditing(true)}
            className="text-white/30 hover:text-white/60 p-1"
            title={locale === 'de' ? 'Bearbeiten' : 'Edit'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
              <path d="m15 5 4 4"/>
            </svg>
          </button>
          <button
            onClick={handleDelete}
            className="text-white/30 hover:text-red-400 p-1"
            title={locale === 'de' ? 'Löschen' : 'Delete'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </button>
        </div>
      </div>
      <div className="mt-3 flex justify-between text-xs text-white/50">
        <span>{locale === 'de' ? 'Jährlich' : 'Yearly'}: {fmt(yearlyTotal)}</span>
        {item.next_due_date && (
          <span>{locale === 'de' ? 'Nächste' : 'Next'}: {new Date(item.next_due_date + 'T00:00:00').toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US')}</span>
        )}
      </div>
    </div>
  );
}
