'use client';

import { useMemo, useState } from 'react';
import type { Transaction } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface TransactionListProps {
  transactions: Transaction[];
  currency?: string;
  locale?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Dining: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Transport: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Utilities: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Entertainment: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Shopping: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Healthcare: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Education: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Housing: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Insurance: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Subscriptions: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Travel: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Income: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
  Other: 'rounded-full border border-white/[0.08] bg-white/[0.03] text-[10px] text-white/[0.5]',
};

type TransactionFilter = 'all' | 'income' | 'expenses';
type TransactionSort = 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';

export function TransactionList({ transactions, currency = 'USD', locale = 'en' }: TransactionListProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TransactionFilter>('all');
  const [sort, setSort] = useState<TransactionSort>('newest');
  const incomeCategories = useMemo(() => new Set(['Income', 'Dividend']), []);

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        const isIncome = tx.amount > 0 || incomeCategories.has(tx.category ?? '');
        if (filter === 'income' && !isIncome) return false;
        if (filter === 'expenses' && isIncome) return false;
        if (!normalizedQuery) return true;

        return [tx.vendor, tx.description, tx.category]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => {
        if (sort === 'oldest') return new Date(a.date).getTime() - new Date(b.date).getTime();
        if (sort === 'amount_desc') return Math.abs(b.amount) - Math.abs(a.amount);
        if (sort === 'amount_asc') return Math.abs(a.amount) - Math.abs(b.amount);
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });
  }, [filter, incomeCategories, query, sort, transactions]);

  const totals = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, tx) => {
        const isIncome = tx.amount > 0 || incomeCategories.has(tx.category ?? '');
        if (isIncome) acc.income += Math.abs(tx.amount);
        else acc.expenses += Math.abs(tx.amount);
        return acc;
      },
      { income: 0, expenses: 0 },
    );
  }, [filteredTransactions, incomeCategories]);

  if (transactions.length === 0) {
    return (
      <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-8 text-center backdrop-blur-xl">
        <p className="text-sm text-white/[0.6]">
          {locale === 'de'
            ? 'Noch keine Transaktionen. Nutze Smart Parse oder füge eine manuell hinzu.'
            : 'No transactions yet. Use Smart Parse or add one manually.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl hover:border-white/[0.14] hover:bg-white/[0.06] transition-all duration-300">
      <div className="border-t border-white/[0.04] px-5 py-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white/[0.9]">
              {locale === 'de' ? 'Letzte Transaktionen' : 'Recent Transactions'}
            </h3>
            <p className="mt-1 text-[11px] text-white/[0.4]">
              {locale === 'de'
                ? `${filteredTransactions.length} von ${transactions.length} · Einnahmen ${formatCurrency(totals.income, currency, locale)} · Ausgaben ${formatCurrency(totals.expenses, currency, locale)}`
                : `${filteredTransactions.length} of ${transactions.length} · Income ${formatCurrency(totals.income, currency, locale)} · Expenses ${formatCurrency(totals.expenses, currency, locale)}`}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={locale === 'de' ? 'Suchen' : 'Search'}
              className="h-9 min-w-0 rounded-none border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white placeholder:text-white/[0.3] focus:border-white/[0.2] focus:ring-2 focus:ring-white/[0.2] sm:w-44"
            />
            <div className="flex h-9 overflow-hidden rounded-none border border-white/[0.08]">
              {(['all', 'expenses', 'income'] as TransactionFilter[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`px-3 text-xs transition-all ${
                    filter === value
                      ? 'bg-white/[0.12] text-white'
                      : 'bg-white/[0.03] text-white/[0.55] hover:bg-white/[0.06]'
                  }`}
                >
                  {value === 'all'
                    ? (locale === 'de' ? 'Alle' : 'All')
                    : value === 'expenses'
                      ? (locale === 'de' ? 'Ausgaben' : 'Expenses')
                      : (locale === 'de' ? 'Einnahmen' : 'Income')}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as TransactionSort)}
              className="h-9 rounded-none border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-white focus:border-white/[0.2] focus:ring-2 focus:ring-white/[0.2]"
            >
              <option value="newest">{locale === 'de' ? 'Neueste' : 'Newest'}</option>
              <option value="oldest">{locale === 'de' ? 'Älteste' : 'Oldest'}</option>
              <option value="amount_desc">{locale === 'de' ? 'Betrag hoch' : 'Amount high'}</option>
              <option value="amount_asc">{locale === 'de' ? 'Betrag niedrig' : 'Amount low'}</option>
            </select>
          </div>
        </div>
      </div>
      <div className="divide-y divide-white/[0.04]">
        {filteredTransactions.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-white/[0.45]">
            {locale === 'de' ? 'Keine Treffer.' : 'No matches.'}
          </div>
        ) : filteredTransactions.map((tx) => {
          const isExpense = tx.amount < 0 && !incomeCategories.has(tx.category ?? '');
          const colorClass = CATEGORY_COLORS[tx.category ?? 'Other'] ?? CATEGORY_COLORS.Other;
          return (
            <div key={tx.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/[0.03] transition-all">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-sm font-medium text-white/[0.9]">
                    {tx.vendor || tx.description || (locale === 'de' ? 'Transaktion' : 'Transaction')}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className={`inline-block px-2 py-0.5 ${colorClass}`}>
                      {tx.category ?? 'Other'}
                    </span>
                    <span className="text-[10px] text-white/[0.35]">
                      {new Date(tx.date).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })}
                    </span>
                    {tx.source === 'ai_parse' && (
                      <span className="text-[10px] text-[#DA5427]">✨ AI</span>
                    )}
                  </div>
                </div>
              </div>
              <span className={`text-sm font-mono font-semibold ${isExpense ? 'text-[#ef4444]' : 'text-[#4ADE80]'}`}>
                {isExpense ? '-' : '+'}{formatCurrency(Math.abs(tx.amount), currency, locale)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
