/**
 * Canonical URL generation utility.
 *
 * Produces a fully-qualified absolute URL suitable for <link rel="canonical">
 * by normalizing the path: lowercasing, stripping query params/hash/trailing
 * slash (except root "/"), and removing double slashes.
 */

/**
 * Generate a canonical URL for the given path.
 *
 * @param path - The page path (e.g. "/Tours/Himalayan-Trek?utm_source=google#info")
 * @returns Fully-qualified canonical URL (e.g. "https://ecoexplores.com/tours/himalayan-trek")
 */
export function generateCanonicalUrl(path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || '';

  // Strip any trailing slash from the base URL to avoid double slashes
  const cleanBase = baseUrl.replace(/\/+$/, '');

  // Lowercase the path
  let normalizedPath = path.toLowerCase();

  // Strip query parameters (everything from ? onwards)
  const queryIndex = normalizedPath.indexOf('?');
  if (queryIndex !== -1) {
    normalizedPath = normalizedPath.slice(0, queryIndex);
  }

  // Strip hash fragments (everything from # onwards)
  const hashIndex = normalizedPath.indexOf('#');
  if (hashIndex !== -1) {
    normalizedPath = normalizedPath.slice(0, hashIndex);
  }

  // Ensure path starts with a single slash
  if (!normalizedPath.startsWith('/')) {
    normalizedPath = '/' + normalizedPath;
  }

  // Remove double (or more) slashes in the path portion
  normalizedPath = normalizedPath.replace(/\/{2,}/g, '/');

  // Remove trailing slash unless the path is exactly "/"
  if (normalizedPath.length > 1 && normalizedPath.endsWith('/')) {
    normalizedPath = normalizedPath.replace(/\/+$/, '');
  }

  return `${cleanBase}${normalizedPath}`;
}
