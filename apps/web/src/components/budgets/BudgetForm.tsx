'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { categoryLabel } from '@/lib/category-label';

const CATEGORIES = [
  'Groceries', 'Dining', 'Transport', 'Utilities', 'Entertainment',
  'Shopping', 'Healthcare', 'Education', 'Housing', 'Insurance',
  'Subscriptions', 'Travel', 'Income', 'Other',
];

function currentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

interface BudgetFormProps {
  locale?: string;
  currency?: string;
}

export function BudgetForm({ locale = 'en' }: BudgetFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [limit, setLimit] = useState('');
  const [loading, setLoading] = useState(false);
  const month = currentMonthKey();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, monthly_limit: parseFloat(limit), month }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        alert(error);
        return;
      }
      setOpen(false);
      setLimit('');
      router.refresh();
    } catch {
      alert(locale === 'de' ? 'Budget konnte nicht angelegt werden.' : 'Failed to create budget');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-[16px] border border-dashed border-white/20 bg-white/[0.02] p-5 text-white/40 hover:text-white/60 hover:border-white/30 transition-colors w-full"
      >
        + {locale === 'de' ? 'Budget hinzufügen' : 'Add Budget'}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white"
      >
        {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c, locale)}</option>)}
      </select>
      <input
        type="number"
        step="0.01"
        min="0"
        value={limit}
        onChange={(e) => setLimit(e.target.value)}
        placeholder={locale === 'de' ? 'Monatslimit' : 'Monthly limit'}
        required
        className="w-full rounded-[12px] border border-white/[0.08] bg-white/[0.05] px-4 py-2.5 text-sm text-white placeholder:text-white/30"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="flex-1 rounded-[12px] bg-[#DA5427] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {locale === 'de' ? 'Erstellen' : 'Create'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-[12px] border border-white/[0.08] px-4 py-2 text-sm text-white/60">
          {locale === 'de' ? 'Abbrechen' : 'Cancel'}
        </button>
      </div>
    </form>
  );
}
