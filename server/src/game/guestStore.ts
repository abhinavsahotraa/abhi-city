import crypto from 'crypto';
import { CHARACTERS } from '../config/characters.js';
import { CharacterCustomization } from './types.js';

export interface GuestSession {
  guestId: string;
  sessionToken: string;
  nickname: string;
  characterId: string;
  customization: CharacterCustomization;
  createdAt: number;
  lastActiveAt: number;
  activeSocketId: string | null;
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function sanitizeNickname(raw: unknown, fallback = 'GuestTycoon'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function sanitizeCharacterId(raw: unknown): string {
  if (typeof raw === 'string' && CHARACTERS.some((c) => c.id === raw)) {
    return raw;
  }
  return CHARACTERS[0].id;
}

export function sanitizeCustomization(raw: unknown, characterId: string): CharacterCustomization {
  const def = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    hatColor: typeof obj.hatColor === 'string' && HEX_COLOR_RE.test(obj.hatColor) ? obj.hatColor : def.defaultHatColor,
    hairColor: typeof obj.hairColor === 'string' && HEX_COLOR_RE.test(obj.hairColor) ? obj.hairColor : def.defaultHairColor,
    clothingColor:
      typeof obj.clothingColor === 'string' && HEX_COLOR_RE.test(obj.clothingColor)
        ? obj.clothingColor
        : def.defaultOutfitColor,
    accessoryColor:
      typeof obj.accessoryColor === 'string' && HEX_COLOR_RE.test(obj.accessoryColor)
        ? obj.accessoryColor
        : def.defaultAccentColor,
    tokenRingColor:
      typeof obj.tokenRingColor === 'string' && HEX_COLOR_RE.test(obj.tokenRingColor) ? obj.tokenRingColor : '#19D3AE',
  };
}

class GuestSessionStore {
  public readonly serverInstanceId = `srv_${crypto.randomBytes(6).toString('hex')}`;
  private sessionsByToken = new Map<string, GuestSession>();
  private tokenByGuestId = new Map<string, string>();

  createSession(params: {
    nickname?: unknown;
    characterId?: unknown;
    customization?: unknown;
  }): GuestSession {
    const guestId = `guest_${crypto.randomBytes(6).toString('hex')}`;
    const sessionToken = crypto.randomBytes(24).toString('hex');
    const characterId = sanitizeCharacterId(params.characterId);
    const nickname = sanitizeNickname(params.nickname, `Tycoon_${guestId.slice(-4).toUpperCase()}`);
    const customization = sanitizeCustomization(params.customization, characterId);
    const now = Date.now();

    const session: GuestSession = {
      guestId,
      sessionToken,
      nickname,
      characterId,
      customization,
      createdAt: now,
      lastActiveAt: now,
      activeSocketId: null,
    };

    this.sessionsByToken.set(sessionToken, session);
    this.tokenByGuestId.set(guestId, sessionToken);
    return session;
  }

  getByToken(token: unknown): GuestSession | null {
    if (typeof token !== 'string' || !token.trim()) return null;
    const sess = this.sessionsByToken.get(token.trim()) ?? null;
    if (sess) {
      sess.lastActiveAt = Date.now();
    }
    return sess;
  }

  getByGuestId(guestId: string): GuestSession | null {
    const token = this.tokenByGuestId.get(guestId);
    if (!token) return null;
    return this.sessionsByToken.get(token) ?? null;
  }

  updateSession(
    token: string,
    updates: {
      nickname?: unknown;
      characterId?: unknown;
      customization?: unknown;
    }
  ): GuestSession | null {
    const sess = this.getByToken(token);
    if (!sess) return null;
    if (updates.characterId !== undefined) {
      sess.characterId = sanitizeCharacterId(updates.characterId);
    }
    if (updates.nickname !== undefined) {
      sess.nickname = sanitizeNickname(updates.nickname, sess.nickname);
    }
    if (updates.customization !== undefined) {
      sess.customization = sanitizeCustomization(updates.customization, sess.characterId);
    }
    sess.lastActiveAt = Date.now();
    return sess;
  }

  bindSocket(token: string, socketId: string): void {
    const sess = this.getByToken(token);
    if (sess) {
      sess.activeSocketId = socketId;
      sess.lastActiveAt = Date.now();
    }
  }

  unbindSocket(socketId: string): void {
    for (const sess of this.sessionsByToken.values()) {
      if (sess.activeSocketId === socketId) {
        sess.activeSocketId = null;
      }
    }
  }

  countActiveSessions(): number {
    return this.sessionsByToken.size;
  }
}

export const guestStore = new GuestSessionStore();
