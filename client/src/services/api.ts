const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('abhi_city_token');
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem('abhi_city_token', token);
  else localStorage.removeItem('abhi_city_token');
}

export function getOrCreateGuestKey(): string {
  let key = localStorage.getItem('abhi_city_guest_key');
  if (!key) {
    key = `guest_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('abhi_city_guest_key', key);
  }
  return key;
}

export async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
