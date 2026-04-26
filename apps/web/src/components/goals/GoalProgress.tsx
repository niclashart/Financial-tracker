import type { SavingsGoal } from '@financeos/core';

interface GoalProgressProps {
  goals: SavingsGoal[];
  locale?: string;
}

export function GoalProgress({ goals, locale = 'en' }: GoalProgressProps) {
  if (goals.length === 0) return null;

  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] backdrop-blur-xl p-5">
      <h3 className="text-sm font-medium text-white/70 mb-4">
        {locale === 'de' ? 'Sparziele' : 'Savings Goals'}
      </h3>
      <div className="space-y-3">
        {goals.slice(0, 3).map((g) => {
          const progress = g.target_amount > 0
            ? Math.min(Math.round((g.current_amount / g.target_amount) * 100), 100)
            : 0;
          return (
            <div key={g.id} className="flex items-center gap-3">
              <span className="text-lg">{g.emoji}</span>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-white/70">{g.name}</span>
                  <span className="text-white/40">{progress}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#DA5427]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
