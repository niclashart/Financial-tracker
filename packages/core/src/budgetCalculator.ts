export type BudgetStatus = 'healthy' | 'warning' | 'over';

export function getBudgetProgress(limit: number, spent: number): number {
  if (limit === 0) return spent > 0 ? Infinity : 0;
  return Math.round((spent / limit) * 100);
}

export function getBudgetStatus(progressPercent: number): BudgetStatus {
  if (progressPercent >= 100) return 'over';
  if (progressPercent >= 75) return 'warning';
  return 'healthy';
}

export function getBudgetColor(status: BudgetStatus): string {
  switch (status) {
    case 'healthy': return '#22c55e';
    case 'warning': return '#eab308';
    case 'over': return '#ef4444';
  }
}
