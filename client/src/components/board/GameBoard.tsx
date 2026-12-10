import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import {
  ActiveGameState,
  BoardTileConfig,
  CardEvent,
  CharacterDefinition,
  MapConfig,
  PlayerState,
} from '../../types/game';
import { CharacterAvatar } from '../../characters/CharacterAvatar';
import { AbhiCityLogo, getCountryFlag } from '../CityDoodles';
import { DiceAnimPhase, DiceRollAnimation } from './DiceRollAnimation';
import { PropertyPurchaseAnimation, PurchaseBannerData } from './PropertyPurchaseAnimation';
import { CardEventOverlay } from './CardEventOverlay';
import { getTileArtworkPath } from './propertyArtwork';

interface GameBoardProps {
  map: MapConfig;
  gameState: ActiveGameState;
  characters: CharacterDefinition[];
  myPlayerKey: string;
  visualPositions: Record<string, number>;
  activeHopTile: number | null;
  dicePhase: DiceAnimPhase;
  displayedDice: [number, number] | null;
  rollerName?: string;
  purchaseBanner: PurchaseBannerData | null;
  rentHighlightTileId: string | null;
  startCelebration: { id: number; playerName: string; amount: number } | null;
  jailNotice: { id: number; playerName: string } | null;
  cardPopup: CardEvent | null;
  onDismissCard: () => void;
  onSelectTile: (tile: BoardTileConfig) => void;
  onRollDice: () => void;
  onBuyProperty: () => void;
  onDeclineProperty: () => void;
  onEndTurn: () => void;
  onPayPrisonFine: (useCard: boolean) => void;
  secondsRemaining: number;
  rollLocked: boolean;
}

function getTilePlacement(index: number, totalTiles: number) {
  const k = (totalTiles - 4) / 4 + 1;
  const gridSize = k + 1;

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
      return <Flag className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#19D3AE] drop-shadow" />;
    case 'prison':
      return <Lock className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-amber-400 drop-shadow" />;
    case 'vacation':
      return <Palmtree className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-emerald-400 drop-shadow" />;
    case 'go_to_prison':
      return <AlertTriangle className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-rose-400 drop-shadow" />;
    case 'airport':
      return <Plane className="w-3 h-3 sm:w-4 sm:h-4 text-sky-300 drop-shadow" />;
    case 'utility':
      return tile.name.toLowerCase().includes('power') ? (
        <Zap className="w-3 h-3 sm:w-4 sm:h-4 text-[#FFC857] drop-shadow" />
      ) : (
        <Droplets className="w-3 h-3 sm:w-4 sm:h-4 text-cyan-300 drop-shadow" />
      );
    case 'treasure':
      return <Gift className="w-3 h-3 sm:w-4 sm:h-4 text-[#FFC857] drop-shadow" />;
    case 'surprise':
      return <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-[#C4B5FD] drop-shadow" />;
    case 'tax':
      return <Coins className="w-3 h-3 sm:w-4 sm:h-4 text-rose-400 drop-shadow" />;
    default:
      return null;
  }
}

