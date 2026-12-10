import crypto from 'crypto';
import type { Server } from 'socket.io';
import {
  ActiveGameState,
  CharacterCustomization,
  GameMode,
  GameRulesConfig,
  RoomLobbyState,
  RoomPlayerInfo,
} from '../game/types.js';
import {
  buildUpgradeAction,
  buyPropertyAction,
  computePlayerNetWorth,
  createInitialGameState,
  createTradeOfferAction,
  declareBankruptcyAction,
  declinePropertyAction,
  endTurnAction,
  EngineActionResult,
  handleTurnTimeout,
  payDebtAction,
  payPrisonFineAction,
  respondTradeOfferAction,
  rollDiceAction,
  sellBuildingAction,
  toggleMortgageAction,
} from '../game/engine.js';
import { getMapById } from '../game/maps/index.js';
import { CHARACTERS } from '../config/characters.js';
import { runBotStep } from '../game/bot.js';
import { dbRepo } from '../database/repository.js';

const TOKEN_COLORS = ['#19D3AE', '#FFC857', '#8B5CF6', '#F43F5E', '#38BDF8', '#22C55E', '#FB923C', '#EC4899'];

export interface ChatMessageItem {
  id: string;
  roomCode: string;
  senderKey: string;
  senderName: string;
  characterId: string;
  channel: 'global' | 'team';
  teamIndex: number | null;
  text: string;
  timestamp: number;
}

interface ManagedRoom {
  lobby: RoomLobbyState;
  game: ActiveGameState | null;
  chat: ChatMessageItem[];
  persistedResult: boolean;
  lastBotStepAt: number;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

export class RoomManager {
  private rooms = new Map<string, ManagedRoom>();
  private socketToSession = new Map<string, { roomCode: string; playerKey: string }>();
  private playerKeyToSocket = new Map<string, string>();
  private io: Server | null = null;
  private ticker: NodeJS.Timeout | null = null;

  attachIo(io: Server): void {
    this.io = io;
    if (!this.ticker) {
      this.ticker = setInterval(() => this.tick(), 500);
    }
  }

