import crypto from 'crypto';
import {
  ActiveGameState,
  BoardTileConfig,
  CardEvent,
  GameLogEntry,
  GameMode,
  GameRulesConfig,
  MapConfig,
  OwnedPropertyState,
  PlayerState,
  RoomLobbyState,
  TradeOfferState,
} from './types.js';
import { getMapById } from './maps/index.js';
import { SURPRISE_CARDS, TREASURE_CARDS } from './cards.js';

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
}

export interface EngineActionResult {
  ok: boolean;
  error?: string;
  state: ActiveGameState;
  events: Array<{
    type:
      | 'dice_rolled'
      | 'player_moved'
      | 'property_purchased'
      | 'rent_paid'
      | 'card_drawn'
      | 'sent_to_prison'
      | 'property_updated'
      | 'trade_updated'
      | 'player_bankrupt'
      | 'turn_changed'
      | 'game_over';
    payload: Record<string, unknown>;
  }>;
}

export function createInitialGameState(lobby: RoomLobbyState): ActiveGameState {
  const map = getMapById(lobby.mapId);
  const now = Date.now();
  const players: PlayerState[] = lobby.players.map((rp, idx) => ({
    playerKey: rp.playerKey,
    userId: rp.userId,
    displayName: rp.displayName,
    characterId: rp.characterId,
    customization: rp.customization,
    tokenColor: rp.tokenColor,
    seatOrder: idx,
    teamIndex: lobby.rules.teamMode ? (rp.teamIndex ?? idx % 2) : null,
    isBot: rp.isBot,
    isConnected: rp.isConnected,
    cash: lobby.rules.startingMoney,
    position: 0,
    inPrison: false,
    prisonTurns: 0,
    hasPrisonFreeCard: false,
    isBankrupt: false,
    consecutiveDoubles: 0,
    debtOwed: 0,
    debtCreditorKey: null,
  }));

  return {
    gameId: uid('game'),
    dbGameId: null,
    roomCode: lobby.roomCode,
    mapId: map.id,
    mode: lobby.mode as GameMode,
    rules: { ...lobby.rules },
    turnNumber: 1,
    currentTurnPlayerKey: players[0].playerKey,
    phase: 'await_roll',
    turnDeadlineAt: now + lobby.rules.turnTimeSeconds * 1000,
    lastDice: null,
    pendingPurchaseTileIndex: null,
    vacationPool: 0,
    players,
    ownership: {},
    trades: [],
    logs: [
      {
        id: uid('log'),
        timestamp: now,
        type: 'system',
        message: `Match started on ${map.name}! ${players[0].displayName} rolls first.`,
      },
    ],
    lastCard: null,
    winnerKey: null,
    winningTeamIndex: null,
    startedAt: now,
    endedAt: null,
  };
}

function addLog(
  state: ActiveGameState,
  type: GameLogEntry['type'],
  message: string,
  actorKey?: string,
  amount?: number
): void {
  state.logs.push({
    id: uid('log'),
    timestamp: Date.now(),
    type,
    actorKey,
    message,
    amount,
  });
  if (state.logs.length > 150) {
    state.logs = state.logs.slice(-150);
  }
}

export function getPlayer(state: ActiveGameState, playerKey: string): PlayerState | undefined {
  return state.players.find((p) => p.playerKey === playerKey);
}

export function getPrisonIndex(map: MapConfig): number {
  const tile = map.tiles.find((t) => t.type === 'prison');
  return tile ? tile.index : 10;
}

export function getGroupTiles(map: MapConfig, groupId: string): BoardTileConfig[] {
  return map.tiles.filter((t) => t.type === 'property' && t.groupId === groupId);
}

export function playerOwnsFullGroup(state: ActiveGameState, map: MapConfig, playerKey: string, groupId?: string): boolean {
  if (!groupId) return false;
  const groupTiles = getGroupTiles(map, groupId);
  if (!groupTiles.length) return false;
  return groupTiles.every((t) => state.ownership[t.id]?.ownerKey === playerKey);
}

export function groupHasMortgagedTile(state: ActiveGameState, map: MapConfig, groupId?: string): boolean {
  if (!groupId) return false;
  return getGroupTiles(map, groupId).some((t) => state.ownership[t.id]?.isMortgaged);
}

export function groupHasBuildings(state: ActiveGameState, map: MapConfig, groupId?: string): boolean {
  if (!groupId) return false;
  return getGroupTiles(map, groupId).some((t) => {
    const own = state.ownership[t.id];
    return own && (own.houses > 0 || own.hasHotel);
  });
}

export function computePlayerNetWorth(state: ActiveGameState, map: MapConfig, playerKey: string): number {
  const player = getPlayer(state, playerKey);
  if (!player || player.isBankrupt) return 0;
  let total = player.cash;
  for (const tile of map.tiles) {
    const own = state.ownership[tile.id];
    if (own && own.ownerKey === playerKey) {
      total += own.isMortgaged ? Math.floor(tile.price / 2) : tile.price;
      const bCost = tile.houseCost ?? 0;
      total += (own.houses + (own.hasHotel ? 5 : 0)) * Math.floor(bCost / 2);
    }
  }
  return total;
}

