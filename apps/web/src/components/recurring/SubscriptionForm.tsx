'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RecurringItem, RecurringPeriod } from '@financeos/core';

interface SubscriptionFormPrefill {
  vendor_name: string;
  amount: number;
  period: RecurringPeriod;
  category: string;
}

interface SubscriptionFormProps {
  locale?: string;
  initialData?: RecurringItem;
  prefill?: SubscriptionFormPrefill;
  onCancel?: () => void;
}

export function SubscriptionForm({ locale = 'en', initialData, prefill, onCancel }: SubscriptionFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [vendorName, setVendorName] = useState(initialData?.vendor_name ?? prefill?.vendor_name ?? '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() ?? prefill?.amount?.toString() ?? '');
  const [category, setCategory] = useState(initialData?.category ?? prefill?.category ?? '');
  const [period, setPeriod] = useState<RecurringPeriod>(initialData?.period ?? prefill?.period ?? 'monthly');
  const [nextDueDate, setNextDueDate] = useState(initialData?.next_due_date ?? '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        ...(isEdit ? { id: initialData!.id } : {}),
        vendor_name: vendorName,
        amount: parseFloat(amount),
        category: category || null,
        period,
        next_due_date: nextDueDate || null,
      };

      const res = await fetch('/api/recurring', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }

      if (onCancel) onCancel();
      router.refresh();
    } catch {
      alert(isEdit ? 'Failed to update' : 'Failed to create');
    } finally {
      setLoading(false);
    }
  };

  const periods: { value: RecurringPeriod; label: string }[] = [
    { value: 'weekly', label: locale === 'de' ? 'Wöchentlich' : 'Weekly' },
    { value: 'monthly', label: locale === 'de' ? 'Monatlich' : 'Monthly' },
    { value: 'yearly', label: locale === 'de' ? 'Jährlich' : 'Yearly' },
  ];

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          value={vendorName}
          onChange={(e) => setVendorName(e.target.value)}
          placeholder={locale === 'de' ? 'Anbieter' : 'Vendor name'}
          required
          className="col-span-2 rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={locale === 'de' ? 'Betrag' : 'Amount'}
          required
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as RecurringPeriod)}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
        >
          {periods.map((p) => (
            <option key={p.value} value={p.value} className="bg-[#1a1a2e]">{p.label}</option>
          ))}
        </select>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder={locale === 'de' ? 'Kategorie' : 'Category'}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
        />
        <input
          type="date"
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
          className="rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {isEdit
            ? (locale === 'de' ? 'Speichern' : 'Save')
            : (locale === 'de' ? 'Hinzufügen' : 'Add')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
            {locale === 'de' ? 'Abbrechen' : 'Cancel'}
          </button>
        )}
      </div>
    </form>
  );
}
