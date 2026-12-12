/** Drop a trailing slash so `/en` and `/en/` are the same page. */
export function canonicalPath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}
