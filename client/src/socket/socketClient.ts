import { io, Socket } from 'socket.io-client';
import { getStoredGuestSession, StoredGuestSession } from '../services/api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL
  ? import.meta.env.VITE_SOCKET_URL.replace(/\/+$/, '')
  : window.location.origin;

let socketInstance: Socket | null = null;

export function getSocket(session?: StoredGuestSession | null): Socket {
  if (!socketInstance) {
    const active = session || getStoredGuestSession();
    socketInstance = io(SOCKET_URL, {
      auth: {
        sessionToken: active?.sessionToken,
        guestName: active?.nickname,
        characterId: active?.characterId,
        customization: active?.customization,
      },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });
  }
  return socketInstance;
}

export function reconnectSocketWithSession(session?: StoredGuestSession | null): Socket {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  return getSocket(session);
}
