import { describe, expect, it } from 'vitest';
import { buildSmartParsePrompt } from '../smartParse';

describe('buildSmartParsePrompt', () => {
  it('uses the date of the request, not of the server start', () => {
    expect(buildSmartParsePrompt(new Date('2026-03-04T10:00:00Z'))).toContain("Today's date is 2026-03-04");
    expect(buildSmartParsePrompt(new Date('2026-03-05T10:00:00Z'))).toContain("Today's date is 2026-03-05");
  });
});