export function calculateRent(
  state: ActiveGameState,
  map: MapConfig,
  tile: BoardTileConfig,
  diceSum: number
): number {
  const own = state.ownership[tile.id];
  if (!own || own.isMortgaged) return 0;

  if (tile.type === 'airport') {
    const ownedAirports = map.tiles.filter(
      (t) => t.type === 'airport' && state.ownership[t.id]?.ownerKey === own.ownerKey && !state.ownership[t.id]?.isMortgaged
    ).length;
    const scale = [0, 25, 50, 100, 200];
    return scale[Math.min(4, ownedAirports)] ?? 25;
  }

  if (tile.type === 'utility') {
    const ownedUtilities = map.tiles.filter(
      (t) => t.type === 'utility' && state.ownership[t.id]?.ownerKey === own.ownerKey && !state.ownership[t.id]?.isMortgaged
    ).length;
    const mult = ownedUtilities >= 2 ? 10 : 4;
    return Math.max(1, diceSum) * mult;
  }

  if (tile.type === 'property') {
    if (own.hasHotel && tile.rents) {
      return tile.rents[4];
    }
    if (own.houses > 0 && tile.rents) {
      return tile.rents[own.houses - 1];
    }
    const fullSet = playerOwnsFullGroup(state, map, own.ownerKey, tile.groupId);
    if (fullSet && state.rules.doubleRentOnFullSet) {
      return tile.baseRent * 2;
    }
    return tile.baseRent;
  }

  return 0;
}

function areTeammates(state: ActiveGameState, aKey: string, bKey: string): boolean {
  if (!state.rules.teamMode) return false;
  const a = getPlayer(state, aKey);
  const b = getPlayer(state, bKey);
  return Boolean(a && b && a.teamIndex !== null && a.teamIndex === b.teamIndex);
}

function chargePlayer(
  state: ActiveGameState,
  payer: PlayerState,
  amount: number,
  creditorKey: string | null,
  reason: string,
  events: EngineActionResult['events']
): boolean {
  if (amount <= 0) return true;
  if (payer.cash >= amount) {
    payer.cash -= amount;
    if (creditorKey) {
      const cred = getPlayer(state, creditorKey);
      if (cred && !cred.isBankrupt) {
        cred.cash += amount;
      }
    } else if (state.rules.vacationPoolEnabled && reason.toLowerCase().includes('tax')) {
      state.vacationPool += amount;
    }
    return true;
  }

  // Enter debt resolution phase
  payer.debtOwed = amount;
  payer.debtCreditorKey = creditorKey;
  state.phase = 'await_debt_resolution';
  addLog(state, 'system', `${payer.displayName} owes $${amount} (${reason}) and must raise funds!`, payer.playerKey, amount);
  events.push({
    type: 'rent_paid',
    payload: {
      fromKey: payer.playerKey,
      toKey: creditorKey,
      amount,
      pendingDebt: true,
    },
  });
  return false;
}

function checkGameOver(state: ActiveGameState, map: MapConfig, events: EngineActionResult['events']): boolean {
  const activePlayers = state.players.filter((p) => !p.isBankrupt);

  if (state.rules.teamMode) {
    const activeTeams = new Set(activePlayers.map((p) => p.teamIndex));
    if (activeTeams.size <= 1 && activePlayers.length > 0) {
      const winTeam = activePlayers[0].teamIndex;
      const topTeammate = [...activePlayers].sort(
        (a, b) => computePlayerNetWorth(state, map, b.playerKey) - computePlayerNetWorth(state, map, a.playerKey)
      )[0];
      state.phase = 'game_over';
      state.winnerKey = topTeammate.playerKey;
      state.winningTeamIndex = winTeam;
      state.endedAt = Date.now();
      addLog(state, 'win', `Team ${(winTeam ?? 0) + 1} wins ABHI CITY! MVP: ${topTeammate.displayName}`, topTeammate.playerKey);
      events.push({
        type: 'game_over',
        payload: { winnerKey: state.winnerKey, winningTeamIndex: state.winningTeamIndex },
      });
      return true;
    }
    return false;
  }

  if (activePlayers.length <= 1) {
    const winner = activePlayers[0] ?? null;
    state.phase = 'game_over';
    state.winnerKey = winner?.playerKey ?? null;
    state.endedAt = Date.now();
    if (winner) {
      addLog(state, 'win', `${winner.displayName} conquered ABHI CITY!`, winner.playerKey);
    }
    events.push({
      type: 'game_over',
      payload: { winnerKey: state.winnerKey, winningTeamIndex: null },
    });
    return true;
  }
  return false;
}

function advanceTurn(state: ActiveGameState, events: EngineActionResult['events']): void {
  if (state.phase === 'game_over') return;
  const currentIdx = state.players.findIndex((p) => p.playerKey === state.currentTurnPlayerKey);
  const total = state.players.length;
  for (let offset = 1; offset <= total; offset++) {
    const next = state.players[(currentIdx + offset) % total];
    if (!next.isBankrupt) {
      if ((currentIdx + offset) >= total) {
        state.turnNumber += 1;
      }
      state.currentTurnPlayerKey = next.playerKey;
      next.consecutiveDoubles = 0;
      state.phase = 'await_roll';
      state.pendingPurchaseTileIndex = null;
      state.lastDice = null;
      state.turnDeadlineAt = Date.now() + state.rules.turnTimeSeconds * 1000;
      events.push({
        type: 'turn_changed',
        payload: { currentTurnPlayerKey: next.playerKey, turnNumber: state.turnNumber },
      });
      return;
    }
  }
}

