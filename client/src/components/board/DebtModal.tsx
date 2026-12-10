import React from 'react';
import { AlertOctagon, DollarSign, Skull } from 'lucide-react';
import { ActiveGameState, MapConfig } from '../../types/game';

interface Props {
  gameState: ActiveGameState;
  map: MapConfig;
  myPlayerKey: string;
  onPayDebt: () => void;
  onDeclareBankruptcy: () => void;
  onSellBuilding: (tileId: string) => void;
  onToggleMortgage: (tileId: string) => void;
}

export const DebtModal: React.FC<Props> = ({
  gameState,
  map,
  myPlayerKey,
  onPayDebt,
  onDeclareBankruptcy,
  onSellBuilding,
  onToggleMortgage,
}) => {
  const me = gameState.players.find((p) => p.playerKey === myPlayerKey);
  if (
    gameState.phase !== 'await_debt_resolution' ||
    gameState.currentTurnPlayerKey !== myPlayerKey ||
    !me ||
    me.debtOwed <= 0
  ) {
    return null;
  }

  const canPayNow = me.cash >= me.debtOwed;
  const myProps = map.tiles.filter((t) => gameState.ownership[t.id]?.ownerKey === myPlayerKey);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl border border-rose-500/40 bg-[#101827] p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-rose-500/20 p-3 text-rose-400">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-display text-xl font-black text-white">Debt Settlement Required</h3>
            <p className="text-xs text-slate-400">
              Raise funds by selling buildings or mortgaging properties, or declare bankruptcy.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0B1220] p-4 border border-white/10">
          <div>
            <div className="text-xs text-slate-400">Amount Owed</div>
            <div className="text-2xl font-black text-rose-400">${me.debtOwed}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Your Cash</div>
            <div className={`text-2xl font-black ${canPayNow ? 'text-[#19D3AE]' : 'text-[#FFC857]'}`}>${me.cash}</div>
          </div>
        </div>

        <div className="max-h-48 overflow-y-auto space-y-2">
          {myProps.map((t) => {
            const own = gameState.ownership[t.id];
            if (!own) return null;
            return (
              <div key={t.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
                <span className="font-bold text-white">{t.name}</span>
                <div className="flex items-center gap-1.5">
                  {(own.houses > 0 || own.hasHotel) && (
                    <button
                      type="button"
                      onClick={() => onSellBuilding(t.id)}
                      className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-bold text-amber-300"
                    >
                      Sell Bldg (+${Math.floor((t.houseCost || 100) / 2)})
                    </button>
                  )}
                  {!own.isMortgaged && own.houses === 0 && !own.hasHotel && (
                    <button
                      type="button"
                      onClick={() => onToggleMortgage(t.id)}
                      className="rounded-lg bg-[#19D3AE]/20 px-2.5 py-1 font-bold text-[#19D3AE]"
                    >
                      Mortgage (+${t.mortgageValue || Math.floor(t.price / 2)})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            disabled={!canPayNow}
            onClick={onPayDebt}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#19D3AE] py-3 text-sm font-black text-[#101827] disabled:opacity-40"
          >
            <DollarSign className="w-4 h-4" /> Pay Debt
          </button>
          <button
            type="button"
            onClick={onDeclareBankruptcy}
            className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 py-3 text-sm font-black text-rose-300 hover:bg-rose-500/25"
          >
            <Skull className="w-4 h-4" /> Declare Bankruptcy
          </button>
        </div>
      </div>
    </div>
  );
};
