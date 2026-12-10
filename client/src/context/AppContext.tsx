import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import {
  ActiveGameState,
  CharacterCustomization,
  CharacterDefinition,
  ChatMessageItem,
  MapConfig,
  RoomLobbyState,
  SoundPreferencesRecord,
} from '../types/game';
import {
  apiRequest,
  getStoredGuestSession,
  saveStoredGuestSession,
  StoredGuestSession,
} from '../services/api';
import { getSocket } from '../socket/socketClient';
import { audioEngine } from '../services/audio';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

interface AppContextValue {
  loadingBootstrap: boolean;
  guestSession: StoredGuestSession | null;
  hasConfirmedGuestProfile: boolean;
  serverInstanceId: string | null;
  serverRestartedNotice: boolean;
  dismissServerRestartNotice: () => void;
  connectionStatus: ConnectionStatus;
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
  saveGuestIdentity: (
    name: string,
    charId: string,
    custom: CharacterCustomization,
    markConfirmed?: boolean
  ) => Promise<StoredGuestSession | null>;
  updateSoundPrefs: (next: Partial<SoundPreferencesRecord>) => void;
  toggleMutePlayer: (playerKey: string) => void;
  toggleBlockPlayer: (playerKey: string) => void;
  clearRoomState: () => void;
  setRoomLobby: React.Dispatch<React.SetStateAction<RoomLobbyState | null>>;
  setGameState: React.Dispatch<React.SetStateAction<ActiveGameState | null>>;
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessageItem[]>>;
}

