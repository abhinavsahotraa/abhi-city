import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Home, Lock, TrendingUp, X } from 'lucide-react';
import { ActiveGameState, BoardTileConfig, MapConfig } from '../../types/game';
import { getCountryFlag } from '../CityDoodles';

interface Props {
  tile: BoardTileConfig | null;
  map: MapConfig;
  gameState: ActiveGameState;
  myPlayerKey: string;
  onClose: () => void;
  onBuild: (tileId: string) => void;
  onSellBuilding: (tileId: string) => void;
  onToggleMortgage: (tileId: string) => void;
}

export const PropertyModal: React.FC<Props> = ({
  tile,
  map,
  gameState,
  myPlayerKey,
  onClose,
  onBuild,
  onSellBuilding,
  onToggleMortgage,
}) => {
  if (!tile) return null;

  const own = gameState.ownership[tile.id];
  const owner = own ? gameState.players.find((p) => p.playerKey === own.ownerKey) : null;
  const isOwner = own?.ownerKey === myPlayerKey;
  const isMyTurn = gameState.currentTurnPlayerKey === myPlayerKey;

  const groupTiles = tile.groupId ? map.tiles.filter((t) => t.groupId === tile.groupId) : [];
  const ownsFullGroup =
    groupTiles.length > 0 && groupTiles.every((t) => gameState.ownership[t.id]?.ownerKey === own?.ownerKey);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101827] shadow-2xl overflow-hidden"
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{
            background: tile.groupColor
              ? `linear-gradient(135deg, ${tile.groupColor}CC, #101827)`
              : 'linear-gradient(135deg, #1E293B, #101827)',
          }}
        >
          <div className="flex items-center gap-2.5">
            {tile.countryCode && <span className="text-2xl">{getCountryFlag(tile.countryCode)}</span>}
            <div>
              <h3 className="font-display text-xl font-black text-white">{tile.name}</h3>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-200/90">
                {tile.type.replace('_', ' ')} {tile.price > 0 ? `• $${tile.price}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-black/30 p-2 text-white hover:bg-black/50 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {owner ? (
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-400">Owner</span>
              <span className="flex items-center gap-2 text-sm font-bold text-white">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: owner.tokenColor }} />
                {owner.displayName}
                {own?.isMortgaged && (
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">MORTGAGED</span>
                )}
              </span>
            </div>
          ) : tile.price > 0 ? (
            <div className="rounded-2xl border border-[#19D3AE]/30 bg-[#19D3AE]/10 px-4 py-2.5 text-center text-sm font-bold text-[#19D3AE]">
              Available for purchase (${tile.price})
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
              {tile.subtitle || 'Special board space'}
            </div>
          )}

          {tile.type === 'property' && tile.rents && (
            <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#0B1220] p-3.5 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Base Rent</span>
                <span className="font-bold text-white">${tile.baseRent}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Full Set Rent</span>
                <span className="font-bold text-[#19D3AE]">${tile.baseRent * 2}</span>
              </div>
              <div className="border-t border-white/10 my-1.5" />
              {['1 House', '2 Houses', '3 Houses', '4 Houses', 'Hotel'].map((label, idx) => (
                <div key={label} className="flex justify-between text-slate-300">
                  <span className="flex items-center gap-1.5">
                    {idx < 4 ? <Home className="w-3.5 h-3.5 text-[#19D3AE]" /> : <Building2 className="w-3.5 h-3.5 text-[#FFC857]" />}
                    {label}
                  </span>
                  <span className="font-bold text-white">${tile.rents![idx]}</span>
                </div>
              ))}
              <div className="border-t border-white/10 my-1.5" />
              <div className="flex justify-between text-xs text-slate-400">
                <span>Build Cost: ${tile.houseCost}</span>
                <span>Mortgage Value: ${tile.mortgageValue}</span>
              </div>
            </div>
          )}

          {tile.type === 'airport' && (
            <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#0B1220] p-3.5 text-sm">
              {[1, 2, 3, 4].map((count, idx) => (
                <div key={count} className="flex justify-between text-slate-300">
                  <span>{count} Airport{count > 1 ? 's' : ''} Owned</span>
                  <span className="font-bold text-white">${[25, 50, 100, 200][idx]}</span>
                </div>
              ))}
            </div>
          )}

          {tile.type === 'utility' && (
            <div className="space-y-1.5 rounded-2xl border border-white/10 bg-[#0B1220] p-3.5 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>1 Utility Owned</span>
                <span className="font-bold text-white">4 × Dice Roll</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Both Utilities Owned</span>
                <span className="font-bold text-[#19D3AE]">10 × Dice Roll</span>
              </div>
            </div>
          )}

          {isOwner && isMyTurn && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {tile.type === 'property' && ownsFullGroup && !own?.isMortgaged && !own?.hasHotel && (
                <button
                  type="button"
                  onClick={() => onBuild(tile.id)}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-2.5 text-sm font-black text-[#101827] hover:brightness-110 transition"
                >
                  <TrendingUp className="w-4 h-4" />
                  {own && own.houses < 4 ? `Build House ($${tile.houseCost})` : `Upgrade to Hotel ($${tile.hotelCost})`}
                </button>
              )}

              {tile.type === 'property' && own && (own.houses > 0 || own.hasHotel) && (
                <button
                  type="button"
                  onClick={() => onSellBuilding(tile.id)}
                  className="rounded-xl border border-amber-400/40 bg-amber-400/10 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-400/20 transition"
                >
                  Sell Building (+${Math.floor((tile.houseCost || 100) / 2)})
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleMortgage(tile.id)}
                className={`${own && (own.houses > 0 || own.hasHotel) ? '' : 'col-span-2'} flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition`}
              >
                <Lock className="w-3.5 h-3.5" />
                {own?.isMortgaged
                  ? `Unmortgage (-$${Math.ceil((tile.mortgageValue || Math.floor(tile.price / 2)) * 1.1)})`
                  : `Mortgage (+$${tile.mortgageValue || Math.floor(tile.price / 2)})`}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