function sendPlayerToPrison(state: ActiveGameState, map: MapConfig, player: PlayerState, events: EngineActionResult['events']): void {
  const prisonIdx = getPrisonIndex(map);
  player.position = prisonIdx;
  player.inPrison = true;
  player.prisonTurns = 0;
  player.consecutiveDoubles = 0;
  state.pendingPurchaseTileIndex = null;
  state.phase = 'await_end_turn';
  addLog(state, 'prison', `${player.displayName} was sent to Prison!`, player.playerKey);
  events.push({
    type: 'sent_to_prison',
    payload: { playerKey: player.playerKey, position: prisonIdx },
  });
}

function resolveTileLanding(
  state: ActiveGameState,
  map: MapConfig,
  player: PlayerState,
  diceSum: number,
  isDoubles: boolean,
  events: EngineActionResult['events'],
  depth = 0
): void {
  const tile = map.tiles[player.position];
  if (!tile) {
    state.phase = isDoubles && !player.inPrison ? 'await_roll' : 'await_end_turn';
    return;
  }

  switch (tile.type) {
    case 'start': {
      addLog(state, 'system', `${player.displayName} landed on START.`, player.playerKey);
      state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      return;
    }

    case 'prison': {
      addLog(state, 'system', `${player.displayName} is visiting Prison.`, player.playerKey);
      state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      return;
    }

    case 'go_to_prison': {
      sendPlayerToPrison(state, map, player, events);
      return;
    }

    case 'vacation': {
      if (state.rules.vacationPoolEnabled && state.vacationPool > 0) {
        const bonus = state.vacationPool;
        player.cash += bonus;
        state.vacationPool = 0;
        addLog(state, 'card', `${player.displayName} relaxed on Vacation and collected $${bonus} from the City Pool!`, player.playerKey, bonus);
      } else {
        addLog(state, 'system', `${player.displayName} is taking a break on Vacation.`, player.playerKey);
      }
      state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      return;
    }

    case 'tax': {
      let due = tile.taxAmount ?? 100;
      if (tile.taxPercent) {
        const nw = computePlayerNetWorth(state, map, player.playerKey);
        due = Math.min(due, Math.max(50, Math.round((nw * tile.taxPercent) / 100)));
      }
      addLog(state, 'tax', `${player.displayName} paid $${due} in ${tile.name}.`, player.playerKey, due);
      const paid = chargePlayer(state, player, due, null, tile.name, events);
      if (state.rules.vacationPoolEnabled && paid) {
        state.vacationPool += due;
      }
      if (paid) {
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      }
      return;
    }

    case 'treasure':
    case 'surprise': {
      if (depth > 2) {
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }
      const deck = tile.type === 'treasure' ? TREASURE_CARDS : SURPRISE_CARDS;
      const card: CardEvent = deck[crypto.randomInt(0, deck.length)];
      state.lastCard = card;
      addLog(state, 'card', `${player.displayName} drew [${card.deck.toUpperCase()}]: ${card.title} — ${card.description}`, player.playerKey);
      events.push({ type: 'card_drawn', payload: { playerKey: player.playerKey, card } });

      if (card.effectType === 'gain') {
        const amt = card.amount ?? 100;
        player.cash += amt;
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }
      if (card.effectType === 'pay') {
        const amt = card.amount ?? 50;
        const paid = chargePlayer(state, player, amt, null, card.title, events);
        if (paid) {
          if (state.rules.vacationPoolEnabled) state.vacationPool += amt;
          state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        }
        return;
      }
      if (card.effectType === 'jail_free') {
        player.hasPrisonFreeCard = true;
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }
      if (card.effectType === 'jail') {
        sendPlayerToPrison(state, map, player, events);
        return;
      }
      if (card.effectType === 'collect_all') {
        const amt = card.amount ?? 40;
        for (const other of state.players) {
          if (!other.isBankrupt && other.playerKey !== player.playerKey) {
            const transfer = Math.min(other.cash, amt);
            other.cash -= transfer;
            player.cash += transfer;
          }
        }
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }
      if (card.effectType === 'move' && typeof card.targetIndex === 'number') {
        const fromPos = player.position;
        const target = card.targetIndex % map.tiles.length;
        if (target <= fromPos) {
          player.cash += state.rules.startSalary;
          addLog(state, 'system', `${player.displayName} passed START and collected $${state.rules.startSalary}!`, player.playerKey, state.rules.startSalary);
        }
        player.position = target;
        events.push({ type: 'player_moved', payload: { playerKey: player.playerKey, from: fromPos, to: target, passedStart: target <= fromPos } });
        resolveTileLanding(state, map, player, diceSum, isDoubles, events, depth + 1);
        return;
      }
      if (card.effectType === 'move_rel' && typeof card.amount === 'number') {
        const fromPos = player.position;
        const len = map.tiles.length;
        const nextPos = (fromPos + card.amount + len) % len;
        const passedStart = card.amount > 0 && fromPos + card.amount >= len;
        if (passedStart) {
          player.cash += state.rules.startSalary;
          addLog(state, 'system', `${player.displayName} passed START and collected $${state.rules.startSalary}!`, player.playerKey, state.rules.startSalary);
        }
        player.position = nextPos;
        events.push({ type: 'player_moved', payload: { playerKey: player.playerKey, from: fromPos, to: nextPos, passedStart } });
        resolveTileLanding(state, map, player, diceSum, isDoubles, events, depth + 1);
        return;
      }
      state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      return;
    }

    case 'property':
    case 'airport':
    case 'utility': {
      const own = state.ownership[tile.id];
      if (!own) {
        if (player.cash >= tile.price) {
          state.pendingPurchaseTileIndex = tile.index;
          state.phase = 'await_buy_decision';
        } else {
          addLog(state, 'system', `${player.displayName} cannot afford ${tile.name} ($${tile.price}).`, player.playerKey);
          state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        }
        return;
      }

      if (own.ownerKey === player.playerKey) {
        addLog(state, 'system', `${player.displayName} landed on their own ${tile.name}.`, player.playerKey);
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }

      if (areTeammates(state, player.playerKey, own.ownerKey)) {
        const owner = getPlayer(state, own.ownerKey);
        addLog(state, 'system', `${player.displayName} stayed free on teammate ${owner?.displayName}'s ${tile.name}.`, player.playerKey);
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }

      if (own.isMortgaged) {
        addLog(state, 'system', `${tile.name} is mortgaged — no rent owed.`, player.playerKey);
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
        return;
      }

      const owner = getPlayer(state, own.ownerKey);
      if (owner?.inPrison) {
        // Classic option: if owner is in prison? Standard Richup still collects rent unless house rule; we collect rent normally.
      }
      const rent = calculateRent(state, map, tile, diceSum);
      const paid = chargePlayer(state, player, rent, own.ownerKey, `Rent for ${tile.name}`, events);
      if (paid) {
        addLog(state, 'rent', `${player.displayName} paid $${rent} rent to ${owner?.displayName ?? 'Owner'} for ${tile.name}.`, player.playerKey, rent);
        events.push({ type: 'rent_paid', payload: { fromKey: player.playerKey, toKey: own.ownerKey, amount: rent, tileId: tile.id } });
        state.phase = isDoubles ? 'await_roll' : 'await_end_turn';
      }
      return;
    }
  }
}

