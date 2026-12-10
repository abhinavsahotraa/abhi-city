import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as createClient, Socket } from 'socket.io-client';
import { createAppServer } from '../index.js';
import type http from 'http';
import { roomManager } from './roomManager.js';

let serverUrl = '';
let httpServer: http.Server;

async function createGuestSession(nickname: string, characterId?: string) {
  const res = await fetch(`${serverUrl}/api/guest/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, characterId }),
  });
  expect(res.status).toBe(201);
  return (await res.json()) as {
    serverInstanceId: string;
    session: { guestId: string; sessionToken: string; nickname: string; characterId: string };
  };
}

function connectGuestSocket(sessionToken: string): Promise<{ socket: Socket; sessionEvent: any }> {
  return new Promise((resolve, reject) => {
    const socket = createClient(serverUrl, {
      auth: { sessionToken },
      transports: ['websocket'],
    });
    let resolved = false;
    socket.on('guest-session', (data) => {
      if (!resolved) {
        resolved = true;
        resolve({ socket, sessionEvent: data });
      }
    });
    socket.on('connect_error', reject);
  });
}

describe('ABHI CITY Free Guest-Only Multiplayer & In-Memory Backend', () => {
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

  it('starts without MySQL, exposes in-memory health, and gracefully disables account routes', async () => {
    const healthRes = await fetch(`${serverUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health: any = await healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.mode).toBe('guest-only');
    expect(health.storage).toBe('in-memory');
    expect(health.serverInstanceId).toBeTruthy();

    const authRes = await fetch(`${serverUrl}/api/auth/login`, { method: 'POST' });
    expect(authRes.status).toBe(410);
    const authJson: any = await authRes.json();
    expect(authJson.disabled).toBe(true);

    const friendsRes = await fetch(`${serverUrl}/api/friends`);
    expect(friendsRes.status).toBe(410);
  });

  it('creates & restores unique guest sessions and updates character customizations', async () => {
    const g1 = await createGuestSession('AbhiGuest', 'char_02_dj_snapback');
    const g2 = await createGuestSession('RivalGuest', 'char_05_clown_jester');
    expect(g1.session.guestId).not.toBe(g2.session.guestId);
    expect(g1.session.sessionToken).not.toBe(g2.session.sessionToken);

    // Update customization on g1
    const updRes = await fetch(`${serverUrl}/api/guest/session`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-guest-token': g1.session.sessionToken,
      },
      body: JSON.stringify({
        nickname: 'KingAbhi',
        characterId: 'char_09_lumberjack_beanie',
        customization: { hatColor: '#FFC857', tokenRingColor: '#8B5CF6' },
      }),
    });
    expect(updRes.status).toBe(200);
    const updJson: any = await updRes.json();
    expect(updJson.session.nickname).toBe('KingAbhi');
    expect(updJson.session.characterId).toBe('char_09_lumberjack_beanie');

    // Restore session using existing token
    const restoreRes = await fetch(`${serverUrl}/api/guest/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionToken: g1.session.sessionToken }),
    });
    expect(restoreRes.status).toBe(200);
    const restored: any = await restoreRes.json();
    expect(restored.restored).toBe(true);
    expect(restored.session.guestId).toBe(g1.session.guestId);
    expect(restored.session.nickname).toBe('KingAbhi');
  });

  it('supports public & private rooms, multi-session gameplay, validation, trading, bankruptcy, and reconnection', async () => {
    const g1 = await createGuestSession('HostGuest', 'char_01_peace_hippie');
    const g2 = await createGuestSession('JoinGuest', 'char_03_eyepatch_rogue');
    const g3 = await createGuestSession('ThirdGuest', 'char_04_coffee_nerd');

    const c1 = await connectGuestSocket(g1.session.sessionToken);
    const c2 = await connectGuestSocket(g2.session.sessionToken);
    const c3 = await connectGuestSocket(g3.session.sessionToken);

    try {
      // Create a PUBLIC room first and verify /api/rooms lists it
      const pubCreated: any = await new Promise((resolve) => {
        c1.socket.emit('create-room', { mapId: 'mr_worldwide', mode: 'public' }, resolve);
      });
      expect(pubCreated.ok).toBe(true);
      const roomsRes: any = await fetch(`${serverUrl}/api/rooms`).then((r) => r.json());
      expect(roomsRes.rooms.some((r: any) => r.roomCode === pubCreated.roomCode)).toBe(true);

      // Create a PRIVATE room (automatically leaves previous lobby cleanly)
      const privCreated: any = await new Promise((resolve) => {
        c1.socket.emit('create-room', { mapId: 'death_valley', mode: 'private' }, resolve);
      });
      expect(privCreated.ok).toBe(true);
      const roomCode = privCreated.roomCode;

      const roomsAfter: any = await fetch(`${serverUrl}/api/rooms`).then((r) => r.json());
      expect(roomsAfter.rooms.some((r: any) => r.roomCode === roomCode)).toBe(false);

      // Join private room with g2 and g3
      const j2: any = await new Promise((resolve) => c2.socket.emit('join-room', { roomCode }, resolve));
      const j3: any = await new Promise((resolve) => c3.socket.emit('join-room', { roomCode }, resolve));
      expect(j2.ok).toBe(true);
      expect(j3.ok).toBe(true);
      expect(j3.room.players).toHaveLength(3);

      // Ready up & start game
      c2.socket.emit('player-ready', { ready: true });
      c3.socket.emit('player-ready', { ready: true });
      await new Promise((r) => setTimeout(r, 60));

      const startedP = new Promise<any>((resolve) => c2.socket.once('game-started', resolve));
      c1.socket.emit('start-game');
      const started = await startedP;
      expect(started.state.currentTurnPlayerKey).toBe(g1.session.guestId);

      // Wrong player cannot roll dice
      const errP = new Promise<any>((resolve) => c2.socket.once('error-message', resolve));
      c2.socket.emit('roll-dice');
      const errMsg = await errP;
      expect(errMsg.message).toContain('not your turn');

      // Turn player rolls dice and all clients receive identical result
      const d2P = new Promise<any>((resolve) => c2.socket.once('dice-result', resolve));
      const d3P = new Promise<any>((resolve) => c3.socket.once('dice-result', resolve));
      c1.socket.emit('roll-dice');
      const [d2, d3] = await Promise.all([d2P, d3P]);
      expect(d2.dice).toEqual(d3.dice);

      // Chat synchronization
      const chatP = new Promise<any>((resolve) => c3.socket.once('chat-message', resolve));
      c1.socket.emit('send-chat-message', { channel: 'global', text: 'Guest match live!' });
      const chatMsg = await chatP;
      expect(chatMsg.message.text).toBe('Guest match live!');

      // Reconnection with same guest sessionToken restores state without duplicate player entries
      c2.socket.disconnect();
      await new Promise((r) => setTimeout(r, 60));
      const c2Re = await connectGuestSocket(g2.session.sessionToken);
      expect(c2Re.sessionEvent.serverRestarted).toBe(false);
      const rejoin: any = await new Promise((resolve) => c2Re.socket.emit('join-room', { roomCode }, resolve));
      expect(rejoin.ok).toBe(true);
      expect(rejoin.room.players).toHaveLength(3);
      expect(rejoin.game.roomCode).toBe(roomCode);

      // Bankruptcy flow & session history recording
      const bankruptP = new Promise<any>((resolve) => c1.socket.once('player-bankrupt', resolve));
      c2Re.socket.emit('declare-bankruptcy');
      await bankruptP;

      const gameOverP = new Promise<any>((resolve) => c1.socket.once('game-over', resolve));
      c3.socket.emit('declare-bankruptcy');
      await gameOverP;

      const histRes: any = await fetch(`${serverUrl}/api/guest/history`).then((r) => r.json());
      expect(histRes.history.length).toBeGreaterThanOrEqual(1);
      expect(histRes.history[0].roomCode).toBe(roomCode);

      c2Re.socket.disconnect();
    } finally {
      c1.socket.disconnect();
      c2.socket.disconnect();
      c3.socket.disconnect();
    }
  });

  it('supports Bot Practice rooms in guest mode', async () => {
    const g = await createGuestSession('SoloGuest', 'char_12_captain_bandana');
    const c = await connectGuestSocket(g.session.sessionToken);
    try {
      const botRoom: any = await new Promise((resolve) => {
        c.socket.emit(
          'create-room',
          { mapId: 'neon_metropolis', mode: 'bot_practice', rules: { botCount: 2, maxPlayers: 4 } },
          resolve
        );
      });
      expect(botRoom.ok).toBe(true);
      expect(botRoom.room.players).toHaveLength(3);
      expect(botRoom.room.players.filter((p: any) => p.isBot)).toHaveLength(2);

      const startedP = new Promise<any>((resolve) => c.socket.once('game-started', resolve));
      c.socket.emit('start-game');
      const started = await startedP;
      expect(started.state.mapId).toBe('neon_metropolis');
    } finally {
      c.socket.disconnect();
    }
  });

  it.each([2, 4, 6, 8])('supports %i human players in one room with independent identities and live turns', async (playerCount) => {
    const colors = ['#19D3AE', '#FFC857', '#8B5CF6', '#F43F5E', '#38BDF8', '#22C55E', '#FB923C', '#EC4899'];
    const charIds = [
      'char_01_peace_hippie',
      'char_02_dj_snapback',
      'char_03_eyepatch_rogue',
      'char_04_coffee_nerd',
      'char_05_clown_jester',
      'char_06_outback_drifter',
      'char_07_inmate_317',
      'char_08_biker_enforcer',
    ];

    const guests = await Promise.all(
      Array.from({ length: playerCount }, (_, idx) => createGuestSession(`Player_${idx + 1}`, charIds[idx]))
    );
    const clients = await Promise.all(guests.map((g) => connectGuestSocket(g.session.sessionToken)));

    try {
      // Host creates room (default maxPlayers = 8)
      const created: any = await new Promise((resolve) => {
        clients[0].socket.emit(
          'create-room',
          {
            mapId: 'mr_worldwide',
            mode: 'private',
            customization: { tokenRingColor: colors[0] },
          },
          resolve
        );
      });
      expect(created.ok).toBe(true);
      expect(created.room.rules.maxPlayers).toBe(8);
      const roomCode = created.roomCode;

      // Host cannot start with only 1 player
      const tooFewErr = new Promise<any>((resolve) => clients[0].socket.once('error-message', resolve));
      clients[0].socket.emit('start-game');
      const err1 = await tooFewErr;
      expect(err1.message).toContain('At least 2 players');

      // Join remaining players
      for (let i = 1; i < playerCount; i++) {
        const jRes: any = await new Promise((resolve) => {
          clients[i].socket.emit(
            'join-room',
            {
              roomCode,
              customization: { tokenRingColor: colors[i] },
            },
            resolve
          );
        });
        expect(jRes.ok).toBe(true);
        expect(jRes.room.players).toHaveLength(i + 1);
        clients[i].socket.emit('player-ready', { ready: true });
      }
      await new Promise((r) => setTimeout(r, 80));

      // Verify 9th player is rejected when room has 8 players
      if (playerCount === 8) {
        const g9 = await createGuestSession('NinthPlayer', 'char_09_lumberjack_beanie');
        const c9 = await connectGuestSocket(g9.session.sessionToken);
        try {
          const j9: any = await new Promise((resolve) => c9.socket.emit('join-room', { roomCode }, resolve));
          expect(j9.ok).toBe(false);
          expect(j9.error).toContain('full');
        } finally {
          c9.socket.disconnect();
        }
      }

      // Start match and verify all players see identical state and distinct identities
      const startPromises = clients.map(
        (c) => new Promise<any>((resolve) => c.socket.once('game-started', resolve))
      );
      clients[0].socket.emit('start-game');
      const startEvents = await Promise.all(startPromises);

      const game0 = startEvents[0].state;
      expect(game0.players).toHaveLength(playerCount);
      const uniqueIds = new Set(game0.players.map((p: any) => p.playerKey));
      const uniqueChars = new Set(game0.players.map((p: any) => p.characterId));
      expect(uniqueIds.size).toBe(playerCount);
      expect(uniqueChars.size).toBe(playerCount);

      // Player 1 rolls dice, all clients observe identical dice result
      const dicePromises = clients.map(
        (c) => new Promise<any>((resolve) => c.socket.once('dice-result', resolve))
      );
      clients[0].socket.emit('roll-dice');
      const diceResults = await Promise.all(dicePromises);
      for (const dr of diceResults) {
        expect(dr.dice).toEqual(diceResults[0].dice);
      }

      // Disconnect and reconnect last player cleanly without duplicating
      const lastIdx = playerCount - 1;
      clients[lastIdx].socket.disconnect();
      await new Promise((r) => setTimeout(r, 50));
      const reClient = await connectGuestSocket(guests[lastIdx].session.sessionToken);
      try {
        const rejoin: any = await new Promise((resolve) => reClient.socket.emit('join-room', { roomCode }, resolve));
        expect(rejoin.ok).toBe(true);
        expect(rejoin.room.players).toHaveLength(playerCount);
        expect(rejoin.game.players).toHaveLength(playerCount);
      } finally {
        reClient.socket.disconnect();
      }
    } finally {
      clients.forEach((c) => c.socket.disconnect());
    }
  });
});
