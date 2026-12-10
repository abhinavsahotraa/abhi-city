export type TileType =
  | 'start'
  | 'property'
  | 'airport'
  | 'utility'
  | 'treasure'
  | 'surprise'
  | 'tax'
  | 'prison'
  | 'go_to_prison'
  | 'vacation';

export interface PropertyGroupConfig {
  id: string;
  name: string;
  color: string;
}

export interface BoardTileConfig {
  index: number;
  id: string;
  type: TileType;
  name: string;
  countryCode?: string;
  groupId?: string;
  groupColor?: string;
  price: number;
  baseRent: number;
  rents?: [number, number, number, number, number];
  houseCost?: number;
  hotelCost?: number;
  mortgageValue?: number;
  taxAmount?: number;
  taxPercent?: number;
  subtitle?: string;
}

export interface MapConfig {
  id: string;
  name: string;
  subtitle: string;
  themeKey: 'worldwide' | 'death_valley' | 'neon_skyline' | 'riviera_gold';
  accentColor: string;
  secondaryColor: string;
  boardCenterBg: string;
  startingMoney: number;
  startSalary: number;
  tiles: BoardTileConfig[];
  groups: PropertyGroupConfig[];
}

export interface CharacterDefinition {
  id: string;
  slug: string;
  displayName: string;
  tagline: string;
  assetPath: string;
  defaultHatColor: string;
  defaultHairColor: string;
  defaultOutfitColor: string;
  defaultAccentColor: string;
  customizableRegions: {
    hat?: { label: string; sampleHex: string; hueRange: [number, number] };
    hair?: { label: string; sampleHex: string; isDarkHair?: boolean };
    accent?: { label: string; sampleHex: string; hueRange: [number, number] };
  };
  sortOrder: number;
}

export interface CharacterCustomization {
  hatColor?: string;
  hairColor?: string;
  clothingColor?: string;
  accessoryColor?: string;
  tokenRingColor: string;
}

export type GameMode = 'public' | 'private' | 'friends' | 'bot_practice' | 'team';

export interface GameRulesConfig {
  startingMoney: number;
  startSalary: number;
  turnTimeSeconds: number;
  doubleRentOnFullSet: boolean;
  vacationPoolEnabled: boolean;
  prisonFine: number;
  allowAuction: boolean;
  maxPlayers: number;
  botCount: number;
  botDifficulty: 'casual' | 'balanced' | 'shark';
  teamMode: boolean;
}

export interface RoomPlayerInfo {
  playerKey: string;
  userId: number | null;
  displayName: string;
  characterId: string;
  customization: CharacterCustomization;
  tokenColor: string;
  teamIndex: number | null;
  isBot: boolean;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
}

export interface RoomLobbyState {
  roomCode: string;
  dbRoomId: number | null;
  hostKey: string;
  mapId: string;
  mode: GameMode;
  status: 'lobby' | 'in_progress' | 'finished';
  rules: GameRulesConfig;
  players: RoomPlayerInfo[];
  createdAt: number;
}

export interface PlayerState {
  playerKey: string;
  userId: number | null;
  displayName: string;
  characterId: string;
  customization: CharacterCustomization;
  tokenColor: string;
  seatOrder: number;
  teamIndex: number | null;
  isBot: boolean;
  isConnected: boolean;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  hasPrisonFreeCard: boolean;
  isBankrupt: boolean;
  consecutiveDoubles: number;
  debtOwed: number;
  debtCreditorKey: string | null;
}

export interface OwnedPropertyState {
  tileId: string;
  ownerKey: string;
  houses: number;
  hasHotel: boolean;
  isMortgaged: boolean;
}

export interface TradeOfferState {
  id: string;
  proposerKey: string;
  recipientKey: string;
  offeredCash: number;
  requestedCash: number;
  offeredTileIds: string[];
  requestedTileIds: string[];
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt: number;
}

export interface CardEvent {
  deck: 'treasure' | 'surprise';
  title: string;
  description: string;
  effectType: 'gain' | 'pay' | 'move' | 'move_rel' | 'jail' | 'jail_free' | 'collect_all';
  amount?: number;
  targetIndex?: number;
}

export interface GameLogEntry {
  id: string;
  timestamp: number;
  type: string;
  actorKey?: string;
  message: string;
  amount?: number;
}

export interface ActiveGameState {
  gameId: string;
  roomCode: string;
  mapId: string;
  mode: GameMode;
  rules: GameRulesConfig;
  turnNumber: number;
  currentTurnPlayerKey: string;
  phase: 'await_roll' | 'await_buy_decision' | 'await_debt_resolution' | 'await_end_turn' | 'game_over';
  turnDeadlineAt: number;
  lastDice: [number, number] | null;
  pendingPurchaseTileIndex: number | null;
  vacationPool: number;
  players: PlayerState[];
  ownership: Record<string, OwnedPropertyState>;
  trades: TradeOfferState[];
  logs: GameLogEntry[];
  lastCard: CardEvent | null;
  winnerKey: string | null;
  winningTeamIndex: number | null;
  startedAt: number;
  endedAt: number | null;
}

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

export interface UserProfileRecord {
  userId: number;
  username: string;
  nickname: string;
  selectedCharacterId: string;
  avatarBgColor: string;
  bio: string;
  customization: CharacterCustomization;
}

export interface PlayerStatsRecord {
  userId: number;
  gamesPlayed: number;
  gamesWon: number;
  gamesLost: number;
  totalEarnings: number;
  propertiesPurchased: number;
  bankruptcies: number;
  winPercentage: number;
}

export interface MatchHistoryRecord {
  id: number;
  gameId: string;
  mapId: string;
  placement: number;
  won: boolean;
  finalCash: number;
  finalNetWorth: number;
  propertiesOwned: number;
  durationSeconds: number;
  playedAt: string;
}

export interface SoundPreferencesRecord {
  musicVolume: number;
  sfxVolume: number;
  isMuted: boolean;
  reducedMotion: boolean;
}

export interface FriendRecord {
  userId: number;
  username: string;
  nickname: string;
  selectedCharacterId: string;
  isOnline: boolean;
}

export interface FriendRequestRecord {
  id: number;
  senderUserId: number;
  senderUsername: string;
  senderNickname: string;
  senderCharacterId: string;
  receiverUserId: number;
  receiverUsername: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}
