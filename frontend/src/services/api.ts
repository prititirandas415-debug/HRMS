/**
 * API client — Axios instance with JWT auth and graceful error handling.
 * All frontend services import this to communicate with the backend.
 */

const BASE_URL = '/api';

// Lightweight fetch-based API client (no extra deps needed — axios not in package.json)
const TOKEN_KEY = 'hrms_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ success: boolean; data?: T; error?: string }> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const json = await res.json().catch(() => ({
      success: false,
      error: res.ok ? 'Invalid server response' : `Request failed (${res.status})`,
    }));

    if (res.status === 401) {
      removeToken();
      localStorage.removeItem('hrms_current_user');
    }

    if (!res.ok && json.success !== false) {
      return { success: false, error: json.error || `Request failed (${res.status})` };
    }
    return json;
  } catch {
    return { success: false, error: 'Unable to reach the server. Please try again.' };
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

/** Returns true if the backend is reachable */
export async function isBackendAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/health', { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}
