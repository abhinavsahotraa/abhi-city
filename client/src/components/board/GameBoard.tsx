import React from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  Coins,
  Flag,
  Gift,
  Home,
  Lock,
  Palmtree,
  Plane,
  Sparkles,
  Zap,
  Droplets,
  AlertTriangle,
} from 'lucide-react';
import {
  ActiveGameState,
  BoardTileConfig,
  CharacterDefinition,
  MapConfig,
  PlayerState,
} from '../../types/game';
import { CharacterAvatar } from '../../characters/CharacterAvatar';
import { AbhiCityLogo, getCountryFlag } from '../CityDoodles';
import { DiceRoller } from './DiceRoller';

interface GameBoardProps {
  map: MapConfig;
  gameState: ActiveGameState;
  characters: CharacterDefinition[];
  myPlayerKey: string;
  isRollingAnim: boolean;
  onSelectTile: (tile: BoardTileConfig) => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onEndTurn: () => void;
  onPayPrisonFine: (useCard: boolean) => void;
  secondsRemaining: number;
}

function getTilePlacement(index: number, totalTiles: number) {
  const k = (totalTiles - 4) / 4 + 1; // 10 for 40 tiles, 11 for 44 tiles
  const gridSize = k + 1; // 11 or 12

  if (index === 0) return { row: gridSize, col: gridSize, side: 'corner' as const };
  if (index < k) return { row: gridSize, col: gridSize - index, side: 'bottom' as const };
  if (index === k) return { row: gridSize, col: 1, side: 'corner' as const };
  if (index < 2 * k) return { row: gridSize - (index - k), col: 1, side: 'left' as const };
  if (index === 2 * k) return { row: 1, col: 1, side: 'corner' as const };
  if (index < 3 * k) return { row: 1, col: 1 + (index - 2 * k), side: 'top' as const };
  if (index === 3 * k) return { row: 1, col: gridSize, side: 'corner' as const };
  return { row: 1 + (index - 3 * k), col: gridSize, side: 'right' as const };
}

function renderSpecialIcon(tile: BoardTileConfig) {
  switch (tile.type) {
    case 'start':
      return <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-[#19D3AE]" />;
    case 'prison':
      return <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />;
    case 'vacation':
      return <Palmtree className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />;
    case 'go_to_prison':
      return <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />;
    case 'airport':
      return <Plane className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300" />;
    case 'utility':
      return tile.name.toLowerCase().includes('power') ? (
        <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFC857]" />
      ) : (
        <Droplets className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300" />
      );
    case 'treasure':
      return <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFC857]" />;
    case 'surprise':
      return <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#8B5CF6]" />;
    case 'tax':
      return <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" />;
    default:
      return null;
  }
}

