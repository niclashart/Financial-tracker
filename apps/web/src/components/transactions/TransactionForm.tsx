'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Account, Category } from '@financeos/core';
import { CreateAccountForm } from '@/components/transactions/CreateAccountForm';
import { CategoryPicker } from '@/components/categories/CategoryPicker';
import { categoryLabel } from '@/lib/category-label';

interface TransactionFormProps {
  accounts: Account[];
  categories?: Category[];
  initialData?: {
    amount?: number;
    category?: string;
    vendor?: string;
    date?: string;
    description?: string;
  };
  locale?: string;
}

const CREATE_SENTINEL = '__create__';

export function TransactionForm({ accounts: initialAccounts, categories = [], initialData, locale = 'en' }: TransactionFormProps) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(initialAccounts);

  useEffect(() => {
    setAccounts(initialAccounts);
  }, [initialAccounts]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() ?? '');
  const [category, setCategory] = useState(initialData?.category ?? '');
  const [vendor, setVendor] = useState(initialData?.vendor ?? '');
  const [date, setDate] = useState(initialData?.date ?? new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [direction, setDirection] = useState<'expense' | 'income'>('expense');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [creating, setCreating] = useState(false);

  function handleAccountChange(value: string) {
    if (value === CREATE_SENTINEL) {
      setCreating(true);
      return;
    }
    setCreating(false);
    setAccountId(value);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_id: accountId,
          amount: direction === 'expense' ? -Math.abs(parseFloat(amount)) : Math.abs(parseFloat(amount)),
          category,
          vendor,
          date,
          description,
          source: 'manual',
        }),
      });

      if (!res.ok) {
        let message = 'Failed to save';
        try {
          const err = await res.json();
          message = err.error || message;
        } catch {
          message = `Server error (${res.status})`;
        }
        throw new Error(message);
      }

      setAmount('');
      setDirection('expense');
      setCategory('');
      setVendor('');
      setDescription('');
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction');
    }
  }

  if (accounts.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
        <p className="mb-3 text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Lege zuerst ein Konto an, um Transaktionen zu erfassen.'
            : 'Create an account first to add transactions.'}
        </p>
        <CreateAccountForm
          locale={locale}
          onCreated={(account) => {
            setAccounts([account]);
            setAccountId(account.id);
          }}
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <h3 className="mb-4 text-sm font-semibold text-white/[0.9]">
        {locale === 'de' ? 'Transaktion hinzufügen' : 'Add Transaction'}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">
            {locale === 'de' ? 'Typ' : 'Type'}
          </label>
          <div className="mt-1 flex rounded-none border border-white/[0.08] overflow-hidden">
            <button
              type="button"
              onClick={() => setDirection('expense')}
              className={`flex-1 px-3 py-1.5 text-sm font-medium transition-all ${
                direction === 'expense'
                  ? 'bg-[#ef4444]/20 text-[#ef4444] border-b-2 border-[#ef4444]'
                  : 'bg-white/[0.03] text-white/[0.5] hover:bg-white/[0.06]'
              }`}
            >
              {locale === 'de' ? 'Ausgabe' : 'Expense'}
            </button>
            <button
              type="button"
              onClick={() => setDirection('income')}
              className={`flex-1 px-3 py-1.5 text-sm font-medium transition-all ${
                direction === 'income'
                  ? 'bg-[#4ADE80]/20 text-[#4ADE80] border-b-2 border-[#4ADE80]'
                  : 'bg-white/[0.03] text-white/[0.5] hover:bg-white/[0.06]'
              }`}
            >
              {locale === 'de' ? 'Einnahme' : 'Income'}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Konto' : 'Account'}</label>
          <select
            value={creating ? CREATE_SENTINEL : accountId}
            onChange={(e) => handleAccountChange(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          >
            <option value="">{locale === 'de' ? 'Konto wählen' : 'Select account'}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
            <option value={CREATE_SENTINEL}>{locale === 'de' ? '+ Neues Konto anlegen' : '+ Create new account'}</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Betrag' : 'Amount'}</label>
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            placeholder="0.00"
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        {creating && (
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 sm:col-span-2">
            <CreateAccountForm
              locale={locale}
              onCancel={() => setCreating(false)}
              onCreated={(account) => {
                setAccounts((prev) => [...prev, account]);
                setAccountId(account.id);
                setCreating(false);
              }}
            />
          </div>
        )}
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Kategorie' : 'Category'}</label>
          {categories.length > 0 ? (
            <CategoryPicker
              categories={categories}
              value={category}
              onChange={setCategory}
              direction={direction}
              locale={locale}
            />
          ) : (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
            >
              <option value="">{locale === 'de' ? 'Kategorie wählen' : 'Select category'}</option>
              {['Groceries', 'Dining', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Education', 'Housing', 'Insurance', 'Subscriptions', 'Travel', 'Income', 'Other'].map((c) => (
                <option key={c} value={c}>{categoryLabel(c, locale)}</option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Händler' : 'Vendor'}</label>
          <input
            type="text"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder={locale === 'de' ? 'z. B. Rewe' : 'Store name'}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Datum' : 'Date'}</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">{locale === 'de' ? 'Beschreibung' : 'Description'}</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={locale === 'de' ? 'Optionale Notiz' : 'Optional note'}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#ef4444] font-mono">{error}</div>
      )}
      {success && (
        <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#4ADE80]">
          {locale === 'de' ? 'Transaktion gespeichert!' : 'Transaction saved!'}
        </div>
      )}

      <button
        type="submit"
        className="mt-4 bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-2 text-sm active:scale-[0.98] transition-all"
      >
        {locale === 'de' ? 'Transaktion hinzufügen' : 'Add Transaction'}
      </button>
    </form>
  );
}
