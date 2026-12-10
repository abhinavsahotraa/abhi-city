import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import {
  ActiveGameState,
  CharacterCustomization,
  CharacterDefinition,
  ChatMessageItem,
  MapConfig,
  PlayerStatsRecord,
  RoomLobbyState,
  SoundPreferencesRecord,
  UserProfileRecord,
} from '../types/game';
import { apiRequest, getOrCreateGuestKey, getStoredToken, setStoredToken } from '../services/api';
import { getSocket, reconnectSocketWithAuth } from '../socket/socketClient';
import { audioEngine } from '../services/audio';

interface AuthUser {
  id: number;
  username: string;
  email: string;
}

interface AppContextValue {
  loadingAuth: boolean;
  user: AuthUser | null;
  profile: UserProfileRecord | null;
  stats: PlayerStatsRecord | null;
  soundPrefs: SoundPreferencesRecord;
  characters: CharacterDefinition[];
  maps: MapConfig[];
  playerKey: string;
  guestName: string;
  guestCharId: string;
  guestCustomization: CharacterCustomization;
  socket: Socket | null;
  roomLobby: RoomLobbyState | null;
  gameState: ActiveGameState | null;
  chatMessages: ChatMessageItem[];
  mutedPlayers: Set<string>;
  blockedPlayers: Set<string>;
  toast: { id: number; text: string; kind: 'error' | 'info' | 'success' } | null;
  showToast: (text: string, kind?: 'error' | 'info' | 'success') => void;
  setGuestIdentity: (name: string, charId: string, custom: CharacterCustomization) => void;
  loginWithCredentials: (identifier: string, password: string) => Promise<void>;
  registerAccount: (username: string, email: string, password: string, characterId: string) => Promise<void>;
  logoutAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateSoundPrefs: (next: Partial<SoundPreferencesRecord>) => Promise<void>;
  toggleMutePlayer: (playerKey: string) => void;
  toggleBlockPlayer: (playerKey: string) => void;
  clearRoomState: () => void;
  setRoomLobby: React.Dispatch<React.SetStateAction<RoomLobbyState | null>>;
  setGameState: React.Dispatch<React.SetStateAction<ActiveGameState | null>>;
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessageItem[]>>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [stats, setStats] = useState<PlayerStatsRecord | null>(null);
  const [soundPrefs, setSoundPrefs] = useState<SoundPreferencesRecord>(audioEngine.getPrefs());
  const [characters, setCharacters] = useState<CharacterDefinition[]>([]);
  const [maps, setMaps] = useState<MapConfig[]>([]);

