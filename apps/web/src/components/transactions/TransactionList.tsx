'use client';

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

export function TransactionList({ transactions, currency = 'USD', locale = 'en' }: TransactionListProps) {
  const dateLocale = locale === 'de' ? 'de-DE' : 'en-US';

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
        <h3 className="text-sm font-semibold text-white/[0.9]">
          {locale === 'de' ? 'Letzte Transaktionen' : 'Recent Transactions'}
        </h3>
      </div>
      <div className="divide-y divide-white/[0.04]">
        {transactions.map((tx) => {
          const isExpense = tx.amount < 0 && tx.category !== 'Income' && tx.category !== 'Dividend';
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
