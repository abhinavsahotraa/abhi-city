import { ActiveGameState, PlayerState } from './types.js';
import { getMapById } from './maps/index.js';
import {
  buildUpgradeAction,
  buyPropertyAction,
  declareBankruptcyAction,
  declinePropertyAction,
  endTurnAction,
  EngineActionResult,
  payDebtAction,
  payPrisonFineAction,
  playerOwnsFullGroup,
  respondTradeOfferAction,
  rollDiceAction,
  sellBuildingAction,
  toggleMortgageAction,
} from './engine.js';

export function runBotStep(state: ActiveGameState): EngineActionResult | null {
  if (state.phase === 'game_over') return null;

  // Check if any bot has a pending trade offer to respond to
  const pendingTradeForBot = state.trades.find((t) => {
    if (t.status !== 'pending') return false;
    const rec = state.players.find((p) => p.playerKey === t.recipientKey);
    return rec?.isBot && !rec.isBankrupt;
  });

  if (pendingTradeForBot) {
    const map = getMapById(state.mapId);
    const bot = state.players.find((p) => p.playerKey === pendingTradeForBot.recipientKey)!;
    const offerValue =
      pendingTradeForBot.offeredCash +
      pendingTradeForBot.offeredTileIds.reduce((sum, id) => sum + (map.tiles.find((t) => t.id === id)?.price ?? 0), 0);
    const requestValue =
      pendingTradeForBot.requestedCash +
      pendingTradeForBot.requestedTileIds.reduce((sum, id) => sum + (map.tiles.find((t) => t.id === id)?.price ?? 0), 0);

    const canAfford = bot.cash >= pendingTradeForBot.requestedCash;
    const accept = canAfford && offerValue >= requestValue * 1.05;
    return respondTradeOfferAction(state, bot.playerKey, pendingTradeForBot.id, accept ? 'accept' : 'reject');
  }

  const bot: PlayerState | undefined = state.players.find(
    (p) => p.playerKey === state.currentTurnPlayerKey && p.isBot && !p.isBankrupt
  );
  if (!bot) return null;

  const map = getMapById(state.mapId);
  const reserve = state.rules.botDifficulty === 'shark' ? 120 : state.rules.botDifficulty === 'balanced' ? 180 : 260;

  if (state.phase === 'await_roll') {
    if (bot.inPrison) {
      if (bot.hasPrisonFreeCard) {
        return payPrisonFineAction(state, bot.playerKey, true);
      }
      if (bot.cash >= state.rules.prisonFine + reserve) {
        return payPrisonFineAction(state, bot.playerKey, false);
      }
    }
    return rollDiceAction(state, bot.playerKey);
  }

  if (state.phase === 'await_buy_decision' && state.pendingPurchaseTileIndex !== null) {
    const tile = map.tiles[state.pendingPurchaseTileIndex];
    const minKeep = state.rules.botDifficulty === 'shark' ? 40 : 100;
    if (tile && bot.cash - tile.price >= minKeep) {
      return buyPropertyAction(state, bot.playerKey);
    }
    return declinePropertyAction(state, bot.playerKey);
  }

  if (state.phase === 'await_debt_resolution') {
    if (bot.cash >= bot.debtOwed) {
      return payDebtAction(state, bot.playerKey);
    }
    // Try selling buildings first
    const ownedWithBuildings = Object.values(state.ownership).find(
      (o) => o.ownerKey === bot.playerKey && (o.houses > 0 || o.hasHotel)
    );
    if (ownedWithBuildings) {
      const res = sellBuildingAction(state, bot.playerKey, ownedWithBuildings.tileId);
      if (res.ok) return res;
    }
    // Try mortgaging unmortgaged properties
    const unmortgaged = Object.values(state.ownership).find((o) => o.ownerKey === bot.playerKey && !o.isMortgaged);
    if (unmortgaged) {
      const res = toggleMortgageAction(state, bot.playerKey, unmortgaged.tileId);
      if (res.ok) return res;
    }
    return declareBankruptcyAction(state, bot.playerKey);
  }

  if (state.phase === 'await_end_turn') {
    // Opportunistically build houses/hotels on complete monopolies if cash allows
    const upgradeCandidate = map.tiles.find((t) => {
      if (t.type !== 'property' || !t.groupId) return false;
      const own = state.ownership[t.id];
      if (!own || own.ownerKey !== bot.playerKey || own.hasHotel || own.isMortgaged) return false;
      if (!playerOwnsFullGroup(state, map, bot.playerKey, t.groupId)) return false;
      const cost = t.houseCost ?? 100;
      return bot.cash - cost >= reserve;
    });

    if (upgradeCandidate) {
      const res = buildUpgradeAction(state, bot.playerKey, upgradeCandidate.id);
      if (res.ok) return res;
    }

    return endTurnAction(state, bot.playerKey);
  }

  return null;
}
