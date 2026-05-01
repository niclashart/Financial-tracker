'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Account, Category } from '@financeos/core';
import { CategoryPicker } from '@/components/categories/CategoryPicker';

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

const ACCOUNT_TYPES = [
  { value: 'bank', label: 'Bank Account' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit', label: 'Credit Card' },
  { value: 'investment', label: 'Investment' },
  { value: 'loan', label: 'Loan' },
  { value: 'insurance', label: 'Insurance' },
];

function CreateAccountForm({ onCreated }: { onCreated: (account: Account) => void }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [type, setType] = useState('bank');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, type }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create account');
      }

      const account = await res.json();
      onCreated(account);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <p className="mb-3 text-sm text-white/[0.6]">
        You need an account to add transactions. Create your first one:
      </p>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[160px] flex-1">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Account Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Checking, Cash"
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        <div className="min-w-[140px]">
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          >
            {ACCOUNT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-4 py-1.5 text-sm disabled:opacity-50 active:scale-[0.98] transition-all"
        >
          {loading ? 'Creating...' : 'Create Account'}
        </button>
      </form>
      {error && (
        <div className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 text-xs text-[#ef4444] font-mono">{error}</div>
      )}
    </div>
  );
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
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('bank');
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  function handleAccountChange(value: string) {
    if (value === CREATE_SENTINEL) {
      setCreating(true);
      return;
    }
    setCreating(false);
    setAccountId(value);
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreateLoading(true);

    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, type: newType }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create account');
      }

      const account = await res.json();
      setAccounts((prev) => [...prev, account]);
      setAccountId(account.id);
      setNewName('');
      setCreating(false);
      router.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setCreateLoading(false);
    }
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
      <CreateAccountForm
        onCreated={(account) => {
          setAccounts([account]);
          setAccountId(account.id);
        }}
      />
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
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Account</label>
          <select
            value={creating ? CREATE_SENTINEL : accountId}
            onChange={(e) => handleAccountChange(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          >
            <option value="">Select account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
            <option value={CREATE_SENTINEL}>+ Create new account</option>
          </select>
          {creating && (
            <form onSubmit={handleCreateAccount} className="mt-2 space-y-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 backdrop-blur-xl">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                placeholder="Account name"
                autoFocus
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={createLoading}
                  className="bg-[#DA5427] text-white rounded-xl font-semibold hover:bg-[#f26b42] px-3 py-1.5 text-xs disabled:opacity-50 active:scale-[0.98] transition-all"
                >
                  {createLoading ? 'Creating...' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => { setCreating(false); setNewName(''); setCreateError(null); }}
                  className="bg-transparent border border-white/[0.08] text-white hover:border-white/[0.2] px-3 py-1.5 text-xs rounded-xl transition-all"
                >
                  Cancel
                </button>
              </div>
              {createError && (
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-1.5 text-xs text-[#ef4444] font-mono">{createError}</div>
              )}
            </form>
          )}
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Amount</label>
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
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Category</label>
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
              <option value="">Select category</option>
              {['Groceries', 'Dining', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Education', 'Housing', 'Insurance', 'Subscriptions', 'Travel', 'Income', 'Other'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Vendor</label>
          <input
            type="text"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            placeholder="Store name"
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white placeholder:text-white/[0.3] focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="mt-1 block w-full bg-white/[0.03] border border-white/[0.08] rounded-none px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-white/[0.2] focus:border-white/[0.2] transition-all"
          />
        </div>
        <div>
          <label className="block text-[10px] font-normal uppercase tracking-[0.2em] text-white/[0.35]">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note"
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
