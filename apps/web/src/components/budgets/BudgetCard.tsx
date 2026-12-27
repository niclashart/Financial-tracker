'use client';

import { useRouter } from 'next/navigation';
import { getBudgetProgress, getBudgetStatus, getBudgetColor } from '@financeos/core';
import { categoryLabel } from '@/lib/category-label';

interface BudgetCardProps {
  category: string;
  monthlyLimit: number;
  currentSpend: number;
  month: string;
  currency: string;
  locale?: string;
}

export function BudgetCard({ category, monthlyLimit, currentSpend, month, currency, locale = 'en' }: BudgetCardProps) {
  const router = useRouter();
  const progress = getBudgetProgress(monthlyLimit, currentSpend);
  const status = getBudgetStatus(progress);
  const color = getBudgetColor(status);
  const clampedProgress = Math.min(progress, 100);

  const fmt = (n: number) => n.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', {
    style: 'currency',
    currency,
  });

  return (
    <button
      onClick={() => router.push(`/transactions?category=${encodeURIComponent(category)}&month=${month}`)}
      className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5 text-left hover:bg-white/[0.06] transition-colors w-full"
    >
      <div className="flex justify-between items-start mb-3">
        <span className="text-sm font-medium text-white/70">{categoryLabel(category, locale)}</span>
        <span className="text-xs text-white/40">{progress}%</span>
      </div>

      <div className="w-full h-2 rounded-full bg-white/10 mb-3">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${clampedProgress}%`, backgroundColor: color }}
        />
      </div>

      <div className="flex justify-between text-xs text-white/50">
        <span>{fmt(currentSpend)}</span>
        <span>{fmt(monthlyLimit)}</span>
      </div>
    </button>
  );
}
