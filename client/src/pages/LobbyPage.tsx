import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bot, Check, Copy, Crown, LogOut, Play, Send, Trash2, Users } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { audioEngine } from '../services/audio';

export const LobbyPage: React.FC = () => {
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
    guestName,
    guestCharId,
    guestCustomization,
    clearRoomState,
    showToast,
  } = useApp();

  const [chatText, setChatText] = useState('');
  const [copied, setCopied] = useState(false);

  const code = roomCode?.toUpperCase() || roomLobby?.roomCode || '';

  // Auto-join or sync room if navigated directly via invite link or page refresh
  useEffect(() => {
    if (!socket || !code) return;
    if (!roomLobby || roomLobby.roomCode !== code) {
      socket.emit(
        'join-room',
        {
          roomCode: code,
          displayName: guestName,
          characterId: guestCharId,
          customization: guestCustomization,
        },
        (res: any) => {
          if (!res?.ok) {
            showToast(res?.error || 'Room unavailable (it may have closed or server restarted).', 'error');
            navigate('/dashboard');
          } else if (res.game) {
            navigate(`/game/${code}`);
          }
        }
      );
    }
  }, [socket, code, roomLobby, navigate, showToast, guestName, guestCharId, guestCustomization]);

  // Redirect into live game board as soon as game starts
  useEffect(() => {
    if (gameState && gameState.roomCode === code && gameState.phase !== 'game_over') {
      navigate(`/game/${code}`);
    }
  }, [gameState, code, navigate]);

  if (!roomLobby) {
    return (
      <div className="min-h-screen bg-[#101827] text-white">
        <Navbar />
        <div className="p-12 text-center text-slate-400">Connecting to lobby {code}...</div>
      </div>
    );
  }

  const isHost = roomLobby.hostKey === playerKey;
  const me = roomLobby.players.find((p) => p.playerKey === playerKey);
  const currentMap = maps.find((m) => m.id === roomLobby.mapId) || maps[0];

  const copyInvite = () => {
    const url = `${window.location.origin}/join/${roomLobby.roomCode}`;
    navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    audioEngine.playSfx('click');
    showToast('Invite link copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !socket) return;
    socket.emit('send-chat-message', { channel: 'global', text: chatText });
    setChatText('');
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
        {/* Top Lobby Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#17223B]/80 p-5">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="rounded-xl bg-[#19D3AE]/15 px-3 py-1 font-display text-lg font-black tracking-widest text-[#19D3AE] border border-[#19D3AE]/35">
                {roomLobby.roomCode}
              </span>
              <span className="rounded-xl bg-white/10 px-2.5 py-1 text-xs font-bold uppercase text-slate-200">
                {roomLobby.mode.replace('_', ' ')}
              </span>
              {currentMap && (
                <span className="rounded-xl bg-[#FFC857]/15 px-2.5 py-1 text-xs font-bold text-[#FFC857]">
                  {currentMap.name}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              {roomLobby.players.length} / {roomLobby.rules.maxPlayers} players • Start Cash ${roomLobby.rules.startingMoney} •{' '}
              {roomLobby.rules.turnTimeSeconds}s Turn Timer
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyInvite}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              {copied ? <Check className="w-4 h-4 text-[#19D3AE]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied Link!' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                clearRoomState();
                navigate('/dashboard');
              }}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 transition"
            >
              <LogOut className="w-4 h-4" /> Leave
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Players Roster & Character Picker */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-xl font-black text-white">
                  <Users className="w-5 h-5 text-[#19D3AE]" /> Players ({roomLobby.players.length}/{roomLobby.rules.maxPlayers})
                </h2>
                {isHost && roomLobby.players.length < roomLobby.rules.maxPlayers && (
                  <button
                    type="button"
                    onClick={() => socket?.emit('add-bot')}
                    className="flex items-center gap-1.5 rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 px-3 py-1.5 text-xs font-bold text-purple-200 hover:bg-[#8B5CF6]/30 transition"
                  >
                    <Bot className="w-4 h-4" /> Add AI Bot
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {roomLobby.players.map((p) => (
                  <div
                    key={p.playerKey}
                    className={`flex items-center justify-between rounded-2xl border p-3 ${
                      p.playerKey === playerKey
                        ? 'border-[#19D3AE]/50 bg-[#19D3AE]/10'
                        : 'border-white/10 bg-[#101827]/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CharacterAvatar
                        characterId={p.characterId}
                        characters={characters}
                        customization={p.customization}
                        size={48}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-white">{p.displayName}</span>
                          {p.isHost && <Crown className="w-3.5 h-3.5 text-[#FFC857] shrink-0" />}
                          {p.isBot && (
                            <span className="rounded bg-[#8B5CF6]/25 px-1.5 py-0.5 text-[9px] font-black text-purple-200">
                              BOT
                            </span>
                          )}
                          {!p.isConnected && !p.isBot && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                              OFFLINE
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`text-[11px] font-bold ${p.isReady ? 'text-[#19D3AE]' : 'text-amber-300'}`}>
                            {p.isHost ? 'Host' : p.isReady ? 'Ready' : 'Not Ready'}
                          </span>
                          {roomLobby.rules.teamMode && (
                            <button
                              type="button"
                              disabled={!isHost && p.playerKey !== playerKey}
                              onClick={() =>
                                socket?.emit('set-team', {
                                  playerKey: p.playerKey,
                                  teamIndex: p.teamIndex === 0 ? 1 : 0,
                                })
                              }
                              className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
                            >
                              Team {(p.teamIndex ?? 0) + 1}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {isHost && p.playerKey !== playerKey && (
                      <button
                        type="button"
                        onClick={() => socket?.emit('kick-player', { playerKey: p.playerKey })}
                        title="Remove player"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-white/10">
                {!isHost && me && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      socket?.emit('player-ready', { ready: !me.isReady });
                    }}
                    className={`rounded-2xl px-6 py-3 text-sm font-black transition ${
                      me.isReady
                        ? 'border border-amber-400/40 bg-amber-400/15 text-amber-300'
                        : 'bg-[#19D3AE] text-[#101827]'
                    }`}
                  >
                    {me.isReady ? 'Cancel Ready' : 'Mark Ready'}
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.unlock();
                      audioEngine.playSfx('click');
                      socket?.emit('start-game');
                    }}
                    className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-7 py-3.5 text-sm font-black text-[#101827] shadow-[0_0_25px_rgba(25,211,174,0.35)] hover:brightness-110 transition"
                  >
                    <Play className="w-4 h-4 fill-current" /> Start Game
                  </button>
                )}
              </div>
            </div>

            {/* Quick Character Picker inside Lobby */}
            <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-5 space-y-3">
              <h3 className="font-display text-base font-black text-white">Choose Character for This Match</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {characters.map((ch) => {
                  const taken = roomLobby.players.some((p) => p.playerKey !== playerKey && p.characterId === ch.id);
                  const mine = me?.characterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      disabled={taken}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        socket?.emit('select-character', { characterId: ch.id });
                      }}
                      className={`flex flex-col items-center rounded-2xl p-2 border transition ${
                        mine
                          ? 'border-[#19D3AE] bg-[#19D3AE]/20'
                          : taken
                            ? 'border-white/5 opacity-30 cursor-not-allowed'
                            : 'border-white/10 bg-[#101827] hover:border-white/30'
                      }`}
                    >
                      <CharacterAvatar characterId={ch.id} characters={characters} size={46} showRing={mine} />
                      <span className="mt-1 text-[10px] font-bold text-slate-200 truncate w-full text-center">
                        {ch.displayName.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Host Map Switcher & Live Lobby Chat */}
          <div className="lg:col-span-5 space-y-6">
            {isHost && (
              <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-black text-white">Host Room Settings</h3>
                  <span className="text-xs font-bold text-[#19D3AE]">
                    Capacity: {roomLobby.players.length}/{roomLobby.rules.maxPlayers}
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Max Players ({roomLobby.rules.maxPlayers})
                  </label>
                  <div className="flex gap-1.5">
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={n < roomLobby.players.length}
                        onClick={() => socket?.emit('update-room-rules', { rules: { maxPlayers: n } })}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-black transition ${
                          roomLobby.rules.maxPlayers === n
                            ? 'bg-[#19D3AE] text-[#101827]'
                            : 'bg-[#101827] text-slate-300 border border-white/10 disabled:opacity-30'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Board Map
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {maps.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => socket?.emit('select-map', { mapId: m.id })}
                        className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                          roomLobby.mapId === m.id
                            ? 'border-[#FFC857] bg-[#FFC857]/15 text-[#FFC857]'
                            : 'border-white/10 bg-[#101827] text-slate-300'
                        }`}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col h-[380px] rounded-3xl border border-white/10 bg-[#17223B]/60 p-4">
              <h3 className="font-display text-base font-black text-white pb-2 border-b border-white/10">Lobby Chat</h3>
              <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center pt-10">Say hello to players in the lobby!</p>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-2 text-xs">
                      <CharacterAvatar characterId={msg.characterId} characters={characters} size={24} />
                      <div>
                        <span className="font-bold text-[#19D3AE]">{msg.senderName}: </span>
                        <span className="text-slate-200">{msg.text}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={sendChat} className="flex gap-2 pt-2 border-t border-white/10">
                <input
                  type="text"
                  maxLength={300}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#101827] px-3 py-2 text-xs text-white outline-none focus:border-[#19D3AE]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#19D3AE] px-3.5 py-2 text-[#101827] font-bold hover:brightness-110"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