export function rollDiceAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.phase !== 'await_roll') {
    return { ok: false, error: 'Cannot roll dice in the current turn phase.', state, events };
  }
  if (state.currentTurnPlayerKey !== playerKey) {
    return { ok: false, error: 'It is not your turn.', state, events };
  }
  const player = getPlayer(state, playerKey);
  if (!player || player.isBankrupt) {
    return { ok: false, error: 'Invalid player.', state, events };
  }

  const map = getMapById(state.mapId);
  const d1 = crypto.randomInt(1, 7);
  const d2 = crypto.randomInt(1, 7);
  const sum = d1 + d2;
  const isDoubles = d1 === d2;
  state.lastDice = [d1, d2];
  state.turnDeadlineAt = Date.now() + state.rules.turnTimeSeconds * 1000;

  events.push({ type: 'dice_rolled', payload: { playerKey, dice: [d1, d2], sum, isDoubles } });
  addLog(state, 'roll', `${player.displayName} rolled ${d1} + ${d2} = ${sum}${isDoubles ? ' (DOUBLES!)' : ''}.`, playerKey);

  // Prison logic
  if (player.inPrison) {
    if (isDoubles) {
      player.inPrison = false;
      player.prisonTurns = 0;
      addLog(state, 'prison', `${player.displayName} rolled doubles and escaped Prison!`, playerKey);
      const from = player.position;
      const to = (from + sum) % map.tiles.length;
      player.position = to;
      events.push({ type: 'player_moved', payload: { playerKey, from, to, passedStart: false } });
      resolveTileLanding(state, map, player, sum, false, events);
      return { ok: true, state, events };
    }

    player.prisonTurns += 1;
    if (player.prisonTurns >= 3) {
      const fine = state.rules.prisonFine;
      addLog(state, 'prison', `${player.displayName} served 3 turns and must pay $${fine} bail.`, playerKey, fine);
      const paid = chargePlayer(state, player, fine, null, 'Prison Bail', events);
      player.inPrison = false;
      player.prisonTurns = 0;
      if (!paid) {
        return { ok: true, state, events };
      }
      const from = player.position;
      const to = (from + sum) % map.tiles.length;
      player.position = to;
      events.push({ type: 'player_moved', payload: { playerKey, from, to, passedStart: false } });
      resolveTileLanding(state, map, player, sum, false, events);
      return { ok: true, state, events };
    }

    addLog(state, 'prison', `${player.displayName} remains in Prison (${player.prisonTurns}/3).`, playerKey);
    state.phase = 'await_end_turn';
    return { ok: true, state, events };
  }

  // Consecutive doubles check
  if (isDoubles) {
    player.consecutiveDoubles += 1;
    if (player.consecutiveDoubles >= 3) {
      addLog(state, 'prison', `${player.displayName} rolled 3 consecutive doubles and was sent to Prison!`, playerKey);
      sendPlayerToPrison(state, map, player, events);
      return { ok: true, state, events };
    }
  } else {
    player.consecutiveDoubles = 0;
  }

  // Normal movement
  const from = player.position;
  const rawNext = from + sum;
  const passedStart = rawNext >= map.tiles.length;
  const to = rawNext % map.tiles.length;
  if (passedStart) {
    player.cash += state.rules.startSalary;
    addLog(state, 'system', `${player.displayName} passed START and collected $${state.rules.startSalary}!`, playerKey, state.rules.startSalary);
  }
  player.position = to;
  events.push({ type: 'player_moved', payload: { playerKey, from, to, passedStart } });
  resolveTileLanding(state, map, player, sum, isDoubles, events);
  return { ok: true, state, events };
}

