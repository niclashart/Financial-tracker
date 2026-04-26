import type { Transaction, RecurringPeriod } from './types';

interface DetectedRecurring {
  vendor_name: string;
  amount: number;
  category: string | null;
  period: RecurringPeriod;
  next_due_date: string;
  last_seen_date: string;
  transaction_count: number;
}

function normalizeVendor(vendor: string): string {
  return vendor
    .toLowerCase()
    .replace(/\.com|\.net|\.org|\.io/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function groupByVendor(transactions: Transaction[]): Map<string, Transaction[]> {
  const groups = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    if (!tx.vendor) continue;
    const key = normalizeVendor(tx.vendor);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(tx);
  }
  return groups;
}

function roundAmount(amount: number): number {
  return Math.round(Math.abs(amount) * 100) / 100;
}

function estimatePeriod(dates: string[]): RecurringPeriod | null {
  if (dates.length < 2) return null;
  const sorted = dates.map(d => new Date(d).getTime()).sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    gaps.push(sorted[i] - sorted[i - 1]);
  }
  const avgGapDays = (gaps.reduce((a, b) => a + b, 0) / gaps.length) / (1000 * 60 * 60 * 24);

  if (avgGapDays >= 300) return 'yearly';
  if (avgGapDays >= 25 && avgGapDays <= 35) return 'monthly';
  if (avgGapDays >= 5 && avgGapDays <= 9) return 'weekly';
  return null;
}

function estimateNextDue(lastDate: string, period: RecurringPeriod): string {
  const d = new Date(lastDate);
  switch (period) {
    case 'weekly': d.setDate(d.getDate() + 7); break;
    case 'monthly': d.setMonth(d.getMonth() + 1); break;
    case 'yearly': d.setFullYear(d.getFullYear() + 1); break;
  }
  return d.toISOString().split('T')[0];
}

export function detectRecurring(transactions: Transaction[]): DetectedRecurring[] {
  const groups = groupByVendor(transactions);
  const results: DetectedRecurring[] = [];

  for (const [, txs] of groups) {
    if (txs.length < 2) continue;

    const amounts = txs.map(tx => roundAmount(tx.amount));
    const amountsMatch = new Set(amounts).size <= 2;
    if (!amountsMatch) continue;

    const period = estimatePeriod(txs.map(tx => tx.date));
    if (!period) continue;

    const sorted = [...txs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const lastTx = sorted[0];

    results.push({
      vendor_name: lastTx.vendor!,
      amount: roundAmount(lastTx.amount),
      category: lastTx.category,
      period,
      next_due_date: estimateNextDue(lastTx.date, period),
      last_seen_date: lastTx.date,
      transaction_count: txs.length,
    });
  }

  return results.sort((a, b) => b.transaction_count - a.transaction_count);
}