export const GameBoard: React.FC<GameBoardProps> = ({
  map,
  gameState,
  characters,
  myPlayerKey,
  visualPositions,
  activeHopTile,
  dicePhase,
  displayedDice,
  rollerName,
  purchaseBanner,
  rentHighlightTileId,
  startCelebration,
  jailNotice,
  cardPopup,
  onDismissCard,
  onSelectTile,
  onRollDice,
  onBuyProperty,
  onDeclineProperty,
  onEndTurn,
  onPayPrisonFine,
  secondsRemaining,
  rollLocked,
}) => {
  const [mobileZoom, setMobileZoom] = useState<number>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const totalTiles = map.tiles.length;
  const innerCount = (totalTiles - 4) / 4; // 9 or 10
  const gridSize = innerCount + 2; // 11 or 12
  const trackTemplate = `1.34fr repeat(${innerCount}, minmax(0, 1fr)) 1.34fr`;

  const currentPlayer = gameState.players.find((p) => p.playerKey === gameState.currentTurnPlayerKey);
  const isMyTurn = gameState.currentTurnPlayerKey === myPlayerKey;
  const pendingTile =
    gameState.pendingPurchaseTileIndex !== null ? map.tiles[gameState.pendingPurchaseTileIndex] : null;

  // Group players by their animated visual position
  const playersByPos = new Map<number, PlayerState[]>();
  for (const p of gameState.players) {
    if (p.isBankrupt) continue;
    const posIdx = visualPositions[p.playerKey] ?? p.position;
    const arr = playersByPos.get(posIdx) || [];
    arr.push(p);
    playersByPos.set(posIdx, arr);
  }

  return (
    <div className="w-full max-w-[min(88vh,920px)] mx-auto space-y-2">
      {/* Mobile Zoom Controls */}
      <div className="lg:hidden flex items-center justify-between px-1">
        <span className="text-[11px] font-bold text-slate-400">Tap any tile for details</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
            disabled={mobileZoom <= 1}
            aria-label="Zoom out board"
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 disabled:opacity-35"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-bold text-slate-300 w-9 text-center">{Math.round(mobileZoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setMobileZoom((z) => Math.min(1.7, Number((z + 0.35).toFixed(2))))}
            disabled={mobileZoom >= 1.7}
            aria-label="Zoom in board"
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 disabled:opacity-35"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {mobileZoom > 1 && (
            <button
              type="button"
              onClick={() => setMobileZoom(1)}
              aria-label="Reset zoom"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#19D3AE]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable zoom wrapper on mobile; crisp centered 2.5D tabletop on desktop */}
      <div className="w-full overflow-auto rounded-2xl sm:rounded-3xl touch-pan-x touch-pan-y shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
        <div
          className="relative aspect-square rounded-2xl sm:rounded-3xl p-1.5 sm:p-2.5 border-2 border-white/15 bg-gradient-to-br from-[#17233A] via-[#0B1220] to-[#080D18] transition-all duration-200"
          style={{
            width: `${mobileZoom * 100}%`,
            display: 'grid',
            gridTemplateColumns: trackTemplate,
            gridTemplateRows: trackTemplate,
            gap: '3px',
          }}
        >
          {map.tiles.map((tile) => {
            const pos = getTilePlacement(tile.index, totalTiles);
            const own = gameState.ownership[tile.id];
            const owner = own ? gameState.players.find((p) => p.playerKey === own.ownerKey) : null;
            const occupants = playersByPos.get(tile.index) || [];
            const isHoppingHere = activeHopTile === tile.index;
            const isRentHit = rentHighlightTileId === tile.id;
            const artPath = getTileArtworkPath(tile);
            const artFailed = failedImages[tile.id];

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

            const sidePadding =
              pos.side === 'bottom'
                ? 'pt-2 sm:pt-2.5 pb-0.5 px-0.5'
                : pos.side === 'top'
                  ? 'pt-0.5 pb-2 sm:pb-2.5 px-0.5'
                  : pos.side === 'left'
                    ? 'py-0.5 pl-0.5 pr-2 sm:pr-2.5'
                    : pos.side === 'right'
                      ? 'py-0.5 pr-0.5 pl-2 sm:pl-2.5'
                      : 'p-1';

            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onSelectTile(tile)}
                title={owner ? `${tile.name} — Owned by ${owner.displayName}` : tile.name}
                style={{
                  gridRow: pos.row,
                  gridColumn: pos.col,
                  borderColor: owner ? owner.tokenColor : isHoppingHere ? map.accentColor : 'rgba(255,255,255,0.12)',
                  boxShadow: isRentHit
                    ? `0 0 22px #FFC857, inset 0 0 0 2px #FFC857`
                    : isHoppingHere
                      ? `0 0 18px ${map.accentColor}, inset 0 0 0 2px ${map.accentColor}`
                      : owner
                        ? `0 0 14px ${owner.tokenColor}55, inset 0 0 0 2px ${owner.tokenColor}`
                        : undefined,
                }}
                className={`group relative flex flex-col items-center justify-between overflow-hidden rounded-lg sm:rounded-xl ${sidePadding} text-center border transition-all hover:z-20 hover:scale-[1.05] ${
                  pos.side === 'corner' ? 'bg-[#162238]' : 'bg-[#111A2E]'
                } ${own?.isMortgaged ? 'saturate-50' : ''}`}
              >
                {/* Property / Landmark Local Artwork */}
                {!artFailed && (
                  <img
                    src={artPath}
                    alt=""
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [tile.id]: true }))}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 group-hover:opacity-75 group-hover:scale-105 transition-all duration-300"
                  />
                )}

                {/* Readability Gradient Scrim */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: owner
                      ? `linear-gradient(180deg, rgba(10,16,29,0.28) 0%, rgba(10,16,29,0.72) 65%, ${owner.tokenColor}44 100%)`
                      : 'linear-gradient(180deg, rgba(10,16,29,0.32) 0%, rgba(10,16,29,0.78) 68%, rgba(10,16,29,0.94) 100%)',
                  }}
                />

                {/* Property Group Color Band */}
                {tile.groupColor && pos.side !== 'corner' && (
                  <div
                    className={`z-10 absolute ${colorBarPos} shadow-sm`}
                    style={{ backgroundColor: tile.groupColor }}
                  />
                )}

                {/* Top Badge Row: Houses/Hotel + Flag */}
                <div className="relative z-10 flex w-full items-start justify-between px-0.5 pt-0.5">
                  {tile.type === 'property' && tile.countryCode ? (
                    <span className="text-[9px] sm:text-xs leading-none drop-shadow" title={tile.countryCode}>
                      {getCountryFlag(tile.countryCode)}
                    </span>
                  ) : (
                    <span className="leading-none">{renderSpecialIcon(tile)}</span>
                  )}

                  {own && (own.houses > 0 || own.hasHotel) && (
                    <div className="flex items-center gap-0.5 rounded-full bg-black/80 px-1 py-0.5 border border-white/15">
                      {own.hasHotel ? (
                        <Building2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFC857]" />
                      ) : (
                        Array.from({ length: own.houses }).map((_, i) => (
                          <Home key={i} className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-[#19D3AE]" />
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* City / Tile Name */}
                <div className="relative z-10 my-auto w-full px-0.5">
                  <span className="block w-full truncate text-[7px] sm:text-[9px] md:text-[10.5px] font-extrabold leading-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {tile.name}
                  </span>
                </div>

                {/* Bottom Ownership Strip or Price */}
                <div className="relative z-10 w-full flex items-center justify-center gap-1 pb-0.5 px-0.5">
                  {owner ? (
                    <span
                      className="flex items-center gap-1 max-w-full rounded-md px-1 py-0.5 text-[6.5px] sm:text-[8.5px] font-black text-[#101827] shadow-sm"
                      style={{ backgroundColor: owner.tokenColor }}
                    >
                      <span className="truncate max-w-[36px] sm:max-w-[54px]">{owner.displayName}</span>
                    </span>
                  ) : tile.price > 0 ? (
                    <span className="rounded bg-black/65 px-1.5 py-0.5 text-[7px] sm:text-[9px] font-black text-slate-100 border border-white/10">
                      ${tile.price}
                    </span>
                  ) : tile.taxAmount ? (
                    <span className="rounded bg-rose-950/80 px-1 text-[7px] sm:text-[8px] font-bold text-rose-200">
                      -${tile.taxAmount}
                    </span>
                  ) : null}
                </div>

                {/* Mortgaged Overlay (Preserves Owner Border & Identity) */}
                {own?.isMortgaged && (
                  <div className="pointer-events-none absolute inset-0 z-10 bg-black/45 flex items-center justify-center">
                    <span className="rotate-[-18deg] rounded bg-rose-600/95 px-1 py-0.5 text-[6px] sm:text-[8px] font-black tracking-wider text-white shadow">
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
                      const isMovingToken = p.playerKey === currentPlayer?.playerKey && activeHopTile === tile.index;
                      const tokenSizeClass =
                        occupants.length === 1
                          ? 'w-[22px] sm:w-[32px]'
                          : occupants.length === 2
                            ? 'w-[15px] sm:w-[22px]'
                            : occupants.length <= 4
                              ? 'w-[13px] sm:w-[19px]'
                              : 'w-full max-w-[11px] sm:max-w-[16px]';
                      return (
                        <motion.div
                          key={p.playerKey}
                          layoutId={`token-${p.playerKey}`}
                          animate={isMovingToken ? { y: [-5, 0], scale: [1.18, 1] } : { y: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                          title={p.displayName}
                          className={`relative pointer-events-none aspect-square ${tokenSizeClass}`}
                        >
                          <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-3/4 h-1 rounded-full bg-black/65 blur-[1px]" />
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

          {/* Central 2.5D Tabletop Arena */}
          <div
            className="relative flex flex-col items-center justify-between rounded-xl sm:rounded-2xl p-2.5 sm:p-5 overflow-hidden border border-white/10 shadow-[inset_0_0_50px_rgba(0,0,0,0.65)]"
            style={{
              gridRow: `2 / span ${gridSize - 2}`,
              gridColumn: `2 / span ${gridSize - 2}`,
              background: map.boardCenterBg,
            }}
          >
            {/* Animated Purchase / Card / Salary / Jail Overlays */}
            <PropertyPurchaseAnimation banner={purchaseBanner} characters={characters} />
            <CardEventOverlay card={cardPopup} onDismiss={onDismissCard} />

            <AnimatePresence>
              {startCelebration && (
                <motion.div
                  key={startCelebration.id}
                  initial={{ opacity: 0, y: 12, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 rounded-full border border-[#19D3AE]/60 bg-[#101827]/95 px-4 py-1.5 text-xs font-black text-[#19D3AE] shadow-[0_0_24px_rgba(25,211,174,0.4)] whitespace-nowrap"
                >
                  {startCelebration.playerName} passed START! +${startCelebration.amount}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {jailNotice && (
                <motion.div
                  key={jailNotice.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 rounded-full border border-rose-500/60 bg-rose-950/95 px-4 py-1.5 text-xs font-black text-rose-200 shadow-xl whitespace-nowrap"
                >
                  {jailNotice.playerName} sent to Prison!
                </motion.div>
              )}
            </AnimatePresence>

            {/* Center Top Branding & Vacation Pool */}
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AbhiCityLogo compact animated={false} />
                <div className="text-left">
                  <div className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-200">
                    {map.name}
                  </div>
                  <div className="text-[9px] sm:text-[11px] text-slate-400">Turn #{gameState.turnNumber}</div>
                </div>
              </div>

              {gameState.rules.vacationPoolEnabled && (
                <div className="rounded-xl border border-[#FFC857]/35 bg-[#FFC857]/10 px-2.5 py-1 text-right">
                  <div className="text-[8px] sm:text-[10px] font-bold uppercase text-[#FFC857]">City Pool</div>
                  <div className="text-xs sm:text-sm font-black text-white">${gameState.vacationPool}</div>
                </div>
              )}
            </div>

            {/* Center Active Turn Banner, 3D Dice & Action Controls */}
            <div className="flex flex-col items-center justify-center gap-2.5 sm:gap-3.5 my-auto w-full max-w-xs">
              {currentPlayer && (
                <motion.div
                  key={currentPlayer.playerKey}
                  initial={{ scale: 0.96, opacity: 0.85 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={{ borderColor: `${currentPlayer.tokenColor}88` }}
                  className="flex items-center gap-2.5 rounded-2xl border bg-black/45 px-3.5 py-2 backdrop-blur-md shadow-lg"
                >
                  <CharacterAvatar
                    characterId={currentPlayer.characterId}
                    characters={characters}
                    customization={currentPlayer.customization}
                    size={32}
                  />
                  <div className="text-left leading-tight">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      {isMyTurn ? 'Your Turn' : 'Active Turn'}
                    </div>
                    <div className="text-xs sm:text-sm font-black text-white truncate max-w-[130px]">
                      {currentPlayer.displayName}
                    </div>
                  </div>
                  <div
                    className={`ml-1 rounded-lg px-2 py-0.5 text-xs font-black ${
                      secondsRemaining <= 10 ? 'bg-rose-500/25 text-rose-300 animate-pulse' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {secondsRemaining}s
                  </div>
                </motion.div>
              )}

              <DiceRollAnimation dice={displayedDice} phase={dicePhase} rollerName={rollerName} />

              {isMyTurn && gameState.phase !== 'game_over' && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                  {gameState.phase === 'await_roll' && (
                    <>
                      <button
                        type="button"
                        disabled={rollLocked}
                        onClick={onRollDice}
                        className="rounded-xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-5 py-2.5 text-xs sm:text-sm font-black text-[#101827] shadow-[0_0_24px_rgba(25,211,174,0.45)] hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        {rollLocked ? 'ROLLING...' : 'ROLL DICE'}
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
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#19D3AE]/45 bg-[#101827]/95 p-3 shadow-2xl">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={getTileArtworkPath(pendingTile)}
                          alt={pendingTile.name}
                          className="w-11 h-8 rounded-lg object-cover border border-white/15"
                        />
                        <div className="text-left text-[11px] sm:text-xs font-bold text-white">
                          Buy <span className="text-[#19D3AE]">{pendingTile.name}</span>
                          <div className="text-[#FFC857] font-black">${pendingTile.price}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onBuyProperty}
                          className="rounded-lg bg-[#19D3AE] px-3.5 py-1.5 text-xs font-black text-[#101827] hover:brightness-110 transition"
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
                      className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] px-5 py-2.5 text-xs sm:text-sm font-black text-white shadow-[0_0_20px_rgba(139,92,246,0.4)] hover:scale-105 active:scale-95 transition"
                    >
                      END TURN
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Latest Event Ticker */}
            <div className="w-full text-center text-[10px] sm:text-xs text-slate-200 truncate px-3 py-1.5 rounded-xl bg-black/40 border border-white/10">
              {gameState.logs[gameState.logs.length - 1]?.message || 'Ready to roll!'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