  shutdown(): void {
    if (this.ticker) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  getPublicLobbyList() {
    const list: Array<{
      roomCode: string;
      mapId: string;
      mode: GameMode;
      playerCount: number;
      maxPlayers: number;
      hostName: string;
    }> = [];
    for (const room of this.rooms.values()) {
      if (room.lobby.mode === 'public' && room.lobby.status === 'lobby') {
        const host = room.lobby.players.find((p) => p.isHost);
        list.push({
          roomCode: room.lobby.roomCode,
          mapId: room.lobby.mapId,
          mode: room.lobby.mode,
          playerCount: room.lobby.players.length,
          maxPlayers: room.lobby.rules.maxPlayers,
          hostName: host?.displayName ?? 'Host',
        });
      }
    }
    return list;
  }

  getRoom(roomCode: string): ManagedRoom | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  private pickAvailableCharacter(existing: RoomPlayerInfo[], preferredId?: string): string {
    if (preferredId && CHARACTERS.some((c) => c.id === preferredId)) {
      const taken = existing.some((p) => p.characterId === preferredId);
      if (!taken || existing.length >= CHARACTERS.length) return preferredId;
    }
    const free = CHARACTERS.find((c) => !existing.some((p) => p.characterId === c.id));
    return free ? free.id : CHARACTERS[existing.length % CHARACTERS.length].id;
  }

  private pickAvailableColor(existing: RoomPlayerInfo[], preferred?: string): string {
    if (preferred && !existing.some((p) => p.tokenColor === preferred)) return preferred;
    return TOKEN_COLORS.find((c) => !existing.some((p) => p.tokenColor === c)) ?? TOKEN_COLORS[existing.length % TOKEN_COLORS.length];
  }

  createRoom(params: {
    socketId: string;
    playerKey: string;
    userId: number | null;
    displayName: string;
    characterId?: string;
    customization?: CharacterCustomization;
    mapId: string;
    mode: GameMode;
    rules?: Partial<GameRulesConfig>;
  }): ManagedRoom {
    let roomCode = generateRoomCode();
    while (this.rooms.has(roomCode)) roomCode = generateRoomCode();

    const map = getMapById(params.mapId);
    const rules: GameRulesConfig = {
      startingMoney: params.rules?.startingMoney ?? map.startingMoney,
      startSalary: params.rules?.startSalary ?? map.startSalary,
      turnTimeSeconds: params.rules?.turnTimeSeconds ?? 60,
      doubleRentOnFullSet: params.rules?.doubleRentOnFullSet ?? true,
      vacationPoolEnabled: params.rules?.vacationPoolEnabled ?? true,
      prisonFine: params.rules?.prisonFine ?? 50,
      allowAuction: params.rules?.allowAuction ?? false,
      maxPlayers: Math.min(8, Math.max(2, params.rules?.maxPlayers ?? 6)),
      botCount: Math.min(7, Math.max(0, params.rules?.botCount ?? (params.mode === 'bot_practice' ? 3 : 0))),
      botDifficulty: params.rules?.botDifficulty ?? 'balanced',
      teamMode: params.mode === 'team' ? true : Boolean(params.rules?.teamMode),
    };

    const charId = this.pickAvailableCharacter([], params.characterId);
    const tokenColor = params.customization?.tokenRingColor ?? TOKEN_COLORS[0];

    const hostPlayer: RoomPlayerInfo = {
      playerKey: params.playerKey,
      userId: params.userId,
      displayName: params.displayName,
      characterId: charId,
      customization: params.customization ?? { tokenRingColor: tokenColor },
      tokenColor,
      teamIndex: rules.teamMode ? 0 : null,
      isBot: false,
      isHost: true,
      isReady: true,
      isConnected: true,
    };

    const players: RoomPlayerInfo[] = [hostPlayer];

    // Add initial bots if requested (e.g. Bot Practice)
    const botNames = ['Atlas Bot', 'Nova AI', 'Vegas Bot', 'Titan AI', 'Echo Bot', 'Midas AI', 'Apex Bot'];
    for (let i = 0; i < rules.botCount && players.length < rules.maxPlayers; i++) {
      const bChar = this.pickAvailableCharacter(players);
      const bColor = this.pickAvailableColor(players);
      players.push({
        playerKey: `bot_${crypto.randomBytes(3).toString('hex')}`,
        userId: null,
        displayName: botNames[i % botNames.length],
        characterId: bChar,
        customization: { tokenRingColor: bColor },
        tokenColor: bColor,
        teamIndex: rules.teamMode ? (i + 1) % 2 : null,
        isBot: true,
        isHost: false,
        isReady: true,
        isConnected: true,
      });
    }

    const lobby: RoomLobbyState = {
      roomCode,
      dbRoomId: null,
      hostKey: params.playerKey,
      mapId: map.id,
      mode: params.mode,
      status: 'lobby',
      rules,
      players,
      createdAt: Date.now(),
    };

    const room: ManagedRoom = {
      lobby,
      game: null,
      chat: [],
      persistedResult: false,
      lastBotStepAt: 0,
    };

    this.rooms.set(roomCode, room);
    this.bindSocket(params.socketId, roomCode, params.playerKey);
    return room;
  }

  joinRoom(params: {
    roomCode: string;
    socketId: string;
    playerKey: string;
    userId: number | null;
    displayName: string;
    characterId?: string;
    customization?: CharacterCustomization;
  }): { ok: boolean; error?: string; room?: ManagedRoom; reconnected?: boolean } {
    const code = params.roomCode.toUpperCase().trim();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" was not found.` };
    }

    // Reconnection check (by playerKey or userId)
    const existing = room.lobby.players.find(
      (p) => p.playerKey === params.playerKey || (params.userId !== null && p.userId === params.userId)
    );
    if (existing) {
      existing.isConnected = true;
      if (room.game) {
        const gp = room.game.players.find((p) => p.playerKey === existing.playerKey);
        if (gp) gp.isConnected = true;
      }
      this.bindSocket(params.socketId, code, existing.playerKey);
      return { ok: true, room, reconnected: true };
    }

    if (room.lobby.status !== 'lobby') {
      return { ok: false, error: 'This match has already started.' };
    }
    if (room.lobby.players.length >= room.lobby.rules.maxPlayers) {
      return { ok: false, error: 'This room is full.' };
    }

    const charId = this.pickAvailableCharacter(room.lobby.players, params.characterId);
    const color = this.pickAvailableColor(room.lobby.players, params.customization?.tokenRingColor);
    const newPlayer: RoomPlayerInfo = {
      playerKey: params.playerKey,
      userId: params.userId,
      displayName: params.displayName,
      characterId: charId,
      customization: params.customization ?? { tokenRingColor: color },
      tokenColor: color,
      teamIndex: room.lobby.rules.teamMode ? room.lobby.players.length % 2 : null,
      isBot: false,
      isHost: false,
      isReady: false,
      isConnected: true,
    };

    room.lobby.players.push(newPlayer);
    this.bindSocket(params.socketId, code, params.playerKey);
    return { ok: true, room, reconnected: false };
  }