  const [guestName, setGuestName] = useState<string>(() => localStorage.getItem('abhi_city_guest_name') || 'TycoonGuest');
  const [guestCharId, setGuestCharId] = useState<string>(
    () => localStorage.getItem('abhi_city_guest_char') || 'char_01_peace_hippie'
  );
  const [guestCustomization, setGuestCustomization] = useState<CharacterCustomization>(() => {
    try {
      const raw = localStorage.getItem('abhi_city_guest_custom');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { tokenRingColor: '#19D3AE' };
  });

  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomLobby, setRoomLobby] = useState<RoomLobbyState | null>(null);
  const [gameState, setGameState] = useState<ActiveGameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [mutedPlayers, setMutedPlayers] = useState<Set<string>>(new Set());
  const [blockedPlayers, setBlockedPlayers] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ id: number; text: string; kind: 'error' | 'info' | 'success' } | null>(null);
  const blockedRef = useRef(blockedPlayers);
  blockedRef.current = blockedPlayers;

  const playerKey = user ? `user_${user.id}` : getOrCreateGuestKey();

  const showToast = useCallback((text: string, kind: 'error' | 'info' | 'success' = 'info') => {
    setToast({ id: Date.now(), text, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const onFirstGesture = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  // Load characters, maps, and current auth session
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [charRes, mapRes] = await Promise.all([
          apiRequest<{ characters: CharacterDefinition[] }>('/characters'),
          apiRequest<{ maps: MapConfig[] }>('/maps'),
        ]);
        if (!active) return;
        setCharacters(charRes.characters);
        setMaps(mapRes.maps);

        const token = getStoredToken();
        if (token) {
          try {
            const me = await apiRequest<{
              user: AuthUser;
              profile: UserProfileRecord;
              stats: PlayerStatsRecord;
              soundPreferences: SoundPreferencesRecord;
            }>('/auth/me');
            if (!active) return;
            setUser(me.user);
            setProfile(me.profile);
            setStats(me.stats);
            if (me.soundPreferences) {
              setSoundPrefs(me.soundPreferences);
              audioEngine.setPrefs(me.soundPreferences);
            }
          } catch {
            setStoredToken(null);
          }
        }
      } catch (err) {
        console.error('Init bootstrap failed:', err);
      } finally {
        if (active) setLoadingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Attach Socket.IO listeners
  useEffect(() => {
    if (loadingAuth) return;
    const s = getSocket(guestName);
    setSocket(s);

    const onRoomCreated = (data: { room: RoomLobbyState }) => {
      setRoomLobby(data.room);
      setChatMessages([]);
    };
    const onRoomUpdated = (data: { room: RoomLobbyState }) => {
      setRoomLobby(data.room);
    };
    const onPlayerJoined = () => audioEngine.playSfx('join');
    const onPlayerLeft = () => audioEngine.playSfx('leave');
    const onGameStarted = (data: { state: ActiveGameState }) => {
      setGameState(data.state);
      audioEngine.playSfx('turn');
    };
    const onGameStateUpdated = (data: { state: ActiveGameState }) => {
      setGameState(data.state);
    };
    const onDiceResult = () => audioEngine.playSfx('diceLand');
    const onPlayerMoved = () => audioEngine.playSfx('moveStep');
    const onPropertyPurchased = () => audioEngine.playSfx('buy');
    const onRentPaid = () => audioEngine.playSfx('rent');
    const onTurnChanged = (data: { currentTurnPlayerKey: string }) => {
      if (data.currentTurnPlayerKey === playerKey) {
        audioEngine.playSfx('turn');
      }
    };
    const onPlayerBankrupt = () => audioEngine.playSfx('bankrupt');
    const onGameOver = () => audioEngine.playSfx('win');
    const onChatMessage = (data: { message: ChatMessageItem }) => {
      if (blockedRef.current.has(data.message.senderKey)) return;
      setChatMessages((prev) => [...prev.slice(-99), data.message]);
    };
    const onErrorMessage = (data: { message: string }) => {
      showToast(data.message, 'error');
    };

    s.on('room-created', onRoomCreated);
    s.on('room-updated', onRoomUpdated);
    s.on('player-joined', onPlayerJoined);
    s.on('player-left', onPlayerLeft);
    s.on('game-started', onGameStarted);
    s.on('game-state-updated', onGameStateUpdated);
    s.on('dice-result', onDiceResult);
    s.on('player-moved', onPlayerMoved);
    s.on('property-purchased', onPropertyPurchased);
    s.on('rent-paid', onRentPaid);
    s.on('turn-changed', onTurnChanged);
    s.on('player-bankrupt', onPlayerBankrupt);
    s.on('game-over', onGameOver);
    s.on('chat-message', onChatMessage);
    s.on('error-message', onErrorMessage);

    return () => {
      s.off('room-created', onRoomCreated);
      s.off('room-updated', onRoomUpdated);
      s.off('player-joined', onPlayerJoined);
      s.off('player-left', onPlayerLeft);
      s.off('game-started', onGameStarted);
      s.off('game-state-updated', onGameStateUpdated);
      s.off('dice-result', onDiceResult);
      s.off('player-moved', onPlayerMoved);
      s.off('property-purchased', onPropertyPurchased);
      s.off('rent-paid', onRentPaid);
      s.off('turn-changed', onTurnChanged);
      s.off('player-bankrupt', onPlayerBankrupt);
      s.off('game-over', onGameOver);
      s.off('chat-message', onChatMessage);
      s.off('error-message', onErrorMessage);
    };
  }, [loadingAuth, playerKey, guestName, showToast]);

  const setGuestIdentity = (name: string, charId: string, custom: CharacterCustomization) => {
    setGuestName(name);
    setGuestCharId(charId);
    setGuestCustomization(custom);
    localStorage.setItem('abhi_city_guest_name', name);
    localStorage.setItem('abhi_city_guest_char', charId);
    localStorage.setItem('abhi_city_guest_custom', JSON.stringify(custom));
  };

  const loginWithCredentials = async (identifier: string, password: string) => {
    const res = await apiRequest<{
      token: string;
      user: AuthUser;
      profile: UserProfileRecord;
      stats: PlayerStatsRecord;
      soundPreferences: SoundPreferencesRecord;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    setProfile(res.profile);
    setStats(res.stats);
    if (res.soundPreferences) {
      setSoundPrefs(res.soundPreferences);
      audioEngine.setPrefs(res.soundPreferences);
    }
    setSocket(reconnectSocketWithAuth());
  };

  const registerAccount = async (username: string, email: string, password: string, characterId: string) => {
    const res = await apiRequest<{
      token: string;
      user: AuthUser;
      profile: UserProfileRecord;
      stats: PlayerStatsRecord;
      soundPreferences: SoundPreferencesRecord;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, characterId }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    setProfile(res.profile);
    setStats(res.stats);
    if (res.soundPreferences) {
      setSoundPrefs(res.soundPreferences);
      audioEngine.setPrefs(res.soundPreferences);
    }
    setSocket(reconnectSocketWithAuth());
  };

  const logoutAccount = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
    setUser(null);
    setProfile(null);
    setStats(null);
    setRoomLobby(null);
    setGameState(null);
    setSocket(reconnectSocketWithAuth(guestName));
  };

  const refreshProfile = async () => {
    if (!getStoredToken()) return;
    const res = await apiRequest<{ profile: UserProfileRecord; stats: PlayerStatsRecord }>('/profile');
    setProfile(res.profile);
    setStats(res.stats);
  };

  const updateSoundPrefs = async (next: Partial<SoundPreferencesRecord>) => {
    const merged = { ...soundPrefs, ...next };
    setSoundPrefs(merged);
    audioEngine.setPrefs(merged);
    if (user) {
      await apiRequest('/profile/sound', {
        method: 'PUT',
        body: JSON.stringify(merged),
      }).catch(() => undefined);
    }
  };

  const toggleMutePlayer = (key: string) => {
    setMutedPlayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleBlockPlayer = (key: string) => {
    setBlockedPlayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const clearRoomState = () => {
    socket?.emit('leave-room');
    setRoomLobby(null);
    setGameState(null);
    setChatMessages([]);
  };

  return (
    <AppContext.Provider
      value={{
        loadingAuth,
        user,
        profile,
        stats,
        soundPrefs,
        characters,
        maps,
        playerKey,
        guestName,
        guestCharId,
        guestCustomization,
        socket,
        roomLobby,
        gameState,
        chatMessages,
        mutedPlayers,
        blockedPlayers,
        toast,
        showToast,
        setGuestIdentity,
        loginWithCredentials,
        registerAccount,
        logoutAccount,
        refreshProfile,
        updateSoundPrefs,
        toggleMutePlayer,
        toggleBlockPlayer,
        clearRoomState,
        setRoomLobby,
        setGameState,
        setChatMessages,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
