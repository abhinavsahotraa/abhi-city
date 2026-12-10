import { io, Socket } from 'socket.io-client';
import { getOrCreateGuestKey, getStoredToken } from '../services/api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

let socketInstance: Socket | null = null;

export function getSocket(guestName?: string): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      auth: {
        token: getStoredToken(),
        playerKey: getOrCreateGuestKey(),
        guestName: guestName || localStorage.getItem('abhi_city_guest_name') || undefined,
      },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 15,
      reconnectionDelay: 800,
    });
  }
  return socketInstance;
}

export function reconnectSocketWithAuth(guestName?: string): Socket {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  return getSocket(guestName);
}
