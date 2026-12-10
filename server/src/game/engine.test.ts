import { describe, expect, it } from 'vitest';
import {
  buildUpgradeAction,
  buyPropertyAction,
  calculateRent,
  createInitialGameState,
  createTradeOfferAction,
  declareBankruptcyAction,
  declinePropertyAction,
  endTurnAction,
  payDebtAction,
  payPrisonFineAction,
  respondTradeOfferAction,
  rollDiceAction,
  toggleMortgageAction,
} from './engine.js';
import { MAP_LIST, getMapById } from './maps/index.js';
import { RoomLobbyState } from './types.js';

function makeTestLobby(overrides?: Partial<RoomLobbyState>): RoomLobbyState {
  return {
    roomCode: 'ABHI01',
    dbRoomId: null,
    hostKey: 'p1',
    mapId: 'death_valley',
    mode: 'private',
    status: 'lobby',
    rules: {
      startingMoney: 1500,
      startSalary: 200,
      turnTimeSeconds: 60,
      doubleRentOnFullSet: true,
      vacationPoolEnabled: true,
      prisonFine: 50,
      allowAuction: false,
      maxPlayers: 6,
      botCount: 0,
      botDifficulty: 'balanced',
      teamMode: false,
    },
    players: [
      {
        playerKey: 'p1',
        userId: 1,
        displayName: 'Alice',
        characterId: 'char_01_peace_hippie',
        customization: { tokenRingColor: '#19D3AE' },
        tokenColor: '#19D3AE',
        teamIndex: 0,
        isBot: false,
        isHost: true,
        isReady: true,
        isConnected: true,
      },
      {
        playerKey: 'p2',
        userId: 2,
        displayName: 'Bob',
        characterId: 'char_02_dj_snapback',
        customization: { tokenRingColor: '#FFC857' },
        tokenColor: '#FFC857',
        teamIndex: 1,
        isBot: false,
        isHost: false,
        isReady: true,
        isConnected: true,
      },
    ],
    createdAt: Date.now(),
    ...overrides,
  };
}

