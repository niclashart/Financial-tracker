'use client';

import type { Category } from '@financeos/core';
import { categoryLabel } from '@/lib/category-label';

interface CategoryPickerProps {
  categories: Category[];
  value: string;
  onChange: (name: string) => void;
  direction?: 'expense' | 'income';
  locale?: string;
}

export function CategoryPicker({ categories, value, onChange, direction = 'expense', locale = 'en' }: CategoryPickerProps) {
  const filtered = categories.filter((c) => {
    if (direction === 'expense') return c.type === 'expense' || c.type === 'both';
    return c.type === 'income' || c.type === 'both';
  });

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
    >
      <option value="">
        {locale === 'de' ? 'Kategorie wählen' : 'Select category'}
      </option>
      {filtered.map((c) => (
        <option key={c.id} value={c.name}>
          {c.icon} {categoryLabel(c.name, locale)}
        </option>
      ))}
    </select>
  );
}
