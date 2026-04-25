'use client';

import type { Transaction } from '@financeos/core';
import { formatCurrency } from '@/lib/format';

interface TransactionListProps {
  transactions: Transaction[];
  currency?: string;
  locale?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Groceries: 'bg-green-100 text-green-700',
  Dining: 'bg-orange-100 text-orange-700',
  Transport: 'bg-blue-100 text-blue-700',
  Utilities: 'bg-yellow-100 text-yellow-700',
  Entertainment: 'bg-purple-100 text-purple-700',
  Shopping: 'bg-pink-100 text-pink-700',
  Healthcare: 'bg-red-100 text-red-700',
  Education: 'bg-indigo-100 text-indigo-700',
  Housing: 'bg-teal-100 text-teal-700',
  Insurance: 'bg-cyan-100 text-cyan-700',
  Subscriptions: 'bg-violet-100 text-violet-700',
  Travel: 'bg-sky-100 text-sky-700',
  Income: 'bg-emerald-100 text-emerald-700',
  Other: 'bg-slate-100 text-slate-700',
};

export function TransactionList({ transactions, currency = 'USD', locale = 'en' }: TransactionListProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

  if (transactions.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-400">
          {locale === 'de'
            ? 'Noch keine Transaktionen. Nutze Smart Parse oder füge eine manuell hinzu.'
            : 'No transactions yet. Use Smart Parse or add one manually.'}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-900">
          {locale === 'de' ? 'Letzte Transaktionen' : 'Recent Transactions'}
        </h3>
      </div>
      <div className="divide-y divide-slate-100">
        {transactions.map((tx) => {
          const isExpense = tx.amount < 0 || tx.category !== 'Income';
          const colorClass = CATEGORY_COLORS[tx.category ?? 'Other'] ?? CATEGORY_COLORS.Other;
          return (
            <div key={tx.id} className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {tx.vendor || tx.description || (locale === 'de' ? 'Transaktion' : 'Transaction')}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${colorClass}`}>
                      {tx.category ?? 'Other'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(tx.date).toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' })}
                    </span>
                    {tx.source === 'ai_parse' && (
                      <span className="text-[10px] text-teal-500">✨ AI</span>
                    )}
                  </div>
                </div>
              </div>
              <span className={`text-sm font-semibold ${isExpense ? 'text-red-600' : 'text-emerald-600'}`}>
                {isExpense ? '-' : '+'}{formatCurrency(Math.abs(tx.amount), currency, locale)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
