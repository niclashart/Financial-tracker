import { describe, expect, it } from 'vitest';
import { safeNextPath } from '../safe-redirect';

describe('safeNextPath', () => {
  it('keeps paths inside the app, including the query', () => {
    expect(safeNextPath('/budgets?month=2026-01')).toBe('/budgets?month=2026-01');
  });

  it.each([null, '', 'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '\\\\evil.example', 'javascript:alert(1)'])(
    'falls back to the dashboard for %j',
    (value) => expect(safeNextPath(value)).toBe('/dashboard'),
  );
});
