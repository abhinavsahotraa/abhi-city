import crypto from 'crypto';
import type { Server, Socket } from 'socket.io';
import { verifyToken } from '../middleware/auth.js';
import { dbRepo } from '../database/repository.js';
import {
  buildUpgradeAction,
  buyPropertyAction,
  createTradeOfferAction,
  declareBankruptcyAction,
  declinePropertyAction,
  endTurnAction,
  payDebtAction,
  payPrisonFineAction,
  respondTradeOfferAction,
  rollDiceAction,
  roomManager,
  sellBuildingAction,
  toggleMortgageAction,
} from './roomManager.js';

interface SocketIdentity {
  playerKey: string;
  userId: number | null;
  displayName: string;
  characterId?: string;
}

export function registerSocketHandlers(io: Server): void {
  roomManager.attachIo(io);

  io.on('connection', async (socket: Socket) => {
    const authToken = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null;
    const clientGuestKey = typeof socket.handshake.auth?.playerKey === 'string' ? socket.handshake.auth.playerKey : null;
    const guestName = typeof socket.handshake.auth?.guestName === 'string' ? socket.handshake.auth.guestName.trim().slice(0, 24) : '';

    const identity: SocketIdentity = {
      playerKey: clientGuestKey || `guest_${crypto.randomBytes(5).toString('hex')}`,
      userId: null,
      displayName: guestName || `Player_${crypto.randomInt(100, 999)}`,
    };

    if (authToken) {
      const payload = verifyToken(authToken);
      if (payload) {
        const profile = await dbRepo.getProfile(payload.userId);
        identity.userId = payload.userId;
        identity.playerKey = `user_${payload.userId}`;
        identity.displayName = profile?.nickname || payload.username;
        identity.characterId = profile?.selectedCharacterId;
        await dbRepo.setUserOnline(payload.userId, true);
      }
    }

    const chatTimestamps: number[] = [];

    const emitErr = (message: string) => {
      socket.emit('error-message', { message });
    };

    socket.on('create-room', async (payload: any, ack?: (res: any) => void) => {
      try {
        let customization = payload?.customization;
        let charId = payload?.characterId ?? identity.characterId;
        if (identity.userId) {
          const profile = await dbRepo.getProfile(identity.userId);
          if (profile) {
            charId = charId || profile.selectedCharacterId;
            customization = customization || profile.customization;
          }
        }
        const room = roomManager.createRoom({
          socketId: socket.id,
          playerKey: identity.playerKey,
          userId: identity.userId,
          displayName: String(payload?.displayName || identity.displayName).trim().slice(0, 24) || identity.displayName,
          characterId: charId,
          customization,
          mapId: String(payload?.mapId || 'mr_worldwide'),
          mode: payload?.mode || 'private',
          rules: payload?.rules,
        });
        await socket.join(room.lobby.roomCode);
        socket.emit('room-created', { room: room.lobby, playerKey: identity.playerKey });
        socket.emit('room-updated', { room: room.lobby });
        ack?.({ ok: true, roomCode: room.lobby.roomCode, room: room.lobby, playerKey: identity.playerKey });
      } catch (err) {
        console.error('[Socket] create-room error:', err);
        emitErr('Could not create room.');
        ack?.({ ok: false, error: 'Could not create room.' });
      }
    });

    socket.on('join-room', async (payload: any, ack?: (res: any) => void) => {
      try {
        const roomCode = String(payload?.roomCode || '').toUpperCase().trim();
        let customization = payload?.customization;
        let charId = payload?.characterId ?? identity.characterId;
        if (identity.userId) {
          const profile = await dbRepo.getProfile(identity.userId);
          if (profile) {
            charId = charId || profile.selectedCharacterId;
            customization = customization || profile.customization;
          }
        }
        const res = roomManager.joinRoom({
          roomCode,
          socketId: socket.id,
          playerKey: identity.playerKey,
          userId: identity.userId,
          displayName: String(payload?.displayName || identity.displayName).trim().slice(0, 24) || identity.displayName,
          characterId: charId,
          customization,
        });
        if (!res.ok || !res.room) {
          emitErr(res.error || 'Cannot join room.');
          ack?.({ ok: false, error: res.error });
          return;
        }
        await socket.join(roomCode);
        io.to(roomCode).emit('player-joined', { playerKey: identity.playerKey, reconnected: Boolean(res.reconnected) });
        io.to(roomCode).emit('room-updated', { room: res.room.lobby });
        if (res.room.game) {
          socket.emit('game-started', { state: res.room.game });
          socket.emit('game-state-updated', { state: res.room.game });
        }
        ack?.({
          ok: true,
          room: res.room.lobby,
          game: res.room.game,
          chat: res.room.chat,
          playerKey: identity.playerKey,
        });
      } catch (err) {
        console.error('[Socket] join-room error:', err);
        emitErr('Could not join room.');
        ack?.({ ok: false, error: 'Could not join room.' });
      }
    });

    socket.on('leave-room', () => {
      const sess = roomManager.getSession(socket.id);
      if (sess) {
        socket.leave(sess.roomCode);
        roomManager.leaveRoom(socket.id);
      }
    });

    socket.on('player-ready', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.toggleReady(sess.roomCode, sess.playerKey, payload?.ready);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('select-character', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.selectCharacter(sess.roomCode, sess.playerKey, payload?.characterId, payload?.customization);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('select-map', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.selectMap(sess.roomCode, sess.playerKey, payload?.mapId);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('update-room-rules', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.updateRules(sess.roomCode, sess.playerKey, payload?.rules || {});
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('add-bot', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.addBot(sess.roomCode, sess.playerKey);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('kick-player', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.removePlayerOrBot(sess.roomCode, sess.playerKey, payload?.playerKey);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('set-team', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.setTeam(sess.roomCode, sess.playerKey, payload?.playerKey || sess.playerKey, Number(payload?.teamIndex || 0));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('start-game', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.startGame(sess.roomCode, sess.playerKey);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('rematch-game', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.rematchGame(sess.roomCode, sess.playerKey);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('request-game-state', (payload: any) => {
      const code = String(payload?.roomCode || roomManager.getSession(socket.id)?.roomCode || '').toUpperCase();
      const room = roomManager.getRoom(code);
      if (!room) return;
      socket.emit('room-updated', { room: room.lobby });
      if (room.game) {
        socket.emit('game-state-updated', { state: room.game });
      }
    });

    // --- Authoritative Game Actions ---
    socket.on('roll-dice', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => rollDiceAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('pay-prison-fine', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        payPrisonFineAction(s, sess.playerKey, Boolean(payload?.useCard))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('buy-property', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => buyPropertyAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('decline-property', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        declinePropertyAction(s, sess.playerKey)
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('build-house', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        buildUpgradeAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('build-hotel', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        buildUpgradeAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('sell-building', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        sellBuildingAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('mortgage-property', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        toggleMortgageAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-offer', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        createTradeOfferAction(
          s,
          sess.playerKey,
          String(payload?.recipientKey || ''),
          Number(payload?.offeredCash || 0),
          Number(payload?.requestedCash || 0),
          Array.isArray(payload?.offeredTileIds) ? payload.offeredTileIds.map(String) : [],
          Array.isArray(payload?.requestedTileIds) ? payload.requestedTileIds.map(String) : []
        )
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-accept', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'accept')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-reject', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'reject')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-cancel', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'cancel')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('pay-debt', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => payDebtAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('declare-bankruptcy', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        declareBankruptcyAction(s, sess.playerKey)
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('end-turn', () => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => endTurnAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('send-chat-message', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const now = Date.now();
      while (chatTimestamps.length && now - chatTimestamps[0] > 6000) {
        chatTimestamps.shift();
      }
      if (chatTimestamps.length >= 5) {
        emitErr('Slow down! Chat rate limit reached.');
        return;
      }
      chatTimestamps.push(now);
      const res = roomManager.postChatMessage(
        sess.roomCode,
        sess.playerKey,
        payload?.channel === 'team' ? 'team' : 'global',
        String(payload?.text || '')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('disconnect', async () => {
      roomManager.handleDisconnect(socket.id);
      if (identity.userId) {
        await dbRepo.setUserOnline(identity.userId, false);
      }
    });
  });
}
