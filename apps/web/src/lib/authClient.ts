import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import { getPublicApiUrl } from './env';

export const AUTH_TOKEN_KEY = 'better_auth_token';

export function getStoredAuthToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token') ?? params.get('auth_token');
    if (urlToken) {
      localStorage.setItem(AUTH_TOKEN_KEY, urlToken);
      return urlToken;
    }
  } catch {
    // Ignore URL parse errors
  }
  return localStorage.getItem(AUTH_TOKEN_KEY) ?? undefined;
}

export function setStoredAuthToken(token: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

/**
 * Resolves the backend base URL.
 * Next.js rewrites proxy /api/* requests to the backend server,
 * guaranteeing first-party cookie scoping in production.
 */
export function resolveBaseUrl(): string {
  const envUrl = getPublicApiUrl();

  if (typeof window !== 'undefined') {
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    if (
      !isLocalhost &&
      (!envUrl || envUrl.includes('localhost') || envUrl.includes('vercel.app'))
    ) {
      return '';
    }
  }

  return envUrl || 'http://localhost:5000';
}

export const authClient = createAuthClient({
  baseURL: resolveBaseUrl(),
  fetchOptions: {
    auth: {
      type: 'Bearer',
      token: () => getStoredAuthToken(),
    },
  },
  plugins: [emailOTPClient()],
});

export const { signIn, signUp, signOut, useSession, getSession, emailOtp } =
  authClient;
