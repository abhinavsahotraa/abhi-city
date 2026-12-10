import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as createClient, Socket } from 'socket.io-client';
import { createAppServer } from '../index.js';
import type http from 'http';
import { roomManager } from './roomManager.js';

let serverUrl = '';
let httpServer: http.Server;

function connectPlayer(playerKey: string, guestName: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const s = createClient(serverUrl, {
      auth: { playerKey, guestName },
      transports: ['websocket'],
    });
    s.on('connect', () => resolve(s));
    s.on('connect_error', reject);
  });
}

describe('ABHI CITY Socket.IO Multiplayer Integration', () => {
  beforeAll(async () => {
    const appObj = await createAppServer();
    httpServer = appObj.httpServer;
    await new Promise<void>((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const addr = httpServer.address() as { port: number };
        serverUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    roomManager.shutdown();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it('supports room creation, 3-player join, ready, start, synchronized dice/movement, chat, and reconnection', async () => {
    const p1 = await connectPlayer('test_p1', 'HostAbhi');
    const p2 = await connectPlayer('test_p2', 'PlayerTwo');
    const p3 = await connectPlayer('test_p3', 'PlayerThree');

    try {
      const created: any = await new Promise((resolve) => {
        p1.emit('create-room', { mapId: 'death_valley', mode: 'private', displayName: 'HostAbhi' }, resolve);
      });
      expect(created.ok).toBe(true);
      const roomCode = created.roomCode;

      const joined2: any = await new Promise((resolve) => {
        p2.emit('join-room', { roomCode, displayName: 'PlayerTwo' }, resolve);
      });
      expect(joined2.ok).toBe(true);

      const joined3: any = await new Promise((resolve) => {
        p3.emit('join-room', { roomCode, displayName: 'PlayerThree' }, resolve);
      });
      expect(joined3.ok).toBe(true);
      expect(joined3.room.players).toHaveLength(3);

      // Ready up p2 and p3
      p2.emit('player-ready', { ready: true });
      p3.emit('player-ready', { ready: true });

      await new Promise((r) => setTimeout(r, 80));

      const gameStartedPromise = new Promise<any>((resolve) => {
        p2.once('game-started', resolve);
      });
      p1.emit('start-game');
      const started = await gameStartedPromise;
      expect(started.state.players).toHaveLength(3);
      expect(started.state.currentTurnPlayerKey).toBe('test_p1');

      // Listen for dice result on all players
      const p2DicePromise = new Promise<any>((resolve) => p2.once('dice-result', resolve));
      const p3DicePromise = new Promise<any>((resolve) => p3.once('dice-result', resolve));
      p1.emit('roll-dice');
      const [d2, d3] = await Promise.all([p2DicePromise, p3DicePromise]);
      expect(d2.dice).toEqual(d3.dice);

      // Chat synchronization
      const chatPromise = new Promise<any>((resolve) => p3.once('chat-message', resolve));
      p1.emit('send-chat-message', { channel: 'global', text: 'Welcome to Abhi City!' });
      const chatEv = await chatPromise;
      expect(chatEv.message.text).toBe('Welcome to Abhi City!');

      // Reconnection test: disconnect p2 and reconnect with same playerKey
      p2.disconnect();
      await new Promise((r) => setTimeout(r, 50));
      const p2Reconnect = await connectPlayer('test_p2', 'PlayerTwo');
      const rejoin: any = await new Promise((resolve) => {
        p2Reconnect.emit('join-room', { roomCode, displayName: 'PlayerTwo' }, resolve);
      });
      expect(rejoin.ok).toBe(true);
      expect(rejoin.game).not.toBeNull();
      expect(rejoin.game.roomCode).toBe(roomCode);
      p2Reconnect.disconnect();
    } finally {
      p1.disconnect();
      p2.disconnect();
      p3.disconnect();
    }
  });

  it('persists auth, profile customization, friends, and runs Bot Practice rooms cleanly', async () => {
    const suffix = Date.now().toString().slice(-6);
    const regA = await fetch(`${serverUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `abhi_${suffix}`,
        email: `abhi_${suffix}@test.local`,
        password: 'Password123!',
        characterId: 'char_02_dj_snapback',
      }),
    });
    expect(regA.status).toBe(201);
    const dataA: any = await regA.json();
    expect(dataA.token).toBeTruthy();

    const regB = await fetch(`${serverUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: `rival_${suffix}`,
        email: `rival_${suffix}@test.local`,
        password: 'Password123!',
        characterId: 'char_05_clown_jester',
      }),
    });
    expect(regB.status).toBe(201);
    const dataB: any = await regB.json();

    // Profile update & character customization persistence
    const profRes = await fetch(`${serverUrl}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({
        nickname: `KingAbhi_${suffix}`,
        selectedCharacterId: 'char_09_lumberjack_beanie',
        customization: { hatColor: '#FFC857', tokenRingColor: '#8B5CF6' },
      }),
    });
    expect(profRes.status).toBe(200);
    const profJson: any = await profRes.json();
    expect(profJson.profile.selectedCharacterId).toBe('char_09_lumberjack_beanie');
    expect(profJson.profile.customization.hatColor).toBe('#FFC857');

    // Friends request & accept
    const reqFriend = await fetch(`${serverUrl}/api/friends/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataA.token}`,
      },
      body: JSON.stringify({ username: `rival_${suffix}` }),
    });
    expect(reqFriend.status).toBe(200);

    const listB: any = await fetch(`${serverUrl}/api/friends`, {
      headers: { Authorization: `Bearer ${dataB.token}` },
    }).then((r) => r.json());
    expect(listB.incoming.length).toBe(1);

    const acceptRes = await fetch(`${serverUrl}/api/friends/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${dataB.token}`,
      },
      body: JSON.stringify({ requestId: listB.incoming[0].id, accept: true }),
    });
    expect(acceptRes.status).toBe(200);

    // Bot Practice room via authenticated socket
    const authSocket: Socket = createClient(serverUrl, {
      auth: { token: dataA.token },
      transports: ['websocket'],
    });
    await new Promise<void>((resolve) => authSocket.on('connect', () => resolve()));

    try {
      const botRoom: any = await new Promise((resolve) => {
        authSocket.emit(
          'create-room',
          { mapId: 'mr_worldwide', mode: 'bot_practice', rules: { botCount: 2, maxPlayers: 4 } },
          resolve
        );
      });
      expect(botRoom.ok).toBe(true);
      expect(botRoom.room.players).toHaveLength(3);
      expect(botRoom.room.players.filter((p: any) => p.isBot)).toHaveLength(2);

      const startedP = new Promise<any>((resolve) => authSocket.once('game-started', resolve));
      authSocket.emit('start-game');
      const started = await startedP;
      expect(started.state.mapId).toBe('mr_worldwide');
    } finally {
      authSocket.disconnect();
    }
  });
});
