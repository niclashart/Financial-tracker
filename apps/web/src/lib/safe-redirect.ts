const FALLBACK = '/dashboard';
const BASE = 'http://internal.invalid';

/** Accepts only paths inside the app; `//host` and `/\host` leave the origin. */
export function safeNextPath(next: string | null): string {
  if (!next?.startsWith('/')) return FALLBACK;
  try {
    const url = new URL(next, BASE);
    return url.origin === BASE ? `${url.pathname}${url.search}${url.hash}` : FALLBACK;
  } catch {
    return FALLBACK;
  }
}