const AppContext = createContext<AppContextValue | null>(null);
const CONFIRMED_FLAG_KEY = 'abhi_city_guest_confirmed';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [guestSession, setGuestSession] = useState<StoredGuestSession | null>(() => getStoredGuestSession());
  const [hasConfirmedGuestProfile, setHasConfirmedGuestProfile] = useState<boolean>(
    () => localStorage.getItem(CONFIRMED_FLAG_KEY) === '1'
  );
  const [serverInstanceId, setServerInstanceId] = useState<string | null>(null);
  const [serverRestartedNotice, setServerRestartedNotice] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');

  const [soundPrefs, setSoundPrefs] = useState<SoundPreferencesRecord>(audioEngine.getPrefs());
  const [characters, setCharacters] = useState<CharacterDefinition[]>([]);
  const [maps, setMaps] = useState<MapConfig[]>([]);

  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomLobby, setRoomLobby] = useState<RoomLobbyState | null>(null);
  const [gameState, setGameState] = useState<ActiveGameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [mutedPlayers, setMutedPlayers] = useState<Set<string>>(new Set());
  const [blockedPlayers, setBlockedPlayers] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ id: number; text: string; kind: 'error' | 'info' | 'success' } | null>(null);

  const blockedRef = useRef(blockedPlayers);
  blockedRef.current = blockedPlayers;
  const serverIdRef = useRef<string | null>(null);

  const playerKey = guestSession?.guestId || '';
  const guestName = guestSession?.nickname || 'GuestTycoon';
  const guestCharId = guestSession?.characterId || 'char_01_peace_hippie';
  const guestCustomization = guestSession?.customization || { tokenRingColor: '#19D3AE' };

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

  // Bootstrap characters, maps, and server-validated guest session
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = getStoredGuestSession();
        const [charRes, mapRes, sessRes] = await Promise.all([
          apiRequest<{ characters: CharacterDefinition[] }>('/characters'),
          apiRequest<{ maps: MapConfig[] }>('/maps'),
          apiRequest<{
            restored: boolean;
            serverRestarted: boolean;
            serverInstanceId: string;
            session: StoredGuestSession;
          }>('/guest/session', {
            method: 'POST',
            body: JSON.stringify({
              sessionToken: stored?.sessionToken,
              nickname: stored?.nickname,
              characterId: stored?.characterId,
              customization: stored?.customization,
            }),
          }),
        ]);

        if (!active) return;
        setCharacters(charRes.characters);
        setMaps(mapRes.maps);

        const nextSession: StoredGuestSession = {
          ...sessRes.session,
          serverInstanceId: sessRes.serverInstanceId,
        };
        saveStoredGuestSession(nextSession);
        setGuestSession(nextSession);
        setServerInstanceId(sessRes.serverInstanceId);
        serverIdRef.current = sessRes.serverInstanceId;

        if (sessRes.serverRestarted) {
          setServerRestartedNotice(true);
        }
      } catch (err) {
        console.error('Guest bootstrap failed:', err);
        showToast('Could not connect to game server. Retrying...', 'error');
      } finally {
        if (active) setLoadingBootstrap(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  // Attach Socket.IO listeners once bootstrap completes
  useEffect(() => {
    if (loadingBootstrap) return;
    const s = getSocket(guestSession);
    setSocket(s);
    setConnectionStatus(s.connected ? 'connected' : 'connecting');

    const onConnect = () => {
      setConnectionStatus('connected');
    };

    const onDisconnect = () => {
      setConnectionStatus('reconnecting');
    };

    const onReconnectAttempt = () => {
      setConnectionStatus('reconnecting');
    };

    const onConnectError = () => {
      setConnectionStatus('disconnected');
    };

    const onGuestSession = (data: {
      session: StoredGuestSession;
      serverInstanceId: string;
      serverRestarted?: boolean;
    }) => {
      const next: StoredGuestSession = {
        ...data.session,
        serverInstanceId: data.serverInstanceId,
      };
      saveStoredGuestSession(next);
      setGuestSession(next);

      if (serverIdRef.current && serverIdRef.current !== data.serverInstanceId) {
        setServerRestartedNotice(true);
        setRoomLobby(null);
        setGameState(null);
        showToast('Game server restarted. Previous in-memory matches were reset.', 'info');
      } else if (data.serverRestarted) {
        setServerRestartedNotice(true);
      }

      serverIdRef.current = data.serverInstanceId;
      setServerInstanceId(data.serverInstanceId);

      // Update socket auth payload for future reconnects
      s.auth = {
        sessionToken: next.sessionToken,
        guestName: next.nickname,
        characterId: next.characterId,
        customization: next.customization,
      };
    };

    const onRoomCreated = (data: { room: RoomLobbyState }) => {
      setRoomLobby(data.room);
      setChatMessages([]);
    };
    const onRoomUpdated = (data: { room: RoomLobbyState }) => {
      setRoomLobby(data.room);
    };
    const onRoomNotFound = (data: { message: string }) => {
      setRoomLobby(null);
      setGameState(null);
      showToast(data.message || 'Room no longer exists.', 'error');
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
      const currentKey = getStoredGuestSession()?.guestId;
      if (currentKey && data.currentTurnPlayerKey === currentKey) {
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

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);
    s.io.on('reconnect_attempt', onReconnectAttempt);
    s.on('guest-session', onGuestSession);
    s.on('room-created', onRoomCreated);
    s.on('room-updated', onRoomUpdated);
    s.on('room-not-found', onRoomNotFound);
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
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
      s.io.off('reconnect_attempt', onReconnectAttempt);
      s.off('guest-session', onGuestSession);
      s.off('room-created', onRoomCreated);
      s.off('room-updated', onRoomUpdated);
      s.off('room-not-found', onRoomNotFound);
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
  }, [loadingBootstrap, showToast]);

  const saveGuestIdentity = async (
    name: string,
    charId: string,
    custom: CharacterCustomization,
    markConfirmed = true
  ): Promise<StoredGuestSession | null> => {
    const cleanName = name.trim().slice(0, 24) || 'GuestTycoon';
    if (markConfirmed) {
      localStorage.setItem(CONFIRMED_FLAG_KEY, '1');
      setHasConfirmedGuestProfile(true);
    }

    try {
      const res = await apiRequest<{ serverInstanceId: string; session: StoredGuestSession }>('/guest/session', {
        method: 'POST',
        body: JSON.stringify({
          sessionToken: guestSession?.sessionToken,
          nickname: cleanName,
          characterId: charId,
          customization: custom,
        }),
      });
      const updated: StoredGuestSession = {
        ...res.session,
        serverInstanceId: res.serverInstanceId,
      };
      saveStoredGuestSession(updated);
      setGuestSession(updated);
      if (socket) {
        socket.auth = {
          sessionToken: updated.sessionToken,
          guestName: updated.nickname,
          characterId: updated.characterId,
          customization: updated.customization,
        };
        socket.emit('update-guest-profile', {
          nickname: updated.nickname,
          characterId: updated.characterId,
          customization: updated.customization,
        });
      }
      return updated;
    } catch (err: any) {
      showToast(err.message || 'Could not update guest session.', 'error');
      return null;
    }
  };

  const updateSoundPrefs = (next: Partial<SoundPreferencesRecord>) => {
    const merged = { ...soundPrefs, ...next };
    setSoundPrefs(merged);
    audioEngine.setPrefs(merged);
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
        loadingBootstrap,
        guestSession,
        hasConfirmedGuestProfile,
        serverInstanceId,
        serverRestartedNotice,
        dismissServerRestartNotice: () => setServerRestartedNotice(false),
        connectionStatus,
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
        saveGuestIdentity,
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
