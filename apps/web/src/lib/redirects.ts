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

/**
 * Builds an internal auth route href while preserving a validated ?redirect=
 * target across sign-in, sign-up, and college-claim navigation.
 */
export function buildAuthHref(
  authPath: '/sign-in' | '/sign-up' | '/claim-account',
  redirectCandidate: string | null | undefined,
  fallback = '/'
): string {
  const safeRedirect = getSafeRedirectPath(redirectCandidate, fallback);
  if (safeRedirect === fallback) {
    return authPath;
  }
  return `${authPath}?redirect=${encodeURIComponent(safeRedirect)}`;
}
