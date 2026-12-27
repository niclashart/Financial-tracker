/** Everything else needs a login. */
export function isPublicPath(pathname: string): boolean {
  return pathname === '/auth' || pathname.startsWith('/auth/');
}
