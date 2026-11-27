import { getStoredAuthToken, resolveBaseUrl } from '../lib/authClient';

interface ApiErrorBody {
  message?: string;
  error?: string;
  detail?: string;
  title?: string;
}

function extractApiErrorMessage(data: unknown, status: number): string {
  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (typeof data === 'object' && data !== null) {
    const errBody = data as ApiErrorBody;
    const message =
      errBody.message ?? errBody.error ?? errBody.detail ?? errBody.title;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  return `Request failed with status ${status}`;
}

/**
 * Typed REST API request helper.
 * Credentials are included so session cookies are sent on every request.
 */
export async function apiRequest<TResponse>(
  path: string,
  options: RequestInit = {}
): Promise<TResponse> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = resolveBaseUrl();
  const apiBaseUrl = baseUrl ? `${baseUrl}/api` : '/api';
  const token = getStoredAuthToken();

  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${apiBaseUrl}${normalizedPath}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const data: unknown = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new Error(extractApiErrorMessage(data, response.status));
  }

  return data as TResponse;
}