export function payPrisonFineAction(state: ActiveGameState, playerKey: string, useCard = false): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey || state.phase !== 'await_roll') {
    return { ok: false, error: 'Can only leave prison before rolling on your turn.', state, events };
  }
  const player = getPlayer(state, playerKey);
  if (!player || !player.inPrison) {
    return { ok: false, error: 'You are not in Prison.', state, events };
  }

  if (useCard) {
    if (!player.hasPrisonFreeCard) {
      return { ok: false, error: 'No Prison Escape Pass available.', state, events };
    }
    player.hasPrisonFreeCard = false;
    player.inPrison = false;
    player.prisonTurns = 0;
    addLog(state, 'prison', `${player.displayName} used a Prison Escape Pass!`, playerKey);
    return { ok: true, state, events };
  }

  const fine = state.rules.prisonFine;
  if (player.cash < fine) {
    return { ok: false, error: `Insufficient funds ($${fine} required).`, state, events };
  }
  player.cash -= fine;
  if (state.rules.vacationPoolEnabled) state.vacationPool += fine;
  player.inPrison = false;
  player.prisonTurns = 0;
  addLog(state, 'prison', `${player.displayName} paid $${fine} bail to leave Prison.`, playerKey, fine);
  return { ok: true, state, events };
}

export function buyPropertyAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey || state.phase !== 'await_buy_decision' || state.pendingPurchaseTileIndex === null) {
    return { ok: false, error: 'No property purchase pending.', state, events };
  }
  const player = getPlayer(state, playerKey);
  const map = getMapById(state.mapId);
  const tile = map.tiles[state.pendingPurchaseTileIndex];
  if (!player || !tile || state.ownership[tile.id]) {
    return { ok: false, error: 'Property unavailable.', state, events };
  }
  if (player.cash < tile.price) {
    return { ok: false, error: 'Insufficient cash.', state, events };
  }

  player.cash -= tile.price;
  state.ownership[tile.id] = {
    tileId: tile.id,
    ownerKey: playerKey,
    houses: 0,
    hasHotel: false,
    isMortgaged: false,
  };
  state.pendingPurchaseTileIndex = null;
  const rolledDoubles = Boolean(state.lastDice && state.lastDice[0] === state.lastDice[1] && !player.inPrison);
  state.phase = rolledDoubles ? 'await_roll' : 'await_end_turn';
  state.turnDeadlineAt = Date.now() + state.rules.turnTimeSeconds * 1000;

  addLog(state, 'buy', `${player.displayName} bought ${tile.name} for $${tile.price}!`, playerKey, tile.price);
  events.push({ type: 'property_purchased', payload: { playerKey, tileId: tile.id, price: tile.price } });
  return { ok: true, state, events };
}

export function declinePropertyAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey || state.phase !== 'await_buy_decision' || state.pendingPurchaseTileIndex === null) {
    return { ok: false, error: 'No property decision pending.', state, events };
  }
  const player = getPlayer(state, playerKey);
  const map = getMapById(state.mapId);
  const tile = map.tiles[state.pendingPurchaseTileIndex];
  state.pendingPurchaseTileIndex = null;
  const rolledDoubles = Boolean(state.lastDice && state.lastDice[0] === state.lastDice[1] && player && !player.inPrison);
  state.phase = rolledDoubles ? 'await_roll' : 'await_end_turn';
  state.turnDeadlineAt = Date.now() + state.rules.turnTimeSeconds * 1000;
  if (player && tile) {
    addLog(state, 'system', `${player.displayName} declined to purchase ${tile.name}.`, playerKey);
  }
  return { ok: true, state, events };
}

export function buildUpgradeAction(state: ActiveGameState, playerKey: string, tileId: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey && state.phase !== 'await_debt_resolution') {
    return { ok: false, error: 'You can only build during your turn.', state, events };
  }
  const player = getPlayer(state, playerKey);
  const map = getMapById(state.mapId);
  const tile = map.tiles.find((t) => t.id === tileId);
  const own = state.ownership[tileId];
  if (!player || !tile || !own || own.ownerKey !== playerKey) {
    return { ok: false, error: 'You do not own this property.', state, events };
  }
  if (tile.type !== 'property' || !tile.groupId) {
    return { ok: false, error: 'Only city properties can be upgraded.', state, events };
  }
  if (!playerOwnsFullGroup(state, map, playerKey, tile.groupId)) {
    return { ok: false, error: 'Own the complete color group before building.', state, events };
  }
  if (groupHasMortgagedTile(state, map, tile.groupId)) {
    return { ok: false, error: 'Unmortgage all properties in this group first.', state, events };
  }
  if (own.hasHotel) {
    return { ok: false, error: 'Property already has a Hotel.', state, events };
  }

  const groupTiles = getGroupTiles(map, tile.groupId);
  const currentLevel = own.hasHotel ? 5 : own.houses;
  const minLevel = Math.min(...groupTiles.map((gt) => {
    const o = state.ownership[gt.id];
    return o?.hasHotel ? 5 : (o?.houses ?? 0);
  }));

  if (currentLevel > minLevel) {
    return { ok: false, error: 'Even-building rule: upgrade other cities in this color group first.', state, events };
  }

  const cost = own.houses === 4 ? (tile.hotelCost ?? 100) : (tile.houseCost ?? 100);
  if (player.cash < cost) {
    return { ok: false, error: `Insufficient cash ($${cost} needed).`, state, events };
  }

  player.cash -= cost;
  if (own.houses < 4) {
    own.houses += 1;
    addLog(state, 'build', `${player.displayName} built House #${own.houses} in ${tile.name} ($${cost}).`, playerKey, cost);
  } else {
    own.houses = 0;
    own.hasHotel = true;
    addLog(state, 'build', `${player.displayName} upgraded ${tile.name} to a HOTEL ($${cost})!`, playerKey, cost);
  }
  events.push({ type: 'property_updated', payload: { tileId, ownership: own } });
  return { ok: true, state, events };
}

