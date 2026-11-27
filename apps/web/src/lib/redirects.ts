/**
 * Validates that a redirect target is a safe relative internal path.
 * Prevents open-redirect vulnerabilities when reading ?redirect= query params.
 */
export function getSafeRedirectPath(
  candidate: string | null | undefined,
  fallback = '/'
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback;
  }
  return trimmed;
}
