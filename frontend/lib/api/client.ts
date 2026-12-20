const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000/api/v1';

const ACCESS_KEY = 'tejstitch_access_token';
const REFRESH_KEY = 'tejstitch_refresh_token';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function getApiErrorMessage(payload: unknown, status: number): string {
  const fallback = `Request failed with status ${status}`;
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return fallback;
  }

  const errors = payload as Record<string, unknown>;
  if ('detail' in errors) {
    const detailMessages = getErrorMessages(errors.detail);
    if (detailMessages.length) return detailMessages.join(' ');
  }

  const fieldMessages = Object.entries(errors).flatMap(([field, value]) =>
    getErrorMessages(value).map((message) =>
      field === 'non_field_errors' ? message : `${field.replace(/_/g, ' ')}: ${message}`
    )
  );
  return fieldMessages.length ? fieldMessages.join(' ') : fallback;
}

function getErrorMessages(value: unknown): string[] {
  if (typeof value === 'string') return value.trim() ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(getErrorMessages);
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(getErrorMessages);
  }
  return [];
}

export function getStoredTokens(): { access: string | null; refresh: string | null } {
  if (typeof window === 'undefined') return { access: null, refresh: null };
  return {
    access: localStorage.getItem(ACCESS_KEY),
    refresh: localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(access: string, refresh: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function refreshAccessToken(): Promise<string | null> {
  const { refresh } = getStoredTokens();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) {
      clearStoredTokens();
      return null;
    }
    const data = await res.json();
    if (data.access) {
      setStoredTokens(data.access, data.refresh || refresh);
      return data.access;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { retries?: number; skipAuth?: boolean } = {}
): Promise<T> {
  const { retries = 1, skipAuth = false, headers = {}, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const { access } = getStoredTokens();
  const reqHeaders = new Headers(headers);
  if (!reqHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (!skipAuth && access) {
    reqHeaders.set('Authorization', `Bearer ${access}`);
  }

  let attempt = 0;
  let lastError: unknown;

  while (attempt <= retries) {
    try {
      let response = await fetch(url, { ...rest, headers: reqHeaders });

      if (response.status === 401 && !skipAuth) {
        const renewed = await refreshAccessToken();
        if (renewed) {
          reqHeaders.set('Authorization', `Bearer ${renewed}`);
          response = await fetch(url, { ...rest, headers: reqHeaders });
        }
      }

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await response.json() : await response.text();

      if (!response.ok) {
        throw new ApiError(getApiErrorMessage(payload, response.status), response.status, payload);
      }

      return payload as T;
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError && err.status < 500) {
        throw err;
      }
      attempt += 1;
      if (attempt <= retries) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}