export function sellBuildingAction(state: ActiveGameState, playerKey: string, tileId: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey) {
    return { ok: false, error: 'You can only sell buildings on your turn.', state, events };
  }
  const player = getPlayer(state, playerKey);
  const map = getMapById(state.mapId);
  const tile = map.tiles.find((t) => t.id === tileId);
  const own = state.ownership[tileId];
  if (!player || !tile || !own || own.ownerKey !== playerKey || tile.type !== 'property' || !tile.groupId) {
    return { ok: false, error: 'Invalid property.', state, events };
  }
  const currentLevel = own.hasHotel ? 5 : own.houses;
  if (currentLevel <= 0) {
    return { ok: false, error: 'No buildings on this property.', state, events };
  }

  const groupTiles = getGroupTiles(map, tile.groupId);
  const maxLevel = Math.max(...groupTiles.map((gt) => {
    const o = state.ownership[gt.id];
    return o?.hasHotel ? 5 : (o?.houses ?? 0);
  }));
  if (currentLevel < maxLevel) {
    return { ok: false, error: 'Even-selling rule: sell from the highest-developed city in this group first.', state, events };
  }

  const refund = Math.floor((tile.houseCost ?? 100) / 2);
  if (own.hasHotel) {
    own.hasHotel = false;
    own.houses = 4;
  } else {
    own.houses -= 1;
  }
  player.cash += refund;
  addLog(state, 'build', `${player.displayName} sold a building on ${tile.name} for $${refund}.`, playerKey, refund);
  events.push({ type: 'property_updated', payload: { tileId, ownership: own } });
  return { ok: true, state, events };
}

export function toggleMortgageAction(state: ActiveGameState, playerKey: string, tileId: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey) {
    return { ok: false, error: 'You can only mortgage/unmortgage on your turn.', state, events };
  }
  const player = getPlayer(state, playerKey);
  const map = getMapById(state.mapId);
  const tile = map.tiles.find((t) => t.id === tileId);
  const own = state.ownership[tileId];
  if (!player || !tile || !own || own.ownerKey !== playerKey) {
    return { ok: false, error: 'You do not own this property.', state, events };
  }

  const mortgageVal = tile.mortgageValue ?? Math.floor(tile.price / 2);

  if (!own.isMortgaged) {
    if (tile.groupId && groupHasBuildings(state, map, tile.groupId)) {
      return { ok: false, error: 'Sell all buildings in this color group before mortgaging.', state, events };
    }
    own.isMortgaged = true;
    player.cash += mortgageVal;
    addLog(state, 'mortgage', `${player.displayName} mortgaged ${tile.name} for $${mortgageVal}.`, playerKey, mortgageVal);
    events.push({ type: 'property_updated', payload: { tileId, ownership: own } });
    return { ok: true, state, events };
  }

  const unmortgageCost = Math.ceil(mortgageVal * 1.1);
  if (player.cash < unmortgageCost) {
    return { ok: false, error: `Insufficient funds ($${unmortgageCost} needed to unmortgage).`, state, events };
  }
  own.isMortgaged = false;
  player.cash -= unmortgageCost;
  addLog(state, 'mortgage', `${player.displayName} unmortgaged ${tile.name} for $${unmortgageCost}.`, playerKey, unmortgageCost);
  events.push({ type: 'property_updated', payload: { tileId, ownership: own } });
  return { ok: true, state, events };
}

export function payDebtAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  const player = getPlayer(state, playerKey);
  if (!player || state.phase !== 'await_debt_resolution' || state.currentTurnPlayerKey !== playerKey) {
    return { ok: false, error: 'No active debt resolution pending.', state, events };
  }
  if (player.cash < player.debtOwed) {
    return { ok: false, error: `Still short $${player.debtOwed - player.cash}. Sell buildings, mortgage properties, or trade.`, state, events };
  }

  const paidAmount = player.debtOwed;
  const creditorKey = player.debtCreditorKey;
  player.cash -= paidAmount;
  if (creditorKey) {
    const creditor = getPlayer(state, creditorKey);
    if (creditor && !creditor.isBankrupt) {
      creditor.cash += paidAmount;
    }
  } else if (state.rules.vacationPoolEnabled) {
    state.vacationPool += paidAmount;
  }

  player.debtOwed = 0;
  player.debtCreditorKey = null;
  const rolledDoubles = Boolean(state.lastDice && state.lastDice[0] === state.lastDice[1] && !player.inPrison);
  state.phase = rolledDoubles ? 'await_roll' : 'await_end_turn';
  state.turnDeadlineAt = Date.now() + state.rules.turnTimeSeconds * 1000;
  addLog(state, 'rent', `${player.displayName} settled their $${paidAmount} debt!`, playerKey, paidAmount);
  return { ok: true, state, events };
}

