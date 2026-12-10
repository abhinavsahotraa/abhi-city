import type { Server, Socket } from 'socket.io';
import { GuestSession, guestStore } from '../game/guestStore.js';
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

export function registerSocketHandlers(io: Server): void {
  roomManager.attachIo(io);

  io.on('connection', (socket: Socket) => {
    const clientToken =
      typeof socket.handshake.auth?.sessionToken === 'string' ? socket.handshake.auth.sessionToken : null;
    const handshakeName = socket.handshake.auth?.guestName;
    const handshakeChar = socket.handshake.auth?.characterId;
    const handshakeCustom = socket.handshake.auth?.customization;

    let session: GuestSession;
    let serverRestarted = false;

    const existing = clientToken ? guestStore.getByToken(clientToken) : null;
    if (existing) {
      session = existing;
    } else {
      serverRestarted = Boolean(clientToken);
      session = guestStore.createSession({
        nickname: handshakeName,
        characterId: handshakeChar,
        customization: handshakeCustom,
      });
    }

    guestStore.bindSocket(session.sessionToken, socket.id);

    socket.emit('guest-session', {
      session,
      serverInstanceId: guestStore.serverInstanceId,
      serverRestarted,
    });

    const chatTimestamps: number[] = [];
    const actionTimestamps: number[] = [];

    const emitErr = (message: string) => {
      socket.emit('error-message', { message });
    };

    const allowAction = () => {
      const now = Date.now();
      while (actionTimestamps.length && now - actionTimestamps[0] > 3000) {
        actionTimestamps.shift();
      }
      if (actionTimestamps.length >= 20) {
        emitErr('Action rate limit exceeded. Please slow down.');
        return false;
      }
      actionTimestamps.push(now);
      return true;
    };

    socket.on('update-guest-profile', (payload: any, ack?: (res: any) => void) => {
      const updated = guestStore.updateSession(session.sessionToken, {
        nickname: payload?.nickname,
        characterId: payload?.characterId,
        customization: payload?.customization,
      });
      if (!updated) {
        ack?.({ ok: false, error: 'Session expired.' });
        return;
      }
      session = updated;
      roomManager.syncGuestIdentityAcrossRoom(socket.id, {
        nickname: updated.nickname,
        characterId: updated.characterId,
        customization: updated.customization,
      });
      socket.emit('guest-session', {
        session: updated,
        serverInstanceId: guestStore.serverInstanceId,
        serverRestarted: false,
      });
      ack?.({ ok: true, session: updated });
    });

    socket.on('create-room', async (payload: any, ack?: (res: any) => void) => {
      if (!allowAction()) return;
      try {
        if (payload?.displayName || payload?.characterId || payload?.customization) {
          const updated = guestStore.updateSession(session.sessionToken, {
            nickname: payload?.displayName,
            characterId: payload?.characterId,
            customization: payload?.customization,
          });
          if (updated) session = updated;
        }

        const room = roomManager.createRoom({
          socketId: socket.id,
          playerKey: session.guestId,
          displayName: session.nickname,
          characterId: session.characterId,
          customization: session.customization,
          mapId: String(payload?.mapId || 'mr_worldwide'),
          mode: payload?.mode || 'private',
          rules: payload?.rules,
        });
        await socket.join(room.lobby.roomCode);
        socket.emit('room-created', { room: room.lobby, playerKey: session.guestId });
        socket.emit('room-updated', { room: room.lobby });
        ack?.({ ok: true, roomCode: room.lobby.roomCode, room: room.lobby, playerKey: session.guestId });
      } catch (err) {
        console.error('[Socket] create-room error:', err);
        emitErr('Could not create room.');
        ack?.({ ok: false, error: 'Could not create room.' });
      }
    });

    socket.on('join-room', async (payload: any, ack?: (res: any) => void) => {
      if (!allowAction()) return;
      try {
        const roomCode = String(payload?.roomCode || '').toUpperCase().trim();
        if (payload?.displayName || payload?.characterId || payload?.customization) {
          const updated = guestStore.updateSession(session.sessionToken, {
            nickname: payload?.displayName,
            characterId: payload?.characterId,
            customization: payload?.customization,
          });
          if (updated) session = updated;
        }

        const res = roomManager.joinRoom({
          roomCode,
          socketId: socket.id,
          playerKey: session.guestId,
          displayName: session.nickname,
          characterId: session.characterId,
          customization: session.customization,
        });
        if (!res.ok || !res.room) {
          emitErr(res.error || 'Cannot join room.');
          ack?.({ ok: false, error: res.error });
          return;
        }
        await socket.join(roomCode);
        io.to(roomCode).emit('player-joined', { playerKey: session.guestId, reconnected: Boolean(res.reconnected) });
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
          playerKey: session.guestId,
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
      const res = roomManager.selectCharacter(sess.roomCode, sess.playerKey, String(payload?.characterId || ''), payload?.customization);
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('select-map', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.selectMap(sess.roomCode, sess.playerKey, String(payload?.mapId || ''));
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
      const res = roomManager.removePlayerOrBot(sess.roomCode, sess.playerKey, String(payload?.playerKey || ''));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('set-team', (payload: any) => {
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.setTeam(
        sess.roomCode,
        sess.playerKey,
        String(payload?.playerKey || sess.playerKey),
        Number(payload?.teamIndex || 0)
      );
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

    socket.on('request-game-state', (payload: any, ack?: (res: any) => void) => {
      const code = String(payload?.roomCode || roomManager.getSession(socket.id)?.roomCode || '').toUpperCase().trim();
      const room = roomManager.getRoom(code);
      if (!room) {
        const err = `Room "${code}" no longer exists (it may have closed or the server restarted).`;
        socket.emit('room-not-found', { roomCode: code, message: err });
        ack?.({ ok: false, error: err });
        return;
      }
      // Ensure reconnected socket is joined to room if player is a member
      const member = room.lobby.players.find((p) => p.playerKey === session.guestId);
      if (member) {
        member.isConnected = true;
        if (room.game) {
          const gp = room.game.players.find((p) => p.playerKey === session.guestId);
          if (gp) gp.isConnected = true;
        }
        void socket.join(code);
      }
      socket.emit('room-updated', { room: room.lobby });
      if (room.game) {
        socket.emit('game-state-updated', { state: room.game });
      }
      ack?.({ ok: true, room: room.lobby, game: room.game });
    });

    // --- Authoritative Game Actions ---
    socket.on('roll-dice', () => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => rollDiceAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('pay-prison-fine', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        payPrisonFineAction(s, sess.playerKey, Boolean(payload?.useCard))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('buy-property', () => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => buyPropertyAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('decline-property', () => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        declinePropertyAction(s, sess.playerKey)
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('build-house', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        buildUpgradeAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('build-hotel', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        buildUpgradeAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('sell-building', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        sellBuildingAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('mortgage-property', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        toggleMortgageAction(s, sess.playerKey, String(payload?.tileId || ''))
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-offer', (payload: any) => {
      if (!allowAction()) return;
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
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'accept')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-reject', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'reject')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('trade-cancel', (payload: any) => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        respondTradeOfferAction(s, sess.playerKey, String(payload?.tradeId || ''), 'cancel')
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('pay-debt', () => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) => payDebtAction(s, sess.playerKey));
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('declare-bankruptcy', () => {
      if (!allowAction()) return;
      const sess = roomManager.getSession(socket.id);
      if (!sess) return;
      const res = roomManager.executeGameAction(sess.roomCode, sess.playerKey, (s) =>
        declareBankruptcyAction(s, sess.playerKey)
      );
      if (!res.ok && res.error) emitErr(res.error);
    });

    socket.on('end-turn', () => {
      if (!allowAction()) return;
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

    socket.on('disconnect', () => {
      roomManager.handleDisconnect(socket.id);
      guestStore.unbindSocket(socket.id);
    });
  });
}