  private bindSocket(socketId: string, roomCode: string, playerKey: string): void {
    this.socketToSession.set(socketId, { roomCode, playerKey });
    this.playerKeyToSocket.set(playerKey, socketId);
  }

  getSession(socketId: string) {
    return this.socketToSession.get(socketId);
  }

  handleDisconnect(socketId: string): void {
    const sess = this.socketToSession.get(socketId);
    if (!sess) return;
    this.socketToSession.delete(socketId);
    if (this.playerKeyToSocket.get(sess.playerKey) === socketId) {
      this.playerKeyToSocket.delete(sess.playerKey);
    }

    const room = this.rooms.get(sess.roomCode);
    if (!room) return;

    const lp = room.lobby.players.find((p) => p.playerKey === sess.playerKey);
    if (lp) lp.isConnected = false;
    if (room.game) {
      const gp = room.game.players.find((p) => p.playerKey === sess.playerKey);
      if (gp) gp.isConnected = false;
      this.io?.to(sess.roomCode).emit('game-state-updated', { state: room.game });
    }
    this.io?.to(sess.roomCode).emit('room-updated', { room: room.lobby });
  }

  leaveRoom(socketId: string): void {
    const sess = this.socketToSession.get(socketId);
    if (!sess) return;
    this.socketToSession.delete(socketId);
    const room = this.rooms.get(sess.roomCode);
    if (!room) return;

    if (room.lobby.status === 'lobby') {
      room.lobby.players = room.lobby.players.filter((p) => p.playerKey !== sess.playerKey);
      const humanCount = room.lobby.players.filter((p) => !p.isBot).length;
      if (humanCount === 0) {
        this.rooms.delete(sess.roomCode);
        return;
      }
      if (room.lobby.hostKey === sess.playerKey) {
        const nextHost = room.lobby.players.find((p) => !p.isBot) ?? room.lobby.players[0];
        if (nextHost) {
          nextHost.isHost = true;
          nextHost.isReady = true;
          room.lobby.hostKey = nextHost.playerKey;
        }
      }
      this.io?.to(sess.roomCode).emit('player-left', { playerKey: sess.playerKey });
      this.io?.to(sess.roomCode).emit('room-updated', { room: room.lobby });
    } else if (room.game) {
      const gp = room.game.players.find((p) => p.playerKey === sess.playerKey);
      if (gp) {
        gp.isConnected = false;
      }
      this.io?.to(sess.roomCode).emit('game-state-updated', { state: room.game });
    }
  }