export function declareBankruptcyAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  const player = getPlayer(state, playerKey);
  if (!player || player.isBankrupt) {
    return { ok: false, error: 'Player already bankrupt.', state, events };
  }
  const map = getMapById(state.mapId);
  const creditorKey = player.debtCreditorKey;
  const creditor = creditorKey ? getPlayer(state, creditorKey) : null;

  // Transfer remaining cash + unbuilt properties
  if (creditor && !creditor.isBankrupt) {
    creditor.cash += Math.max(0, player.cash);
  }
  for (const [tileId, own] of Object.entries(state.ownership)) {
    if (own.ownerKey === playerKey) {
      if (creditor && !creditor.isBankrupt) {
        own.ownerKey = creditor.playerKey;
        own.houses = 0;
        own.hasHotel = false;
      } else {
        delete state.ownership[tileId];
      }
    }
  }

  // Cancel any pending trades involving this player
  for (const tr of state.trades) {
    if (tr.status === 'pending' && (tr.proposerKey === playerKey || tr.recipientKey === playerKey)) {
      tr.status = 'cancelled';
    }
  }

  player.cash = 0;
  player.debtOwed = 0;
  player.debtCreditorKey = null;
  player.isBankrupt = true;
  state.pendingPurchaseTileIndex = null;

  addLog(
    state,
    'bankrupt',
    `${player.displayName} went BANKRUPT${creditor ? ` (assets transferred to ${creditor.displayName})` : ''}!`,
    playerKey
  );
  events.push({ type: 'player_bankrupt', payload: { playerKey, creditorKey } });

  if (!checkGameOver(state, map, events)) {
    if (state.currentTurnPlayerKey === playerKey) {
      advanceTurn(state, events);
    }
  }
  return { ok: true, state, events };
}

export function endTurnAction(state: ActiveGameState, playerKey: string): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.currentTurnPlayerKey !== playerKey) {
    return { ok: false, error: 'Not your turn.', state, events };
  }
  if (state.phase === 'await_buy_decision') {
    declinePropertyAction(state, playerKey);
  }
  if (state.phase === 'await_debt_resolution') {
    return { ok: false, error: 'Resolve your debt or declare bankruptcy before ending your turn.', state, events };
  }
  if (state.phase === 'await_roll') {
    return { ok: false, error: 'Roll the dice before ending your turn.', state, events };
  }
  advanceTurn(state, events);
  return { ok: true, state, events };
}

export function createTradeOfferAction(
  state: ActiveGameState,
  proposerKey: string,
  recipientKey: string,
  offeredCash: number,
  requestedCash: number,
  offeredTileIds: string[],
  requestedTileIds: string[]
): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.phase === 'game_over') return { ok: false, error: 'Game has ended.', state, events };
  if (proposerKey === recipientKey) return { ok: false, error: 'Cannot trade with yourself.', state, events };

  const proposer = getPlayer(state, proposerKey);
  const recipient = getPlayer(state, recipientKey);
  if (!proposer || !recipient || proposer.isBankrupt || recipient.isBankrupt) {
    return { ok: false, error: 'Both players must be active.', state, events };
  }
  if (offeredCash < 0 || requestedCash < 0) {
    return { ok: false, error: 'Cash amounts cannot be negative.', state, events };
  }
  if (proposer.cash < offeredCash) {
    return { ok: false, error: 'You do not have enough cash for that offer.', state, events };
  }
  if (offeredCash === 0 && requestedCash === 0 && offeredTileIds.length === 0 && requestedTileIds.length === 0) {
    return { ok: false, error: 'Trade cannot be empty.', state, events };
  }

  const map = getMapById(state.mapId);
  for (const tid of offeredTileIds) {
    const own = state.ownership[tid];
    const tile = map.tiles.find((t) => t.id === tid);
    if (!own || own.ownerKey !== proposerKey) {
      return { ok: false, error: 'You do not own one of the offered properties.', state, events };
    }
    if (tile?.groupId && groupHasBuildings(state, map, tile.groupId)) {
      return { ok: false, error: `Sell buildings in ${tile.name}'s color group before trading.`, state, events };
    }
  }
  for (const tid of requestedTileIds) {
    const own = state.ownership[tid];
    const tile = map.tiles.find((t) => t.id === tid);
    if (!own || own.ownerKey !== recipientKey) {
      return { ok: false, error: 'Recipient does not own one of the requested properties.', state, events };
    }
    if (tile?.groupId && groupHasBuildings(state, map, tile.groupId)) {
      return { ok: false, error: `Buildings must be sold in ${tile.name}'s color group before trading.`, state, events };
    }
  }

  const offer: TradeOfferState = {
    id: uid('trade'),
    proposerKey,
    recipientKey,
    offeredCash,
    requestedCash,
    offeredTileIds: [...new Set(offeredTileIds)],
    requestedTileIds: [...new Set(requestedTileIds)],
    status: 'pending',
    createdAt: Date.now(),
  };

  state.trades.push(offer);
  addLog(state, 'trade', `${proposer.displayName} sent a trade offer to ${recipient.displayName}.`, proposerKey);
  events.push({ type: 'trade_updated', payload: { trade: offer } });
  return { ok: true, state, events };
}

