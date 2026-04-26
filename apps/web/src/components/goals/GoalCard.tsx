'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SavingsGoal } from '@financeos/core';

interface GoalCardProps {
  goal: SavingsGoal;
  locale?: string;
}

export function GoalCard({ goal, locale = 'en' }: GoalCardProps) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [addAmount, setAddAmount] = useState('');

  const progress = goal.target_amount > 0
    ? Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100)
    : 0;

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency: 'EUR',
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

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{goal.emoji}</span>
          <h3 className="text-sm font-medium text-white">{goal.name}</h3>
        </div>
        <span className="text-xs text-white/40">{progress}%</span>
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