  toggleReady(roomCode: string, playerKey: string, ready?: boolean): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.status !== 'lobby') return { ok: false, error: 'Room not in lobby.' };
    const p = room.lobby.players.find((pl) => pl.playerKey === playerKey);
    if (!p) return { ok: false, error: 'Player not found.' };
    p.isReady = ready !== undefined ? ready : !p.isReady;
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  selectCharacter(
    roomCode: string,
    playerKey: string,
    characterId: string,
    customization?: CharacterCustomization
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.status !== 'lobby') return { ok: false, error: 'Cannot change character after game starts.' };
    if (!CHARACTERS.some((c) => c.id === characterId)) return { ok: false, error: 'Invalid character.' };

    const takenByOther = room.lobby.players.some(
      (p) => p.playerKey !== playerKey && p.characterId === characterId
    );
    if (takenByOther && room.lobby.players.length <= CHARACTERS.length) {
      return { ok: false, error: 'Another player already picked that character.' };
    }

    const player = room.lobby.players.find((p) => p.playerKey === playerKey);
    if (!player) return { ok: false, error: 'Player not in room.' };
    player.characterId = characterId;
    if (customization) {
      player.customization = customization;
      player.tokenColor = customization.tokenRingColor || player.tokenColor;
    }
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  selectMap(roomCode: string, hostKey: string, mapId: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only the host can change the map.' };
    if (room.lobby.status !== 'lobby') return { ok: false, error: 'Match already started.' };
    const map = getMapById(mapId);
    room.lobby.mapId = map.id;
    room.lobby.rules.startingMoney = map.startingMoney;
    room.lobby.rules.startSalary = map.startSalary;
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  updateRules(roomCode: string, hostKey: string, partial: Partial<GameRulesConfig>): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only the host can change rules.' };
    if (room.lobby.status !== 'lobby') return { ok: false, error: 'Match already started.' };
    room.lobby.rules = { ...room.lobby.rules, ...partial };
    if (room.lobby.rules.teamMode) {
      room.lobby.players.forEach((p, idx) => {
        if (p.teamIndex === null) p.teamIndex = idx % 2;
      });
    }
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  addBot(roomCode: string, hostKey: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only host can add bots.' };
    if (room.lobby.status !== 'lobby') return { ok: false, error: 'Match already started.' };
    if (room.lobby.players.length >= room.lobby.rules.maxPlayers) return { ok: false, error: 'Room is full.' };

    const botNames = ['Atlas Bot', 'Nova AI', 'Vegas Bot', 'Titan AI', 'Echo Bot', 'Midas AI', 'Apex Bot'];
    const botCount = room.lobby.players.filter((p) => p.isBot).length;
    const charId = this.pickAvailableCharacter(room.lobby.players);
    const color = this.pickAvailableColor(room.lobby.players);
    room.lobby.players.push({
      playerKey: `bot_${crypto.randomBytes(3).toString('hex')}`,
      userId: null,
      displayName: botNames[botCount % botNames.length],
      characterId: charId,
      customization: { tokenRingColor: color },
      tokenColor: color,
      teamIndex: room.lobby.rules.teamMode ? room.lobby.players.length % 2 : null,
      isBot: true,
      isHost: false,
      isReady: true,
      isConnected: true,
    });
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  removePlayerOrBot(roomCode: string, hostKey: string, targetKey: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only host can remove players.' };
    if (targetKey === hostKey) return { ok: false, error: 'Host cannot remove themselves.' };
    room.lobby.players = room.lobby.players.filter((p) => p.playerKey !== targetKey);
    const targetSocket = this.playerKeyToSocket.get(targetKey);
    if (targetSocket) {
      this.io?.to(targetSocket).emit('error-message', { message: 'You were removed from the lobby by the host.' });
      this.socketToSession.delete(targetSocket);
    }
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  setTeam(roomCode: string, actorKey: string, targetKey: string, teamIndex: number): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || room.lobby.status !== 'lobby') return { ok: false, error: 'Lobby unavailable.' };
    if (actorKey !== room.lobby.hostKey && actorKey !== targetKey) {
      return { ok: false, error: 'Not allowed.' };
    }
    const target = room.lobby.players.find((p) => p.playerKey === targetKey);
    if (!target) return { ok: false, error: 'Player not found.' };
    target.teamIndex = teamIndex;
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    return { ok: true };
  }

  startGame(roomCode: string, hostKey: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only the host can start the game.' };
    if (room.lobby.players.length < 2) return { ok: false, error: 'At least 2 players are required to start.' };
    const unready = room.lobby.players.filter((p) => !p.isHost && !p.isBot && !p.isReady);
    if (unready.length > 0) return { ok: false, error: 'Wait for all players to mark Ready.' };
    if (room.lobby.rules.teamMode) {
      const teams = new Set(room.lobby.players.map((p) => p.teamIndex));
      if (teams.size < 2) return { ok: false, error: 'Team mode requires at least 2 different teams.' };
    }

    room.lobby.status = 'in_progress';
    room.persistedResult = false;
    room.game = createInitialGameState(room.lobby);
    room.lastBotStepAt = Date.now();
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    this.io?.to(roomCode).emit('game-started', { state: room.game });
    return { ok: true };
  }

  rematchGame(roomCode: string, hostKey: string): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (room.lobby.hostKey !== hostKey) return { ok: false, error: 'Only the host can start a rematch.' };
    room.lobby.status = 'in_progress';
    room.persistedResult = false;
    room.game = createInitialGameState(room.lobby);
    room.lastBotStepAt = Date.now();
    this.io?.to(roomCode).emit('room-updated', { room: room.lobby });
    this.io?.to(roomCode).emit('game-started', { state: room.game });
    return { ok: true };
  }