export function respondTradeOfferAction(
  state: ActiveGameState,
  actorKey: string,
  tradeId: string,
  decision: 'accept' | 'reject' | 'cancel'
): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  const offer = state.trades.find((t) => t.id === tradeId);
  if (!offer || offer.status !== 'pending') {
    return { ok: false, error: 'Trade offer is no longer pending.', state, events };
  }

  if (decision === 'cancel') {
    if (offer.proposerKey !== actorKey) {
      return { ok: false, error: 'Only the proposer can cancel this trade.', state, events };
    }
    offer.status = 'cancelled';
    events.push({ type: 'trade_updated', payload: { trade: offer } });
    return { ok: true, state, events };
  }

  if (offer.recipientKey !== actorKey) {
    return { ok: false, error: 'Only the trade recipient can accept or reject.', state, events };
  }

  if (decision === 'reject') {
    offer.status = 'rejected';
    const recipient = getPlayer(state, offer.recipientKey);
    addLog(state, 'trade', `${recipient?.displayName ?? 'Player'} declined the trade offer.`, actorKey);
    events.push({ type: 'trade_updated', payload: { trade: offer } });
    return { ok: true, state, events };
  }

  // Atomic validation + execution for accept
  const proposer = getPlayer(state, offer.proposerKey);
  const recipient = getPlayer(state, offer.recipientKey);
  if (!proposer || !recipient || proposer.isBankrupt || recipient.isBankrupt) {
    offer.status = 'cancelled';
    return { ok: false, error: 'Trade participant is no longer active.', state, events };
  }
  if (proposer.cash < offer.offeredCash || recipient.cash < offer.requestedCash) {
    return { ok: false, error: 'Insufficient cash to complete this trade.', state, events };
  }

  const map = getMapById(state.mapId);
  for (const tid of offer.offeredTileIds) {
    const own = state.ownership[tid];
    const tile = map.tiles.find((t) => t.id === tid);
    if (!own || own.ownerKey !== proposer.playerKey || (tile?.groupId && groupHasBuildings(state, map, tile.groupId))) {
      offer.status = 'cancelled';
      return { ok: false, error: 'Offered property state changed; trade cancelled.', state, events };
    }
  }
  for (const tid of offer.requestedTileIds) {
    const own = state.ownership[tid];
    const tile = map.tiles.find((t) => t.id === tid);
    if (!own || own.ownerKey !== recipient.playerKey || (tile?.groupId && groupHasBuildings(state, map, tile.groupId))) {
      offer.status = 'cancelled';
      return { ok: false, error: 'Requested property state changed; trade cancelled.', state, events };
    }
  }

  // Execute atomic transfer
  proposer.cash = proposer.cash - offer.offeredCash + offer.requestedCash;
  recipient.cash = recipient.cash - offer.requestedCash + offer.offeredCash;

  for (const tid of offer.offeredTileIds) {
    state.ownership[tid].ownerKey = recipient.playerKey;
  }
  for (const tid of offer.requestedTileIds) {
    state.ownership[tid].ownerKey = proposer.playerKey;
  }

  offer.status = 'accepted';
  addLog(state, 'trade', `${proposer.displayName} and ${recipient.displayName} completed a deal!`, actorKey);
  events.push({ type: 'trade_updated', payload: { trade: offer } });
  return { ok: true, state, events };
}

export function handleTurnTimeout(state: ActiveGameState): EngineActionResult {
  const events: EngineActionResult['events'] = [];
  if (state.phase === 'game_over') return { ok: false, state, events };
  const currentKey = state.currentTurnPlayerKey;
  const player = getPlayer(state, currentKey);
  if (!player) return { ok: false, state, events };

  if (state.phase === 'await_roll') {
    addLog(state, 'system', `${player.displayName}'s timer expired — auto-rolling dice!`, currentKey);
    const res = rollDiceAction(state, currentKey);
    if (res.state.phase === 'await_buy_decision') {
      const dec = declinePropertyAction(res.state, currentKey);
      res.events.push(...dec.events);
    }
    if (res.state.phase === 'await_end_turn') {
      const end = endTurnAction(res.state, currentKey);
      res.events.push(...end.events);
    }
    return res;
  }

  if (state.phase === 'await_buy_decision') {
    const dec = declinePropertyAction(state, currentKey);
    if (dec.state.phase === 'await_end_turn') {
      const end = endTurnAction(dec.state, currentKey);
      dec.events.push(...end.events);
    }
    return dec;
  }

  if (state.phase === 'await_debt_resolution') {
    if (player.cash >= player.debtOwed) {
      const paid = payDebtAction(state, currentKey);
      if (paid.state.phase === 'await_end_turn') {
        const end = endTurnAction(paid.state, currentKey);
        paid.events.push(...end.events);
      }
      return paid;
    }
    return declareBankruptcyAction(state, currentKey);
  }

  return endTurnAction(state, currentKey);
}