export const GameBoard: React.FC<GameBoardProps> = ({
  map,
  gameState,
  characters,
  myPlayerKey,
  isRollingAnim,
  onSelectTile,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onEndTurn,
  onPayPrisonFine,
  secondsRemaining,
}) => {
  const totalTiles = map.tiles.length;
  const gridSize = (totalTiles - 4) / 4 + 2; // 11 or 12
  const currentPlayer = gameState.players.find((p) => p.playerKey === gameState.currentTurnPlayerKey);
  const isMyTurn = gameState.currentTurnPlayerKey === myPlayerKey;
  const pendingTile =
    gameState.pendingPurchaseTileIndex !== null ? map.tiles[gameState.pendingPurchaseTileIndex] : null;

  // Group players by tile position for clean token rendering
  const playersByPos = new Map<number, PlayerState[]>();
  for (const p of gameState.players) {
    if (p.isBankrupt) continue;
    const arr = playersByPos.get(p.position) || [];
    arr.push(p);
    playersByPos.set(p.position, arr);
  }

  return (
    <div className="w-full max-w-[780px] mx-auto">
      <div
        className="relative aspect-square w-full rounded-2xl sm:rounded-3xl p-1 sm:p-2 border border-white/15 bg-[#0B1220] shadow-[0_24px_70px_rgba(0,0,0,0.7)]"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          gap: '2px',
        }}
      >
        {map.tiles.map((tile) => {
          const pos = getTilePlacement(tile.index, totalTiles);
          const own = gameState.ownership[tile.id];
          const owner = own ? gameState.players.find((p) => p.playerKey === own.ownerKey) : null;
          const occupants = playersByPos.get(tile.index) || [];
          const isOwnedByMe = own?.ownerKey === myPlayerKey;
          const isCurrentTarget = currentPlayer?.position === tile.index;

          const colorBarPos =
            pos.side === 'bottom'
              ? 'top-0 left-0 right-0 h-1.5 sm:h-2'
              : pos.side === 'top'
                ? 'bottom-0 left-0 right-0 h-1.5 sm:h-2'
                : pos.side === 'left'
                  ? 'top-0 bottom-0 right-0 w-1.5 sm:w-2'
                  : pos.side === 'right'
                    ? 'top-0 bottom-0 left-0 w-1.5 sm:w-2'
                    : '';

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile)}
              style={{
                gridRow: pos.row,
                gridColumn: pos.col,
                boxShadow: owner
                  ? `inset 0 0 0 2px ${owner.tokenColor}${isOwnedByMe ? '' : 'B3'}`
                  : isCurrentTarget
                    ? `inset 0 0 0 1.5px ${map.accentColor}`
                    : undefined,
              }}
              className={`group relative flex flex-col items-center justify-between overflow-hidden rounded-md sm:rounded-lg p-0.5 sm:p-1 text-center transition-all hover:z-20 hover:scale-[1.04] hover:bg-[#1E293B] ${
                pos.side === 'corner'
                  ? 'bg-gradient-to-br from-[#192338] to-[#101827] border border-white/15'
                  : 'bg-[#141E30]/95 border border-white/10'
              } ${own?.isMortgaged ? 'opacity-60' : ''}`}
            >
              {/* Color band for property group */}
              {tile.groupColor && pos.side !== 'corner' && (
                <div
                  className={`absolute ${colorBarPos}`}
                  style={{ backgroundColor: tile.groupColor }}
                />
              )}

              {/* Houses / Hotel indicator */}
              {own && (own.houses > 0 || own.hasHotel) && (
                <div className="z-10 flex items-center gap-0.5 rounded-full bg-black/70 px-1 py-0.5 mt-0.5">
                  {own.hasHotel ? (
                    <Building2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFC857]" />
                  ) : (
                    Array.from({ length: own.houses }).map((_, i) => (
                      <Home key={i} className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-[#19D3AE]" />
                    ))
                  )}
                </div>
              )}

              {/* Tile Flag / Icon */}
              <div className="z-10 flex flex-col items-center justify-center flex-1 w-full px-0.5 pt-1">
                {tile.type === 'property' && tile.countryCode ? (
                  <span className="text-[10px] sm:text-xs leading-none mb-0.5" title={tile.countryCode}>
                    {getCountryFlag(tile.countryCode)}
                  </span>
                ) : (
                  <div className="mb-0.5">{renderSpecialIcon(tile)}</div>
                )}

                <span className="w-full truncate text-[7px] sm:text-[9px] md:text-[10px] font-bold leading-tight text-slate-100">
                  {tile.name}
                </span>
              </div>

              {/* Price or Owner badge */}
              <div className="z-10 w-full flex items-center justify-center pb-0.5">
                {tile.price > 0 ? (
                  <span
                    className="rounded px-1 text-[7px] sm:text-[9px] font-extrabold tracking-tight"
                    style={{
                      backgroundColor: owner ? `${owner.tokenColor}30` : 'rgba(255,255,255,0.06)',
                      color: owner ? owner.tokenColor : '#CBD5E1',
                    }}
                  >
                    ${tile.price}
                  </span>
                ) : tile.taxAmount ? (
                  <span className="text-[7px] sm:text-[8px] font-bold text-rose-300">-${tile.taxAmount}</span>
                ) : null}
              </div>

              {/* Mortgaged banner */}
              {own?.isMortgaged && (
                <div className="absolute inset-0 bg-black/55 flex items-center justify-center pointer-events-none">
                  <span className="rotate-[-18deg] rounded bg-rose-600/90 px-1 text-[6px] sm:text-[8px] font-black tracking-wider text-white">
                    MORTGAGED
                  </span>
                </div>
              )}

              {/* Player Tokens on this Tile (non-overlapping grid for 1-8 players) */}
              {occupants.length > 0 && (
                <div
                  className={`absolute inset-0 z-20 p-0.5 pointer-events-none grid place-items-center ${
                    occupants.length === 1
                      ? 'grid-cols-1 grid-rows-1'
                      : occupants.length === 2
                        ? 'grid-cols-2 grid-rows-1 gap-0.5'
                        : occupants.length <= 4
                          ? 'grid-cols-2 grid-rows-2 gap-0.5'
                          : 'grid-cols-4 grid-rows-2 gap-px sm:gap-0.5'
                  }`}
                >
                  {occupants.map((p) => {
                    const tokenSizeClass =
                      occupants.length === 1
                        ? 'w-[20px] sm:w-[28px]'
                        : occupants.length === 2
                          ? 'w-[14px] sm:w-[21px]'
                          : occupants.length <= 4
                            ? 'w-[12px] sm:w-[18px]'
                            : 'w-full max-w-[10px] sm:max-w-[15px]';
                    return (
                      <motion.div
                        key={p.playerKey}
                        layoutId={`token-${p.playerKey}`}
                        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                        title={p.displayName}
                        className={`pointer-events-none aspect-square ${tokenSizeClass}`}
                      >
                        <CharacterAvatar
                          characterId={p.characterId}
                          characters={characters}
                          customization={p.customization}
                          size="full"
                        />
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}

        {/* Central Dark Arena */}
        <div
          className="relative flex flex-col items-center justify-between rounded-xl sm:rounded-2xl p-2 sm:p-5 overflow-hidden border border-white/10"
          style={{
            gridRow: `2 / span ${gridSize - 2}`,
            gridColumn: `2 / span ${gridSize - 2}`,
            background: map.boardCenterBg,
          }}
        >
          {/* Decorative Corner Accents */}
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AbhiCityLogo compact animated={false} />
              <div className="text-left">
                <div className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  {map.name}
                </div>
                <div className="text-[9px] sm:text-[11px] text-slate-400">Turn #{gameState.turnNumber}</div>
              </div>
            </div>

            {gameState.rules.vacationPoolEnabled && (
              <div className="rounded-xl border border-[#FFC857]/30 bg-[#FFC857]/10 px-2.5 py-1 text-right">
                <div className="text-[8px] sm:text-[10px] font-bold uppercase text-[#FFC857]">City Pool</div>
                <div className="text-xs sm:text-sm font-black text-white">${gameState.vacationPool}</div>
              </div>
            )}
          </div>

          {/* Center Turn Banner & Dice */}
          <div className="flex flex-col items-center justify-center gap-2 sm:gap-3 my-auto w-full max-w-xs">
            {currentPlayer && (
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/35 px-3 py-1.5 backdrop-blur-md">
                <CharacterAvatar
                  characterId={currentPlayer.characterId}
                  characters={characters}
                  customization={currentPlayer.customization}
                  size={30}
                />
                <div className="text-left leading-tight">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    {isMyTurn ? 'Your Turn' : 'Active Player'}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white truncate max-w-[130px]">
                    {currentPlayer.displayName}
                  </div>
                </div>
                <div
                  className={`ml-1 rounded-lg px-2 py-0.5 text-xs font-black ${
                    secondsRemaining <= 10 ? 'bg-rose-500/20 text-rose-300 animate-pulse' : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {secondsRemaining}s
                </div>
              </div>
            )}

            <DiceRoller dice={gameState.lastDice} rolling={isRollingAnim} />

            {/* Last Card Event Banner */}
            {gameState.lastCard && (
              <div className="hidden sm:block w-full rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-2 text-center">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFC857]">
                  {gameState.lastCard.deck} Card • {gameState.lastCard.title}
                </div>
                <div className="text-[11px] text-slate-200 line-clamp-2">{gameState.lastCard.description}</div>
              </div>
            )}

            {/* Primary Turn Action Buttons inside Center (Desktop & Tablet quick access) */}
            {isMyTurn && gameState.phase !== 'game_over' && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {gameState.phase === 'await_roll' && (
                  <>
                    <button
                      type="button"
                      onClick={onRollDice}
                      className="rounded-xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-4 py-2 text-xs sm:text-sm font-black text-[#101827] shadow-[0_0_24px_rgba(25,211,174,0.4)] hover:scale-105 active:scale-95 transition"
                    >
                      ROLL DICE
                    </button>
                    {currentPlayer?.inPrison && (
                      <>
                        <button
                          type="button"
                          onClick={() => onPayPrisonFine(false)}
                          className="rounded-xl border border-[#FFC857]/50 bg-[#FFC857]/15 px-3 py-2 text-xs font-bold text-[#FFC857] hover:bg-[#FFC857]/25 transition"
                        >
                          Pay ${gameState.rules.prisonFine} Bail
                        </button>
                        {currentPlayer.hasPrisonFreeCard && (
                          <button
                            type="button"
                            onClick={() => onPayPrisonFine(true)}
                            className="rounded-xl border border-[#8B5CF6]/50 bg-[#8B5CF6]/20 px-3 py-2 text-xs font-bold text-purple-200 hover:bg-[#8B5CF6]/30 transition"
                          >
                            Use Escape Pass
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}

                {gameState.phase === 'await_buy_decision' && pendingTile && (
                  <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#19D3AE]/40 bg-[#101827]/90 p-2.5 shadow-xl">
                    <div className="text-[11px] sm:text-xs font-bold text-white">
                      Buy <span className="text-[#19D3AE]">{pendingTile.name}</span> for{' '}
                      <span className="text-[#FFC857]">${pendingTile.price}</span>?
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onBuyProperty}
                        className="rounded-lg bg-[#19D3AE] px-3 py-1.5 text-xs font-black text-[#101827] hover:brightness-110 transition"
                      >
                        Buy Property
                      </button>
                      <button
                        type="button"
                        onClick={onDeclineProperty}
                        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10 transition"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                )}

                {gameState.phase === 'await_end_turn' && (
                  <button
                    type="button"
                    onClick={onEndTurn}
                    className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] px-4 py-2 text-xs sm:text-sm font-black text-white shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:scale-105 active:scale-95 transition"
                  >
                    END TURN
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Latest Log Ticker */}
          <div className="w-full text-center text-[10px] sm:text-xs text-slate-300 truncate px-2 py-1 rounded-lg bg-black/30 border border-white/5">
            {gameState.logs[gameState.logs.length - 1]?.message || 'Ready to roll!'}
          </div>
        </div>
      </div>
    </div>
  );
};
