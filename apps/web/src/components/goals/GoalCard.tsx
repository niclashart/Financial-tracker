'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SavingsGoal } from '@financeos/core';

interface GoalCardProps {
  goal: SavingsGoal;
  currency: string;
  locale?: string;
}

export function GoalCard({ goal, currency, locale = 'en' }: GoalCardProps) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addAmount, setAddAmount] = useState('');

  const progress = goal.target_amount > 0
    ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100)
    : 0;

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency,
  });

  const daysLeft = goal.deadline
    ? Math.max(0, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addAmount) return;
    await fetch('/api/goals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: goal.id, current_amount: goal.current_amount + parseFloat(addAmount) }),
    });
    setAdding(false);
    setAddAmount('');
    router.refresh();
  };

  const handleDelete = async () => {
    await fetch(`/api/goals?id=${goal.id}`, { method: 'DELETE' });
    setDeleting(false);
    router.refresh();
  };

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{goal.emoji}</span>
          <h3 className="text-sm font-medium text-white">{goal.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/40">{progress}%</span>
          <button
            onClick={() => setDeleting(true)}
            className="text-white/20 hover:text-red-400 transition-colors"
            title={locale === 'de' ? 'Löschen' : 'Delete'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </button>
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-white/10 mb-3">
        <div
          className="h-full rounded-full bg-[#DA5427] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-white/50">
        <span>{fmt(goal.current_amount)}</span>
        <span>{fmt(goal.target_amount)}</span>
      </div>

      {daysLeft !== null && (
        <p className="text-xs text-white/30 mt-2">
          {daysLeft} {locale === 'de' ? 'Tage verbleibend' : 'days remaining'}
        </p>
      )}

      {deleting && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="text-white/50">
            {locale === 'de' ? 'Wirklich löschen?' : 'Delete?'}
          </span>
          <button
            onClick={handleDelete}
            className="rounded-[8px] bg-red-500/80 px-2.5 py-1 text-white hover:bg-red-500"
          >
            {locale === 'de' ? 'Ja' : 'Yes'}
          </button>
          <button
            onClick={() => setDeleting(false)}
            className="rounded-[8px] border border-white/[0.08] px-2.5 py-1 text-white/50 hover:text-white"
          >
            {locale === 'de' ? 'Nein' : 'No'}
          </button>
        </div>
      )}

      {progress < 100 && (
        adding ? (
          <form onSubmit={handleAdd} className="mt-3 flex gap-2">
            <input
              type="number"
              step="0.01"
              min="0"
              value={addAmount}
              onChange={(e) => setAddAmount(e.target.value)}
              placeholder="0.00"
              className="flex-1 rounded-[8px] border border-white/[0.08] bg-white/[0.05] px-3 py-1.5 text-xs text-white"
              autoFocus
            />
            <button type="submit" className="rounded-[8px] bg-[#DA5427] px-3 py-1.5 text-xs text-white">
              +
            </button>
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-3 text-xs text-[#DA5427] hover:underline"
          >
            {locale === 'de' ? 'Hinzufügen' : 'Add funds'}
          </button>
        )
      )}
    </div>
  );
}
