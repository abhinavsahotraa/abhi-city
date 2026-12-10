import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Crown, RotateCcw, Home, LogOut } from 'lucide-react';
import { ActiveGameState, CharacterDefinition, MapConfig } from '../../types/game';
import { CharacterAvatar } from '../../characters/CharacterAvatar';

interface Props {
  gameState: ActiveGameState;
  map: MapConfig;
  characters: CharacterDefinition[];
  isHost: boolean;
  onRematch: () => void;
  onReturnLobby: () => void;
  onExitGame: () => void;
}

export const GameOverModal: React.FC<Props> = ({
  gameState,
  map,
  characters,
  isHost,
  onRematch,
  onReturnLobby,
  onExitGame,
}) => {
  useEffect(() => {
    if (gameState.phase === 'game_over') {
      confetti({
        particleCount: 110,
        spread: 75,
        origin: { y: 0.55 },
        colors: ['#19D3AE', '#FFC857', '#8B5CF6', '#FFFFFF'],
      });
    }
  }, [gameState.phase]);

  if (gameState.phase !== 'game_over') return null;

  const winner = gameState.players.find((p) => p.playerKey === gameState.winnerKey);
  const durationSec = Math.max(1, Math.round(((gameState.endedAt || Date.now()) - gameState.startedAt) / 1000));
  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;

  const computeNetWorth = (playerKey: string) => {
    const p = gameState.players.find((pl) => pl.playerKey === playerKey);
    if (!p || p.isBankrupt) return 0;
    let total = p.cash;
    for (const tile of map.tiles) {
      const own = gameState.ownership[tile.id];
      if (own && own.ownerKey === playerKey) {
        total += own.isMortgaged ? Math.floor(tile.price / 2) : tile.price;
      }
    }
    return total;
  };

  const rankings = [...gameState.players].sort((a, b) => {
    if (a.playerKey === gameState.winnerKey) return -1;
    if (b.playerKey === gameState.winnerKey) return 1;
    if (a.isBankrupt !== b.isBankrupt) return a.isBankrupt ? 1 : -1;
    return computeNetWorth(b.playerKey) - computeNetWorth(a.playerKey);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-xl rounded-3xl border border-[#FFC857]/40 bg-gradient-to-b from-[#17223B] to-[#101827] p-6 shadow-2xl space-y-5">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FFC857]/20 px-4 py-1 text-xs font-black uppercase tracking-widest text-[#FFC857]">
            <Crown className="w-4 h-4" /> Match Complete • {mins}m {secs}s
          </div>

          {winner && (
            <div className="flex flex-col items-center gap-2">
              <CharacterAvatar
                characterId={winner.characterId}
                characters={characters}
                customization={winner.customization}
                size={88}
              />
              <h2 className="font-display text-3xl font-black text-white">
                {gameState.winningTeamIndex !== null
                  ? `Team ${gameState.winningTeamIndex + 1} Rules the City!`
                  : `${winner.displayName} Rules the City!`}
              </h2>
              <p className="text-sm text-[#19D3AE] font-bold">
                Final Balance: ${winner.cash} • Net Worth: ${computeNetWorth(winner.playerKey)}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {rankings.map((p, idx) => {
            const ownedCount = Object.values(gameState.ownership).filter((o) => o.ownerKey === p.playerKey).length;
            return (
              <div
                key={p.playerKey}
                className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 ${
                  idx === 0 ? 'border-[#FFC857]/40 bg-[#FFC857]/10' : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-black text-slate-400 w-5">#{idx + 1}</span>
                  <CharacterAvatar
                    characterId={p.characterId}
                    characters={characters}
                    customization={p.customization}
                    size={36}
                  />
                  <div>
                    <div className="text-sm font-bold text-white">{p.displayName}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.isBankrupt ? 'Bankrupt' : `${ownedCount} properties`}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-[#19D3AE]">${computeNetWorth(p.playerKey)}</div>
                  <div className="text-[10px] text-slate-400">Cash ${p.cash}</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
          {isHost && (
            <button
              type="button"
              onClick={onRematch}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-3 text-sm font-black text-[#101827] hover:brightness-110 transition"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onReturnLobby}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
          >
            <Home className="w-4 h-4" /> Lobby
          </button>
          <button
            type="button"
            onClick={onExitGame}
            className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-bold text-rose-300 hover:bg-rose-500/20 transition"
          >
            <LogOut className="w-4 h-4" /> Exit
          </button>
        </div>
      </div>
    </div>
  );
};
