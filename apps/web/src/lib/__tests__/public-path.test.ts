import { describe, expect, it } from 'vitest';
import { isPublicPath } from '../public-path';

describe('isPublicPath', () => {
  it.each(['/auth/login', '/auth/signup', '/auth/callback'])('opens %s without a login', (path) => {
    expect(isPublicPath(path)).toBe(true);
  });

  it.each(['/', '/pricing', '/dashboard', '/investments/AAPL', '/api/transactions', '/api/smart-parse', '/authors'])(
    'requires a login for %s',
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});
