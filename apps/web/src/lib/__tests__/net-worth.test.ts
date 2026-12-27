import { describe, expect, it } from 'vitest';
import { trendSince } from '@financeos/core';
import { buildNetWorthSeries } from '../net-worth';

const today = '2026-06-30';

describe('buildNetWorthSeries', () => {
  it('replays transactions weekly when there are no snapshots yet', () => {
    const series = buildNetWorthSeries({
      snapshots: [],
      netWorth: 1000,
      transactions: [
        { date: '2026-06-20', amount: 200, category: 'Income' },
        { date: '2026-06-21', amount: -900, category: 'Investment Buy' },
      ],
      today,
    });
    expect(series[0]).toEqual({ date: '2026-04-07', netWorth: 800 });
    expect(series.at(-1)).toEqual({ date: today, netWorth: 1000 });
    expect(series).toHaveLength(13);
  });

  it('keeps the replayed history after the first snapshots, so the trend does not disappear', () => {
    const series = buildNetWorthSeries({
      snapshots: [{ snapshot_date: '2026-06-29', net_worth: '990' }],
      netWorth: 1000,
      transactions: [{ date: '2026-06-20', amount: 200, category: 'Income' }],
      today,
    });
    expect(series.map((p) => p.date).slice(-3)).toEqual(['2026-06-23', '2026-06-29', '2026-06-30']);
    expect(series.at(-2)?.netWorth).toBe(990);
    expect(trendSince(series, 30)).toBe(25);
  });

  it('replaces an earlier snapshot of today with the current value', () => {
    const series = buildNetWorthSeries({
      snapshots: [
        { snapshot_date: '2026-03-01', net_worth: 500 },
        { snapshot_date: today, net_worth: 900 },
      ],
      netWorth: 1000,
      transactions: [],
      today,
    });
    expect(series).toEqual([
      { date: '2026-03-01', netWorth: 500 },
      { date: today, netWorth: 1000 },
    ]);
  });
});