  executeGameAction(
    roomCode: string,
    playerKey: string,
    fn: (state: ActiveGameState) => EngineActionResult
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room || !room.game) return { ok: false, error: 'No active game in this room.' };
    const result = fn(room.game);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    this.broadcastEngineResult(room, result);
    return { ok: true };
  }

  private broadcastEngineResult(room: ManagedRoom, result: EngineActionResult): void {
    if (!this.io || !room.game) return;
    const code = room.lobby.roomCode;

    for (const ev of result.events) {
      if (ev.type === 'dice_rolled') this.io.to(code).emit('dice-result', ev.payload);
      else if (ev.type === 'player_moved') this.io.to(code).emit('player-moved', ev.payload);
      else if (ev.type === 'property_purchased') this.io.to(code).emit('property-purchased', ev.payload);
      else if (ev.type === 'rent_paid') this.io.to(code).emit('rent-paid', ev.payload);
      else if (ev.type === 'property_updated') this.io.to(code).emit('property-updated', ev.payload);
      else if (ev.type === 'trade_updated') {
        const trade = ev.payload.trade as { status: string };
        this.io.to(code).emit(trade.status === 'pending' ? 'trade-received' : 'trade-completed', ev.payload);
      } else if (ev.type === 'player_bankrupt') this.io.to(code).emit('player-bankrupt', ev.payload);
      else if (ev.type === 'turn_changed') this.io.to(code).emit('turn-changed', ev.payload);
      else if (ev.type === 'game_over') {
        room.lobby.status = 'finished';
        this.io.to(code).emit('room-updated', { room: room.lobby });
        this.io.to(code).emit('game-over', ev.payload);
        void this.persistFinishedGame(room);
      }
    }

    this.io.to(code).emit('game-state-updated', { state: room.game });
  }

  private async persistFinishedGame(room: ManagedRoom): Promise<void> {
    if (room.persistedResult || !room.game) return;
    room.persistedResult = true;
    const state = room.game;
    const map = getMapById(state.mapId);

    const ranked = [...state.players].sort((a, b) => {
      if (a.playerKey === state.winnerKey) return -1;
      if (b.playerKey === state.winnerKey) return 1;
      if (a.isBankrupt !== b.isBankrupt) return a.isBankrupt ? 1 : -1;
      return computePlayerNetWorth(state, map, b.playerKey) - computePlayerNetWorth(state, map, a.playerKey);
    });

    await dbRepo.recordCompletedGame({
      gameId: state.gameId,
      roomCode: state.roomCode,
      mapId: state.mapId,
      mode: state.mode,
      startedAt: state.startedAt,
      endedAt: state.endedAt ?? Date.now(),
      winnerKey: state.winnerKey,
      players: ranked.map((p, idx) => {
        const ownedCount = Object.values(state.ownership).filter((o) => o.ownerKey === p.playerKey).length;
        const won = state.rules.teamMode
          ? p.teamIndex !== null && p.teamIndex === state.winningTeamIndex
          : p.playerKey === state.winnerKey;
        return {
          userId: p.userId,
          playerKey: p.playerKey,
          displayName: p.displayName,
          characterId: p.characterId,
          seatOrder: p.seatOrder,
          teamIndex: p.teamIndex,
          isBot: p.isBot,
          finalCash: p.cash,
          finalNetWorth: computePlayerNetWorth(state, map, p.playerKey),
          propertiesOwned: ownedCount,
          placement: idx + 1,
          won,
          isBankrupt: p.isBankrupt,
        };
      }),
    });
  }

  postChatMessage(
    roomCode: string,
    senderKey: string,
    channel: 'global' | 'team',
    text: string
  ): { ok: boolean; error?: string; message?: ChatMessageItem } {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Room not found.' };
    const sender = room.lobby.players.find((p) => p.playerKey === senderKey);
    if (!sender) return { ok: false, error: 'Not in room.' };

    const clean = text.trim().slice(0, 350);
    if (!clean) return { ok: false, error: 'Message empty.' };

    const msg: ChatMessageItem = {
      id: `msg_${crypto.randomBytes(4).toString('hex')}`,
      roomCode,
      senderKey,
      senderName: sender.displayName,
      characterId: sender.characterId,
      channel: room.lobby.rules.teamMode && channel === 'team' ? 'team' : 'global',
      teamIndex: sender.teamIndex,
      text: clean,
      timestamp: Date.now(),
    };

    room.chat.push(msg);
    if (room.chat.length > 100) room.chat = room.chat.slice(-100);

    if (msg.channel === 'team') {
      for (const p of room.lobby.players) {
        if (!p.isBot && p.teamIndex === sender.teamIndex) {
          const sid = this.playerKeyToSocket.get(p.playerKey);
          if (sid) this.io?.to(sid).emit('chat-message', { message: msg });
        }
      }
    } else {
      this.io?.to(roomCode).emit('chat-message', { message: msg });
    }

    return { ok: true, message: msg };
  }

  private tick(): void {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      const game = room.game;
      if (!game || game.phase === 'game_over') continue;

      const currentPlayer = game.players.find((p) => p.playerKey === game.currentTurnPlayerKey);
      // Run bot steps smoothly every ~950ms
      const hasPendingBotTrade = game.trades.some((t) => {
        if (t.status !== 'pending') return false;
        const rec = game.players.find((p) => p.playerKey === t.recipientKey);
        return rec?.isBot && !rec.isBankrupt;
      });

      if ((currentPlayer?.isBot || hasPendingBotTrade) && now - room.lastBotStepAt >= 950) {
        room.lastBotStepAt = now;
        const res = runBotStep(game);
        if (res && res.ok) {
          this.broadcastEngineResult(room, res);
          continue;
        }
      }

      // Enforce server-authoritative turn timer
      if (now >= game.turnDeadlineAt) {
        const res = handleTurnTimeout(game);
        if (res.ok) {
          this.broadcastEngineResult(room, res);
        }
      }
    }
  }
}

export const roomManager = new RoomManager();
export {
  rollDiceAction,
  payPrisonFineAction,
  buyPropertyAction,
  declinePropertyAction,
  buildUpgradeAction,
  sellBuildingAction,
  toggleMortgageAction,
  createTradeOfferAction,
  respondTradeOfferAction,
  payDebtAction,
  declareBankruptcyAction,
  endTurnAction,
};
