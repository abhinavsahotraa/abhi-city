import { CharacterCustomization } from '../types/game';

const SOCKET_ORIGIN = import.meta.env.VITE_SOCKET_URL
  ? import.meta.env.VITE_SOCKET_URL.replace(/\/+$/, '')
  : '';

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') ||
  (SOCKET_ORIGIN ? `${SOCKET_ORIGIN}/api` : '/api');

export interface StoredGuestSession {
  guestId: string;
  sessionToken: string;
  nickname: string;
  characterId: string;
  customization: CharacterCustomization;
  serverInstanceId?: string;
}

const GUEST_STORAGE_KEY = 'abhi_city_guest_session_v2';

export function getStoredGuestSession(): StoredGuestSession | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.sessionToken === 'string' && typeof parsed.guestId === 'string') {
      return parsed as StoredGuestSession;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveStoredGuestSession(session: StoredGuestSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } else {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const stored = getStoredGuestSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (stored?.sessionToken) {
    headers['x-guest-token'] = stored.sessionToken;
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
