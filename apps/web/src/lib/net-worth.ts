import { isInvestmentTransfer } from '@financeos/core';

/** How far back transactions are replayed for days without a snapshot. */
export const REPLAY_DAYS = 84;

interface NetWorthSeriesInput {
  snapshots: { snapshot_date: string; net_worth: number | string }[];
  netWorth: number;
  /** Only transactions of accounts whose balance counts towards `netWorth`. */
  transactions: { date: string; amount: number; category?: string | null }[];
  /** YYYY-MM-DD */
  today: string;
}

function daysBefore(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** Stored snapshots, preceded by weekly values replayed from the transactions. */
export function buildNetWorthSeries({ snapshots, netWorth, transactions, today }: NetWorthSeriesInput) {
  const recorded = snapshots
    .map((snapshot) => ({ date: snapshot.snapshot_date, netWorth: Number(snapshot.net_worth) }))
    .filter((point) => point.date < today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const firstRecorded = recorded[0]?.date ?? today;

  const replayed: { date: string; netWorth: number }[] = [];
  for (let days = REPLAY_DAYS; days > 0; days -= 7) {
    const date = daysBefore(today, days);
    if (date >= firstRecorded) break;
    const changeSince = transactions
      .filter((tx) => tx.date > date && !isInvestmentTransfer(tx.category))
      .reduce((sum, tx) => sum + tx.amount, 0);
    replayed.push({ date, netWorth: netWorth - changeSince });
  }

  return [...replayed, ...recorded, { date: today, netWorth }];
}
