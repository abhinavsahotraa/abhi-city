import React, { useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { ActiveGameState, CharacterDefinition, MapConfig } from '../../types/game';
import { CharacterAvatar } from '../../characters/CharacterAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
  map: MapConfig;
  gameState: ActiveGameState;
  characters: CharacterDefinition[];
  myPlayerKey: string;
  onSendOffer: (payload: {
    recipientKey: string;
    offeredCash: number;
    requestedCash: number;
    offeredTileIds: string[];
    requestedTileIds: string[];
  }) => void;
  onRespondOffer: (tradeId: string, decision: 'accept' | 'reject' | 'cancel') => void;
}

export const TradeModal: React.FC<Props> = ({
  open,
  onClose,
  map,
  gameState,
  characters,
  myPlayerKey,
  onSendOffer,
  onRespondOffer,
}) => {
  const rivals = gameState.players.filter((p) => !p.isBankrupt && p.playerKey !== myPlayerKey);
  const me = gameState.players.find((p) => p.playerKey === myPlayerKey);

  const [recipientKey, setRecipientKey] = useState<string>(rivals[0]?.playerKey || '');
  const [offeredCash, setOfferedCash] = useState<number>(0);
  const [requestedCash, setRequestedCash] = useState<number>(0);
  const [offeredTileIds, setOfferedTileIds] = useState<string[]>([]);
  const [requestedTileIds, setRequestedTileIds] = useState<string[]>([]);

  if (!open || !me) return null;

  const activeRecipient = rivals.find((r) => r.playerKey === recipientKey) || rivals[0];
  const myOwnedTiles = map.tiles.filter((t) => gameState.ownership[t.id]?.ownerKey === myPlayerKey);
  const theirOwnedTiles = activeRecipient
    ? map.tiles.filter((t) => gameState.ownership[t.id]?.ownerKey === activeRecipient.playerKey)
    : [];

  const pendingTrades = gameState.trades.filter((t) => t.status === 'pending');

  const toggleId = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = () => {
    if (!activeRecipient) return;
    onSendOffer({
      recipientKey: activeRecipient.playerKey,
      offeredCash: Math.max(0, offeredCash),
      requestedCash: Math.max(0, requestedCash),
      offeredTileIds,
      requestedTileIds,
    });
    setOfferedCash(0);
    setRequestedCash(0);
    setOfferedTileIds([]);
    setRequestedTileIds([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/15 bg-[#101827] p-5 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[#8B5CF6]/20 p-2 text-[#8B5CF6]">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-xl font-black text-white">Property Trading Desk</h3>
              <p className="text-xs text-slate-400">Atomic player-to-player asset exchange</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl bg-white/5 p-2 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pending Trade Offers */}
        {pendingTrades.length > 0 && (
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FFC857]">Active Offers</h4>
            {pendingTrades.map((tr) => {
              const prop = gameState.players.find((p) => p.playerKey === tr.proposerKey);
              const rec = gameState.players.find((p) => p.playerKey === tr.recipientKey);
              const isIncoming = tr.recipientKey === myPlayerKey;
              const isOutgoing = tr.proposerKey === myPlayerKey;
              return (
                <div
                  key={tr.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#FFC857]/30 bg-[#FFC857]/10 p-3.5"
                >
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-white">
                      {prop?.displayName} → {rec?.displayName}
                    </div>
                    <div className="text-slate-300">
                      Offers: <span className="text-[#19D3AE] font-semibold">${tr.offeredCash}</span>
                      {tr.offeredTileIds.length > 0 &&
                        ` + ${tr.offeredTileIds.map((id) => map.tiles.find((t) => t.id === id)?.name).join(', ')}`}
                    </div>
                    <div className="text-slate-300">
                      Requests: <span className="text-[#FFC857] font-semibold">${tr.requestedCash}</span>
                      {tr.requestedTileIds.length > 0 &&
                        ` + ${tr.requestedTileIds.map((id) => map.tiles.find((t) => t.id === id)?.name).join(', ')}`}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isIncoming && (
                      <>
                        <button
                          type="button"
                          onClick={() => onRespondOffer(tr.id, 'accept')}
                          className="flex items-center gap-1 rounded-xl bg-[#19D3AE] px-3 py-2 text-xs font-black text-[#101827]"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondOffer(tr.id, 'reject')}
                          className="rounded-xl bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-300"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {isOutgoing && (
                      <button
                        type="button"
                        onClick={() => onRespondOffer(tr.id, 'cancel')}
                        className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-slate-200"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* New Offer Builder */}
        {rivals.length > 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Select Trading Partner
              </label>
              <div className="flex flex-wrap gap-2">
                {rivals.map((r) => (
                  <button
                    key={r.playerKey}
                    type="button"
                    onClick={() => {
                      setRecipientKey(r.playerKey);
                      setRequestedTileIds([]);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      activeRecipient?.playerKey === r.playerKey
                        ? 'border-[#19D3AE] bg-[#19D3AE]/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <CharacterAvatar characterId={r.characterId} characters={characters} customization={r.customization} size={22} />
                    {r.displayName} (${r.cash})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Your Offer */}
              <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-[#19D3AE]">You Offer</span>
                  <span className="text-xs text-slate-400">Cash: ${me.cash}</span>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Offer Cash ($)</label>
                  <input
                    type="number"
                    min={0}
                    max={me.cash}
                    value={offeredCash}
                    onChange={(e) => setOfferedCash(Math.min(me.cash, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full rounded-xl border border-white/15 bg-[#101827] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#19D3AE]"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {myOwnedTiles.length === 0 ? (
                    <p className="text-xs text-slate-500">You own no properties yet.</p>
                  ) : (
                    myOwnedTiles.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleId(offeredTileIds, setOfferedTileIds, t.id)}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                          offeredTileIds.includes(t.id)
                            ? 'border-[#19D3AE] bg-[#19D3AE]/20 text-white'
                            : 'border-white/5 bg-white/5 text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.groupColor || '#94A3B8' }} />
                          {t.name}
                        </span>
                        <span>${t.price}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Their Assets */}
              <div className="rounded-2xl border border-white/10 bg-[#0B1220] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-[#FFC857]">You Request</span>
                  <span className="text-xs text-slate-400">Cash: ${activeRecipient?.cash ?? 0}</span>
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Request Cash ($)</label>
                  <input
                    type="number"
                    min={0}
                    max={activeRecipient?.cash ?? 0}
                    value={requestedCash}
                    onChange={(e) => setRequestedCash(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-xl border border-white/15 bg-[#101827] px-3 py-2 text-sm font-bold text-white outline-none focus:border-[#FFC857]"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {theirOwnedTiles.length === 0 ? (
                    <p className="text-xs text-slate-500">Partner owns no properties yet.</p>
                  ) : (
                    theirOwnedTiles.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleId(requestedTileIds, setRequestedTileIds, t.id)}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                          requestedTileIds.includes(t.id)
                            ? 'border-[#FFC857] bg-[#FFC857]/20 text-white'
                            : 'border-white/5 bg-white/5 text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.groupColor || '#94A3B8' }} />
                          {t.name}
                        </span>
                        <span>${t.price}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className="w-full rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#19D3AE] py-3 text-sm font-black text-white shadow-lg hover:brightness-110 transition"
            >
              Send Trade Proposal
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
