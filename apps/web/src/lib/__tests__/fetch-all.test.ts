import { describe, expect, it } from 'vitest';
import { fetchAll } from '@/lib/fetch-all';

describe('fetchAll', () => {
  it('reads past the 1000 rows Supabase returns at most', async () => {
    const rows = Array.from({ length: 2300 }, (_, i) => i);
    const result = await fetchAll(async (from, to) => ({ data: rows.slice(from, to + 1), error: null }));
    expect(result).toEqual(rows);
  });

  it('throws when a page fails', async () => {
    await expect(fetchAll(async () => ({ data: null, error: { message: 'boom' } }))).rejects.toThrow('boom');
  });
});
