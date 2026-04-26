import { describe, it, expect } from 'vitest';
import { getBudgetProgress, getBudgetStatus, getBudgetColor } from '../budgetCalculator';

describe('getBudgetProgress', () => {
  it('returns 0 when no spending', () => {
    expect(getBudgetProgress(1000, 0)).toBe(0);
  });

  it('returns correct percentage', () => {
    expect(getBudgetProgress(1000, 750)).toBe(75);
  });

  it('caps at 100+ for over-budget', () => {
    expect(getBudgetProgress(1000, 1200)).toBe(120);
  });
});

describe('getBudgetStatus', () => {
  it('returns "healthy" under 75%', () => {
    expect(getBudgetStatus(74)).toBe('healthy');
  });

  it('returns "warning" at 75-99%', () => {
    expect(getBudgetStatus(75)).toBe('warning');
    expect(getBudgetStatus(99)).toBe('warning');
  });

  it('returns "over" at 100%+', () => {
    expect(getBudgetStatus(100)).toBe('over');
  });
});

describe('getBudgetColor', () => {
  it('returns green for healthy', () => {
    expect(getBudgetColor('healthy')).toBe('#22c55e');
  });

  it('returns yellow for warning', () => {
    expect(getBudgetColor('warning')).toBe('#eab308');
  });

  it('returns red for over', () => {
    expect(getBudgetColor('over')).toBe('#ef4444');
  });
});
