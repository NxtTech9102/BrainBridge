export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * Extracts a single redirect candidate string from Next.js searchParams.
 */
export function extractRedirectParam(
  searchParams: RawSearchParams
): string | undefined {
  return (
    firstValue(searchParams.redirect) ?? firstValue(searchParams.callbackUrl)
  );
}

/**
 * Resolves a safe internal ?redirect= target for auth alias routes (/login, /signup)
 * so query parameters are preserved without introducing open redirects.
 */
export function buildAliasRedirectUrl(
  targetAuthPath: '/sign-in' | '/sign-up',
  searchParams: RawSearchParams
): string {
  const candidate = extractRedirectParam(searchParams);

  if (!candidate) {
    return targetAuthPath;
  }

  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed === '/') {
    return targetAuthPath;
  }

  return `${targetAuthPath}?redirect=${encodeURIComponent(trimmed)}`;
}
