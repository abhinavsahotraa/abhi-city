import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Ban,
  Building,
  LogOut,
  MessageSquare,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BoardTileConfig } from '../types/game';
import { GameBoard } from '../components/board/GameBoard';
import { PropertyModal } from '../components/board/PropertyModal';
import { TradeModal } from '../components/board/TradeModal';
import { DebtModal } from '../components/board/DebtModal';
import { GameOverModal } from '../components/board/GameOverModal';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { audioEngine } from '../services/audio';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { useBoardChoreography } from '../hooks/useBoardChoreography';
import { MoneyChangeAnimation } from '../components/board/MoneyChangeAnimation';

export const GameBoardPage: React.FC = () => {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const {
    socket,
    roomLobby,
    gameState,
    playerKey,
    characters,
    maps,
    chatMessages,
    soundPrefs,
    updateSoundPrefs,
    mutedPlayers,
    toggleMutePlayer,
    toggleBlockPlayer,
    clearRoomState,
    showToast,
  } = useApp();

  const [selectedTile, setSelectedTile] = useState<BoardTileConfig | null>(null);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'chat' | 'assets'>('none');
  const [chatChannel, setChatChannel] = useState<'global' | 'team'>('global');
  const [chatText, setChatText] = useState('');
  const [rollSubmitting, setRollSubmitting] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [missingRoomMessage, setMissingRoomMessage] = useState<string | null>(null);

  const code = roomCode?.toUpperCase() || gameState?.roomCode || '';

  // Reconnect / sync game state on refresh
  useEffect(() => {
    if (!socket || !code) return;
    if (!gameState || gameState.roomCode !== code) {
      socket.emit('request-game-state', { roomCode: code }, (res: any) => {
        if (res && !res.ok) {
          setMissingRoomMessage(res.error || `Room "${code}" no longer exists.`);
        }
      });
    }
  }, [socket, code, gameState]);

  // Turn countdown tick
  useEffect(() => {
    if (!gameState) return;
    const update = () => {
      const rem = Math.max(0, Math.ceil((gameState.turnDeadlineAt - Date.now()) / 1000));
      setSecondsRemaining(rem);
    };
    update();
    const id = setInterval(update, 400);
    return () => clearInterval(id);
  }, [gameState?.turnDeadlineAt, gameState]);

  // Start gentle game music once user enters game board (if not muted)
  useEffect(() => {
    audioEngine.startAmbientMusic();
    return () => audioEngine.stopMusic();
  }, []);

  const map = useMemo(() => {
    return maps.find((m) => m.id === gameState?.mapId) || maps[0];
  }, [maps, gameState?.mapId]);

  const choreography = useBoardChoreography(socket, gameState, map, soundPrefs.reducedMotion);
  const rollLocked =
    rollSubmitting || choreography.dicePhase === 'initial' || choreography.dicePhase === 'spinning';

  useEffect(() => {
    if (choreography.dicePhase === 'settling' || choreography.dicePhase === 'settled' || gameState?.phase !== 'await_roll') {
      setRollSubmitting(false);
    }
  }, [choreography.dicePhase, gameState?.phase]);

  if (!gameState || !map) {
    return (
      <div className="min-h-screen bg-[#101827] text-white flex flex-col">
        <ConnectionBanner />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <div className="font-display text-2xl font-black text-[#19D3AE]">
            {missingRoomMessage ? 'Match Unavailable' : 'Connecting to ABHI CITY Board...'}
          </div>
          {missingRoomMessage && (
            <p className="max-w-md text-sm text-slate-300">{missingRoomMessage}</p>
          )}
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827]"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isMyTurn = gameState.currentTurnPlayerKey === playerKey;
  const isHost = roomLobby?.hostKey === playerKey;
  const me = gameState.players.find((p) => p.playerKey === playerKey);
  const pendingIncomingTradeCount = gameState.trades.filter(
    (t) => t.status === 'pending' && t.recipientKey === playerKey
  ).length;
  const pendingTile =
    gameState.pendingPurchaseTileIndex !== null ? map.tiles[gameState.pendingPurchaseTileIndex] : null;

  const handleRollDice = () => {
    if (!socket || rollLocked) return;
    audioEngine.unlock();
    audioEngine.playSfx('diceRoll');
    setRollSubmitting(true);
    socket.emit('roll-dice');
    setTimeout(() => setRollSubmitting(false), 1800);
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !socket) return;
    socket.emit('send-chat-message', { channel: chatChannel, text: chatText });
    setChatText('');
  };

  const visibleChat = chatMessages.filter((m) => !mutedPlayers.has(m.senderKey));
  const myOwnedTiles = map.tiles.filter((t) => gameState.ownership[t.id]?.ownerKey === playerKey);

  return (
    <div className="min-h-screen bg-[#101827] text-white flex flex-col overflow-x-hidden">
      <ConnectionBanner />
      {/* Compact Game Top Bar */}
      <header className="border-b border-white/10 bg-[#0B1220]/90 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-display font-black text-base sm:text-lg bg-gradient-to-r from-[#19D3AE] to-[#FFC857] bg-clip-text text-transparent">
            ABHI CITY
          </span>
          <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-bold tracking-wider text-slate-300">
            {gameState.roomCode}
          </span>
          {gameState.rules.teamMode && (
            <span className="hidden sm:inline rounded-lg bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
              TEAM MODE
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTradeOpen(true)}
            className="relative flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-bold text-purple-200 hover:bg-[#8B5CF6]/25 transition"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Trade</span>
            {pendingIncomingTradeCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#FFC857] text-[10px] font-black text-[#101827]">
                {pendingIncomingTradeCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => updateSoundPrefs({ isMuted: !soundPrefs.isMuted })}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300"
            aria-label="Toggle Mute"
          >
            {soundPrefs.isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#19D3AE]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              clearRoomState();
              navigate('/dashboard');
            }}
            className="flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        </div>
      </header>

      {/* Mobile Horizontal Player Strip */}
      <div className="lg:hidden flex items-center gap-2 overflow-x-auto px-3 py-2 border-b border-white/10 bg-[#141E30]">
        {gameState.players.map((p) => {
          const active = p.playerKey === gameState.currentTurnPlayerKey;
          return (
            <div
              key={p.playerKey}
              style={{ borderColor: active ? p.tokenColor : undefined }}
              className={`shrink-0 flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition ${
                active ? 'bg-[#19D3AE]/15 shadow-[0_0_12px_rgba(25,211,174,0.2)]' : 'border-white/10 bg-[#101827]'
              } ${p.isBankrupt ? 'opacity-40' : ''}`}
            >
              <CharacterAvatar characterId={p.characterId} characters={characters} customization={p.customization} size={26} />
              <div className="leading-tight">
                <div className="text-[11px] font-bold text-white truncate max-w-[80px]">{p.displayName}</div>
                <MoneyChangeAnimation
                  amount={p.cash}
                  delta={choreography.cashDeltas[p.playerKey]}
                  reducedMotion={soundPrefs.reducedMotion}
                  className="text-[11px]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main 3-Column Desktop (Hero Board Center) / Stacked Mobile Arena */}
      <main className="flex-1 mx-auto w-full max-w-[1620px] px-2 sm:px-4 py-3 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_265px] xl:grid-cols-[280px_minmax(0,1fr)_295px] gap-4 items-start pb-24 lg:pb-6">
        {/* Left Sidebar (Desktop): Players & Portfolio */}
        <aside className="hidden lg:flex flex-col gap-3">
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-black uppercase tracking-wider text-slate-300">
                Players ({gameState.players.length})
              </h2>
            </div>
            <div className="max-h-[450px] overflow-y-auto space-y-2 pr-1">
            {gameState.players.map((p) => {
              const active = p.playerKey === gameState.currentTurnPlayerKey;
              const ownedCount = Object.values(gameState.ownership).filter((o) => o.ownerKey === p.playerKey).length;
              const isMe = p.playerKey === playerKey;
              return (
                <div
                  key={p.playerKey}
                  style={{
                    borderColor: active ? p.tokenColor : undefined,
                    boxShadow: active ? `0 0 22px ${p.tokenColor}30` : undefined,
                  }}
                  className={`rounded-2xl border p-2.5 transition ${
                    active ? 'bg-white/[0.07]' : 'border-white/10 bg-[#101827]/75'
                  } ${p.isBankrupt ? 'opacity-45' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CharacterAvatar characterId={p.characterId} characters={characters} customization={p.customization} size={34} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="truncate text-xs sm:text-sm font-bold text-white">{p.displayName}</span>
                          {p.isBot && <span className="rounded bg-[#8B5CF6]/30 px-1 text-[9px] font-black text-purple-200">AI</span>}
                          {p.inPrison && <span className="rounded bg-amber-500/25 px-1 text-[9px] font-black text-amber-300">JAIL</span>}
                          {!p.isConnected && !p.isBot && (
                            <span className="rounded bg-rose-500/20 px-1 text-[9px] font-bold text-rose-300">OFFLINE</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {ownedCount} properties {p.teamIndex !== null ? `• Team ${p.teamIndex + 1}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <MoneyChangeAnimation
                        amount={p.cash}
                        delta={choreography.cashDeltas[p.playerKey]}
                        reducedMotion={soundPrefs.reducedMotion}
                        className="text-sm"
                      />
                      {!isMe && !p.isBot && (
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <button
                            type="button"
                            onClick={() => toggleMutePlayer(p.playerKey)}
                            title={mutedPlayers.has(p.playerKey) ? 'Unmute chat' : 'Mute chat'}
                            className="text-slate-500 hover:text-amber-300"
                          >
                            <VolumeX className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleBlockPlayer(p.playerKey);
                              showToast(`Updated block status for ${p.displayName}.`, 'info');
                            }}
                            title="Block player"
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Ban className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => showToast(`Reported ${p.displayName} to moderation.`, 'info')}
                            title="Report player"
                            className="text-slate-500 hover:text-rose-300"
                          >
                            <ShieldAlert className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>

          {/* My Portfolio Card */}
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-black uppercase tracking-wider text-slate-300">
                My Portfolio ({myOwnedTiles.length})
              </h2>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {myOwnedTiles.length === 0 ? (
                <p className="text-xs text-slate-500">Land on unowned cities to start your empire.</p>
              ) : (
                myOwnedTiles.map((t) => {
                  const own = gameState.ownership[t.id];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTile(t)}
                      className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#101827] px-3 py-2 text-xs hover:border-[#19D3AE]/50 transition"
                    >
                      <span className="flex items-center gap-2 font-semibold text-white truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: t.groupColor || '#38BDF8' }} />
                        {t.name}
                      </span>
                      <span className="text-[11px] font-bold text-[#19D3AE] shrink-0">
                        {own?.isMortgaged ? 'Mortgaged' : own?.hasHotel ? 'Hotel' : own?.houses ? `${own.houses}H` : `$${t.baseRent}`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* Center Column: Square Game Board */}
        <section className="min-w-0 flex items-center justify-center">
          <GameBoard
            map={map}
            gameState={gameState}
            characters={characters}
            myPlayerKey={playerKey}
            visualPositions={choreography.visualPositions}
            activeHopTile={choreography.activeHopTile}
            dicePhase={choreography.dicePhase}
            displayedDice={choreography.displayedDice}
            rollerName={choreography.rollerName}
            purchaseBanner={choreography.purchaseBanner}
            rentHighlightTileId={choreography.rentHighlightTileId}
            startCelebration={choreography.startCelebration}
            jailNotice={choreography.jailNotice}
            cardPopup={choreography.cardPopup}
            onDismissCard={choreography.dismissCardPopup}
            onSelectTile={(tile) => {
              audioEngine.playSfx('click');
              setSelectedTile(tile);
            }}
            onRollDice={handleRollDice}
            onBuyProperty={() => socket?.emit('buy-property')}
            onDeclineProperty={() => socket?.emit('decline-property')}
            onEndTurn={() => socket?.emit('end-turn')}
            onPayPrisonFine={(useCard) => socket?.emit('pay-prison-fine', { useCard })}
            secondsRemaining={secondsRemaining}
            rollLocked={rollLocked}
          />
        </section>

        {/* Right Sidebar (Desktop): Live Activity Log & Chat */}
        <aside className="hidden lg:flex flex-col gap-3 h-[min(86vh,860px)]">
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-4 flex flex-col h-1/2">
            <h2 className="font-display text-sm font-black uppercase tracking-wider text-slate-300 pb-2 border-b border-white/10">
              Activity Feed
            </h2>
            <div className="flex-1 overflow-y-auto py-2 space-y-1.5 text-xs">
              {[...gameState.logs].reverse().map((log) => (
                <div key={log.id} className="rounded-xl bg-[#101827]/70 px-2.5 py-1.5 text-slate-200 border border-white/5">
                  {log.message}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-4 flex flex-col h-1/2">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h2 className="font-display text-sm font-black uppercase tracking-wider text-slate-300">Table Chat</h2>
              {gameState.rules.teamMode && (
                <div className="flex rounded-lg bg-[#101827] p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setChatChannel('global')}
                    className={`rounded-md px-2 py-0.5 ${chatChannel === 'global' ? 'bg-[#19D3AE] text-[#101827]' : 'text-slate-400'}`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatChannel('team')}
                    className={`rounded-md px-2 py-0.5 ${chatChannel === 'team' ? 'bg-sky-400 text-[#101827]' : 'text-slate-400'}`}
                  >
                    Team
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-2 space-y-2 text-xs">
              {visibleChat.map((m) => (
                <div key={m.id} className="flex items-start gap-2">
                  <CharacterAvatar characterId={m.characterId} characters={characters} size={22} />
                  <div>
                    <span className={`font-bold ${m.channel === 'team' ? 'text-sky-300' : 'text-[#19D3AE]'}`}>
                      {m.channel === 'team' ? '[TEAM] ' : ''}
                      {m.senderName}:{' '}
                    </span>
                    <span className="text-slate-200 break-words">{m.text}</span>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={sendChat} className="flex gap-1.5 pt-2 border-t border-white/10">
              <input
                type="text"
                maxLength={300}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Chat with table..."
                className="flex-1 rounded-xl border border-white/15 bg-[#101827] px-3 py-2 text-xs text-white outline-none focus:border-[#19D3AE]"
              />
              <button type="submit" className="rounded-xl bg-[#19D3AE] px-3 text-[#101827]">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/15 bg-[#0B1220]/95 backdrop-blur-xl px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMobileSheet(mobileSheet === 'assets' ? 'none' : 'assets')}
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-white"
          >
            <Building className="w-4 h-4 text-[#FFC857]" /> Assets
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet(mobileSheet === 'chat' ? 'none' : 'chat')}
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-white"
          >
            <MessageSquare className="w-4 h-4 text-[#19D3AE]" /> Chat
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isMyTurn && gameState.phase === 'await_roll' && (
            <button
              type="button"
              disabled={rollLocked}
              onClick={handleRollDice}
              className="rounded-xl bg-[#19D3AE] px-4 py-2.5 text-xs font-black text-[#101827] disabled:opacity-50"
            >
              {rollLocked ? 'ROLLING...' : 'ROLL DICE'}
            </button>
          )}
          {isMyTurn && gameState.phase === 'await_buy_decision' && pendingTile && (
            <>
              <button
                type="button"
                onClick={() => socket?.emit('buy-property')}
                className="rounded-xl bg-[#19D3AE] px-3 py-2.5 text-xs font-black text-[#101827]"
              >
                Buy ${pendingTile.price}
              </button>
              <button
                type="button"
                onClick={() => socket?.emit('decline-property')}
                className="rounded-xl border border-white/15 px-3 py-2.5 text-xs font-bold text-slate-300"
              >
                Skip
              </button>
            </>
          )}
          {isMyTurn && gameState.phase === 'await_end_turn' && (
            <button
              type="button"
              onClick={() => socket?.emit('end-turn')}
              className="rounded-xl bg-[#8B5CF6] px-4 py-2.5 text-xs font-black text-white"
            >
              END TURN
            </button>
          )}
          {!isMyTurn && me && (
            <span className="text-xs font-bold text-slate-400 pr-2">Waiting ({secondsRemaining}s)</span>
          )}
        </div>
      </div>

      {/* Mobile Slide-Up Drawer for Chat or Assets */}
      {mobileSheet !== 'none' && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/70 flex flex-col justify-end" onClick={() => setMobileSheet('none')}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-t-3xl border-t border-white/15 bg-[#101827] p-4 max-h-[70vh] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-black text-white">
                {mobileSheet === 'chat' ? 'Table Chat & Logs' : `My Assets (${myOwnedTiles.length})`}
              </h3>
              <button type="button" onClick={() => setMobileSheet('none')} className="rounded-xl bg-white/5 p-2">
                <X className="w-4 h-4" />
              </button>
            </div>

            {mobileSheet === 'assets' ? (
              <div className="overflow-y-auto space-y-2">
                {myOwnedTiles.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setMobileSheet('none');
                      setSelectedTile(t);
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#17223B] px-3 py-2.5 text-xs font-bold"
                  >
                    <span>{t.name}</span>
                    <span className="text-[#19D3AE]">${t.price}</span>
                  </button>
                ))}
                {myOwnedTiles.length === 0 && <p className="text-xs text-slate-400">No properties owned yet.</p>}
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto space-y-2 text-xs max-h-56">
                  {visibleChat.map((m) => (
                    <div key={m.id} className="rounded-xl bg-white/5 p-2">
                      <span className="font-bold text-[#19D3AE]">{m.senderName}: </span>
                      <span>{m.text}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Send message..."
                    className="flex-1 rounded-xl border border-white/15 bg-[#17223B] px-3 py-2 text-xs text-white"
                  />
                  <button type="submit" className="rounded-xl bg-[#19D3AE] px-4 py-2 text-xs font-black text-[#101827]">
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <PropertyModal
        tile={selectedTile}
        map={map}
        gameState={gameState}
        characters={characters}
        myPlayerKey={playerKey}
        onClose={() => setSelectedTile(null)}
        onBuild={(tileId) => socket?.emit('build-house', { tileId })}
        onSellBuilding={(tileId) => socket?.emit('sell-building', { tileId })}
        onToggleMortgage={(tileId) => socket?.emit('mortgage-property', { tileId })}
      />

      <TradeModal
        open={tradeOpen}
        onClose={() => setTradeOpen(false)}
        map={map}
        gameState={gameState}
        characters={characters}
        myPlayerKey={playerKey}
        onSendOffer={(payload) => socket?.emit('trade-offer', payload)}
        onRespondOffer={(tradeId, decision) => socket?.emit(`trade-${decision}`, { tradeId })}
      />

      <DebtModal
        gameState={gameState}
        map={map}
        myPlayerKey={playerKey}
        onPayDebt={() => socket?.emit('pay-debt')}
        onDeclareBankruptcy={() => socket?.emit('declare-bankruptcy')}
        onSellBuilding={(tileId) => socket?.emit('sell-building', { tileId })}
        onToggleMortgage={(tileId) => socket?.emit('mortgage-property', { tileId })}
      />

      <GameOverModal
        gameState={gameState}
        map={map}
        characters={characters}
        isHost={isHost}
        onRematch={() => socket?.emit('rematch-game')}
        onReturnLobby={() => navigate(`/lobby/${gameState.roomCode}`)}
        onExitGame={() => {
          clearRoomState();
          navigate('/dashboard');
        }}
      />
    </div>
  );
};
