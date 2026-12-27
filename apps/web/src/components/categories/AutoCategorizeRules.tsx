'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Category, CategoryRule } from '@financeos/core';
import { categoryLabel } from '@/lib/category-label';

interface AutoCategorizeRulesProps {
  categories: Category[];
  initialRules: CategoryRule[];
  locale?: string;
}

export function AutoCategorizeRules({ categories, initialRules, locale = 'en' }: AutoCategorizeRulesProps) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [vendorPattern, setVendorPattern] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/categories/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendor_pattern: vendorPattern, category_id: categoryId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed');
      }
      const rule = await res.json();
      setRules((prev) => [...prev, rule]);
      setVendorPattern('');
      setCategoryId('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/categories/rules?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed');
      }
      setRules((prev) => prev.filter((r) => r.id !== id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#ef4444] font-mono">{error}</div>
      )}

      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2">
        <div className="min-w-[160px] flex-1">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Händler-Muster' : 'Vendor Pattern'}
          </label>
          <input
            type="text"
            value={vendorPattern}
            onChange={(e) => setVendorPattern(e.target.value)}
            required
            placeholder={locale === 'de' ? 'z.B. amazon' : 'e.g. amazon'}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] transition-all"
          />
        </div>
        <div className="min-w-[140px]">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Kategorie' : 'Category'}
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] transition-all"
          >
            <option value="">{locale === 'de' ? 'Auswählen' : 'Select'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.icon} {categoryLabel(c.name, locale)}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-1.5 text-sm active:scale-[0.98] transition-all"
        >
          {locale === 'de' ? 'Regel hinzufügen' : 'Add Rule'}
        </button>
      </form>

      {rules.length > 0 && (
        <div className="space-y-1">
          {rules.map((rule) => {
            const cat = catMap[rule.category_id];
            return (
              <div key={rule.id} className="flex items-center justify-between px-3 py-2 hover:bg-white/[0.03] transition-all">
                <div className="flex items-center gap-2">
                  <code className="text-xs text-white/[0.6] bg-white/[0.04] px-2 py-0.5 rounded">{rule.vendor_pattern}</code>
                  <span className="text-xs text-white/[0.35]">→</span>
                  <span className="text-sm text-white/[0.9]">{cat ? `${cat.icon} ${categoryLabel(cat.name, locale)}` : '?'}</span>
                </div>
                <button
                  onClick={() => handleDelete(rule.id)}
                  className="text-xs text-[#ef4444]/60 hover:text-[#ef4444] transition-colors"
                >
                  {locale === 'de' ? 'Löschen' : 'Delete'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {rules.length === 0 && (
        <p className="text-xs text-white/[0.35]">
          {locale === 'de'
            ? 'Keine Regeln. Fügen Sie Regeln hinzu, um Transaktionen automatisch zu kategorisieren.'
            : 'No rules yet. Add vendor patterns to auto-categorize transactions.'}
        </p>
      )}
    </div>
  );
}