describe('ABHI CITY Maps & Game Engine', () => {
  it('loads all 4 maps with required reference cities intact', () => {
    expect(MAP_LIST).toHaveLength(4);
    const mw = getMapById('mr_worldwide');
    expect(mw.tiles).toHaveLength(44);
    const mwNames = mw.tiles.map((t) => t.name);
    for (const city of ['Salvador', 'Rio', 'Tel Aviv', 'Mumbai', 'Venice', 'New York', 'London', 'Tokyo', 'Paris', 'Shenzhen']) {
      expect(mwNames).toContain(city);
    }

    const dv = getMapById('death_valley');
    expect(dv.tiles).toHaveLength(40);
    const dvNames = dv.tiles.map((t) => t.name);
    for (const city of ['Ottawa', 'Toronto', 'Seattle', 'Boston', 'London', 'Cambridge', 'Wolfsburg', 'Berlin']) {
      expect(dvNames).toContain(city);
    }
  });

  it('enforces server-authoritative turns, dice rolling, property buying, and turn passing', () => {
    const state = createInitialGameState(makeTestLobby());
    // Wrong player cannot roll
    const badRoll = rollDiceAction(state, 'p2');
    expect(badRoll.ok).toBe(false);

    const roll = rollDiceAction(state, 'p1');
    expect(roll.ok).toBe(true);
    expect(state.lastDice).not.toBeNull();
    const [d1, d2] = state.lastDice!;
    expect(d1).toBeGreaterThanOrEqual(1);
    expect(d1).toBeLessThanOrEqual(6);
    expect(d2).toBeGreaterThanOrEqual(1);
    expect(d2).toBeLessThanOrEqual(6);

    if (state.phase === 'await_buy_decision') {
      const buy = buyPropertyAction(state, 'p1');
      expect(buy.ok).toBe(true);
    }
    if (state.phase === 'await_end_turn') {
      const end = endTurnAction(state, 'p1');
      expect(end.ok).toBe(true);
      expect(state.currentTurnPlayerKey).toBe('p2');
    }
  });

  it('calculates rent accurately across full sets, houses, hotels, airports, and utilities', () => {
    const state = createInitialGameState(makeTestLobby());
    const dv = getMapById('death_valley');
    const ottawa = dv.tiles.find((t) => t.id === 'dv_ottawa')!;
    const quebec = dv.tiles.find((t) => t.id === 'dv_quebec_city')!;
    const yyz = dv.tiles.find((t) => t.id === 'dv_airport_yyz')!;
    const ord = dv.tiles.find((t) => t.id === 'dv_airport_ord')!;
    const power = dv.tiles.find((t) => t.id === 'dv_power')!;
    const water = dv.tiles.find((t) => t.id === 'dv_water')!;

    state.ownership[ottawa.id] = { tileId: ottawa.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, ottawa, 7)).toBe(ottawa.baseRent);

    // Completing full set doubles base rent
    state.ownership[quebec.id] = { tileId: quebec.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, ottawa, 7)).toBe(ottawa.baseRent * 2);

    // Even-building rule check
    const b1 = buildUpgradeAction(state, 'p1', ottawa.id);
    expect(b1.ok).toBe(true);
    const b2Invalid = buildUpgradeAction(state, 'p1', ottawa.id);
    expect(b2Invalid.ok).toBe(false);
    const b2 = buildUpgradeAction(state, 'p1', quebec.id);
    expect(b2.ok).toBe(true);
    expect(calculateRent(state, dv, ottawa, 7)).toBe(ottawa.rents![0]);

    // Airports scaling
    state.ownership[yyz.id] = { tileId: yyz.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, yyz, 7)).toBe(25);
    state.ownership[ord.id] = { tileId: ord.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, yyz, 7)).toBe(50);

    // Utilities scaling (4x vs 10x dice)
    state.ownership[power.id] = { tileId: power.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, power, 8)).toBe(32);
    state.ownership[water.id] = { tileId: water.id, ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    expect(calculateRent(state, dv, power, 8)).toBe(80);
  });

  it('validates and executes atomic trades and rejects invalid trades', () => {
    const state = createInitialGameState(makeTestLobby());
    state.ownership['dv_ottawa'] = { tileId: 'dv_ottawa', ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };
    state.ownership['dv_seattle'] = { tileId: 'dv_seattle', ownerKey: 'p2', houses: 0, hasHotel: false, isMortgaged: false };

    // Invalid: p1 tries to offer p2's property
    const badTrade = createTradeOfferAction(state, 'p1', 'p2', 100, 0, ['dv_seattle'], []);
    expect(badTrade.ok).toBe(false);

    // Valid trade: p1 offers dv_ottawa + $50 for dv_seattle
    const tradeRes = createTradeOfferAction(state, 'p1', 'p2', 50, 0, ['dv_ottawa'], ['dv_seattle']);
    expect(tradeRes.ok).toBe(true);
    const offerId = state.trades[0].id;

    // Proposer cannot accept their own trade
    expect(respondTradeOfferAction(state, 'p1', offerId, 'accept').ok).toBe(false);

    // Recipient accepts -> atomic swap
    const acceptRes = respondTradeOfferAction(state, 'p2', offerId, 'accept');
    expect(acceptRes.ok).toBe(true);
    expect(state.ownership['dv_ottawa'].ownerKey).toBe('p2');
    expect(state.ownership['dv_seattle'].ownerKey).toBe('p1');
    expect(state.players[0].cash).toBe(1450);
    expect(state.players[1].cash).toBe(1550);
  });

  it('handles mortgages, debt resolution, prison bail, and bankruptcy victory', () => {
    const state = createInitialGameState(makeTestLobby());
    state.ownership['dv_ottawa'] = { tileId: 'dv_ottawa', ownerKey: 'p1', houses: 0, hasHotel: false, isMortgaged: false };

    const mRes = toggleMortgageAction(state, 'p1', 'dv_ottawa');
    expect(mRes.ok).toBe(true);
    expect(state.players[0].cash).toBe(1530);
    expect(state.ownership['dv_ottawa'].isMortgaged).toBe(true);

    // Prison escape via fine
    state.players[0].inPrison = true;
    const bailRes = payPrisonFineAction(state, 'p1', false);
    expect(bailRes.ok).toBe(true);
    expect(state.players[0].inPrison).toBe(false);
    expect(state.players[0].cash).toBe(1480);

    // Debt & Bankruptcy
    state.players[0].debtOwed = 500;
    state.players[0].debtCreditorKey = 'p2';
    state.phase = 'await_debt_resolution';
    const payRes = payDebtAction(state, 'p1');
    expect(payRes.ok).toBe(true);
    expect(state.players[0].cash).toBe(980);
    expect(state.players[1].cash).toBe(2000);

    // Declare bankruptcy transfers remaining property & ends game
    state.players[0].debtCreditorKey = 'p2';
    const bRes = declareBankruptcyAction(state, 'p1');
    expect(bRes.ok).toBe(true);
    expect(state.phase).toBe('game_over');
    expect(state.winnerKey).toBe('p2');
    expect(state.ownership['dv_ottawa'].ownerKey).toBe('p2');
  });

  it('supports team mode victory when opposing team goes bankrupt', () => {
    const lobby = makeTestLobby({
      mode: 'team',
      rules: {
        ...makeTestLobby().rules,
        teamMode: true,
      },
      players: [
        ...makeTestLobby().players,
        {
          playerKey: 'p3',
          userId: 3,
          displayName: 'Charlie',
          characterId: 'char_03_eyepatch_rogue',
          customization: { tokenRingColor: '#8B5CF6' },
          tokenColor: '#8B5CF6',
          teamIndex: 0,
          isBot: false,
          isHost: false,
          isReady: true,
          isConnected: true,
        },
      ],
    });
    const state = createInitialGameState(lobby);
    const bRes = declareBankruptcyAction(state, 'p2');
    expect(bRes.ok).toBe(true);
    expect(state.phase).toBe('game_over');
    expect(state.winningTeamIndex).toBe(0);
  });
});
