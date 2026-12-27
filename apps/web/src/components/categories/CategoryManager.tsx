'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Category } from '@financeos/core';
import { categoryLabel } from '@/lib/category-label';

interface CategoryManagerProps {
  initialCategories: Category[];
  locale?: string;
}

export function CategoryManager({ initialCategories, locale = 'en' }: CategoryManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('📁');
  const [newColor, setNewColor] = useState('#DA5427');
  const [newType, setNewType] = useState<'income' | 'expense' | 'both'>('expense');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editIcon, setEditIcon] = useState('');
  const [editColor, setEditColor] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, icon: newIcon, color: newColor, type: newType }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed');
      }
      const cat = await res.json();
      setCategories((prev) => [...prev, cat].sort((a, b) => a.sort_order - b.sort_order));
      setNewName('');
      setNewIcon('📁');
      setNewColor('#DA5427');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function handleUpdate(id: string) {
    setError(null);
    try {
      const res = await fetch('/api/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, icon: editIcon, color: editColor }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed');
      }
      const updated = await res.json();
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/categories?id=${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed');
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const expenseCategories = categories.filter((c) => c.type === 'expense' || c.type === 'both');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#ef4444] font-mono">{error}</div>
      )}

      {/* Add new category */}
      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2">
        <div className="min-w-[60px]">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Symbol' : 'Icon'}
          </label>
          <input
            type="text"
            value={newIcon}
            onChange={(e) => setNewIcon(e.target.value)}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-2 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] transition-all"
          />
        </div>
        <div className="min-w-[140px] flex-1">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Name' : 'Name'}
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            placeholder={locale === 'de' ? 'Neue Kategorie' : 'New category'}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] transition-all"
          />
        </div>
        <div className="w-12">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Farbe' : 'Color'}
          </label>
          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            className="mt-1 block w-full h-[30px] bg-white/[0.03] border border-white/[0.08] rounded-none cursor-pointer"
          />
        </div>
        <div className="min-w-[100px]">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Typ' : 'Type'}
          </label>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as 'income' | 'expense' | 'both')}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-2 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] transition-all"
          >
            <option value="expense">{locale === 'de' ? 'Ausgabe' : 'Expense'}</option>
            <option value="income">{locale === 'de' ? 'Einnahme' : 'Income'}</option>
            <option value="both">{locale === 'de' ? 'Beides' : 'Both'}</option>
          </select>
        </div>
        <button
          type="submit"
          className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-1.5 text-sm active:scale-[0.98] transition-all"
        >
          {locale === 'de' ? 'Hinzufügen' : 'Add'}
        </button>
      </form>

      {/* Expense categories */}
      <div>
        <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-2">
          {locale === 'de' ? 'Ausgaben' : 'Expenses'}
        </p>
        <div className="space-y-1">
          {expenseCategories.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between px-3 py-2 hover:bg-white/[0.03] transition-all">
              <div className="flex items-center gap-2">
                {editingId === cat.id ? (
                  <>
                    <input type="text" value={editIcon} onChange={(e) => setEditIcon(e.target.value)} className="w-8 bg-white/[0.03] border border-white/[0.08] rounded-none px-1 py-0.5 text-sm text-white" />
                    <input type="color" value={editColor} onChange={(e) => setEditColor(e.target.value)} className="w-6 h-6 bg-transparent border border-white/[0.08] rounded-none cursor-pointer" />
                    <button onClick={() => handleUpdate(cat.id)} className="text-xs text-[#4ADE80] hover:text-white/[0.9]">{locale === 'de' ? 'Speichern' : 'Save'}</button>
                    <button onClick={() => setEditingId(null)} className="text-xs text-white/[0.4] hover:text-white/[0.9]">{locale === 'de' ? 'Abbrechen' : 'Cancel'}</button>
                  </>
                ) : (
                  <>
                    <span className="text-sm">{cat.icon}</span>
                    <span className="text-sm text-white/[0.9]">{categoryLabel(cat.name, locale)}</span>
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.is_system && <span className="text-[10px] text-white/[0.25]">{locale === 'de' ? 'Standard' : 'system'}</span>}
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {editingId !== cat.id && (
                  <>
                    <button
                      onClick={() => { setEditingId(cat.id); setEditIcon(cat.icon); setEditColor(cat.color); }}
                      className="text-xs text-white/[0.4] hover:text-white/[0.9] transition-colors"
                    >
                      {locale === 'de' ? 'Bearbeiten' : 'Edit'}
                    </button>
                    {!cat.is_system && (
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="text-xs text-[#ef4444]/60 hover:text-[#ef4444] transition-colors"
                      >
                        {locale === 'de' ? 'Löschen' : 'Delete'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Income categories */}
      {incomeCategories.length > 0 && (
        <div>
          <p className="text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35] mb-2">
            {locale === 'de' ? 'Einnahmen' : 'Income'}
          </p>
          <div className="space-y-1">
            {incomeCategories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between px-3 py-2 hover:bg-white/[0.03] transition-all">
                <div className="flex items-center gap-2">
                  {editingId === cat.id ? (
                    <>
                      <input type="text" value={editIcon} onChange={(e) => setEditIcon(e.target.value)} className="w-8 bg-white/[0.03] border border-white/[0.08] rounded-none px-1 py-0.5 text-sm text-white" />
                      <input type="color" value={editColor} onChange={(e) => setEditColor(e.target.value)} className="w-6 h-6 bg-transparent border border-white/[0.08] rounded-none cursor-pointer" />
                      <button onClick={() => handleUpdate(cat.id)} className="text-xs text-[#4ADE80] hover:text-white/[0.9]">{locale === 'de' ? 'Speichern' : 'Save'}</button>
                      <button onClick={() => setEditingId(null)} className="text-xs text-white/[0.4] hover:text-white/[0.9]">{locale === 'de' ? 'Abbrechen' : 'Cancel'}</button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm">{cat.icon}</span>
                      <span className="text-sm text-white/[0.9]">{categoryLabel(cat.name, locale)}</span>
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {editingId !== cat.id && (
                    <>
                      <button
                        onClick={() => { setEditingId(cat.id); setEditIcon(cat.icon); setEditColor(cat.color); }}
                        className="text-xs text-white/[0.4] hover:text-white/[0.9] transition-colors"
                      >
                        {locale === 'de' ? 'Bearbeiten' : 'Edit'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
