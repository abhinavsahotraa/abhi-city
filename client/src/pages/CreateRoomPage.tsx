import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bot, Globe, Lock, Plus, Swords, Users } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { GameMode } from '../types/game';
import { audioEngine } from '../services/audio';

export const CreateRoomPage: React.FC = () => {
  const { maps, user, profile, guestName, guestCharId, guestCustomization, socket, showToast } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const initialMode = (params.get('mode') as GameMode) || 'private';
  const initialMap = params.get('map') || maps[0]?.id || 'mr_worldwide';

  const [mode, setMode] = useState<GameMode>(initialMode);
  const [mapId, setMapId] = useState<string>(initialMap);
  const [maxPlayers, setMaxPlayers] = useState<number>(6);
  const [startingMoney, setStartingMoney] = useState<number>(1500);
  const [turnTimeSeconds, setTurnTimeSeconds] = useState<number>(60);
  const [botCount, setBotCount] = useState<number>(initialMode === 'bot_practice' ? 3 : 0);
  const [botDifficulty, setBotDifficulty] = useState<'casual' | 'balanced' | 'shark'>('balanced');
  const [doubleRentOnFullSet, setDoubleRentOnFullSet] = useState<boolean>(true);
  const [vacationPoolEnabled, setVacationPoolEnabled] = useState<boolean>(true);
  const [creating, setCreating] = useState(false);

  const activeCharId = profile?.selectedCharacterId || guestCharId;
  const activeCustom = profile?.customization || guestCustomization;
  const activeName = profile?.nickname || user?.username || guestName;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket) return;
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setCreating(true);

    socket.emit(
      'create-room',
      {
        mapId,
        mode,
        displayName: activeName,
        characterId: activeCharId,
        customization: activeCustom,
        rules: {
          maxPlayers,
          startingMoney,
          turnTimeSeconds,
          botCount,
          botDifficulty,
          doubleRentOnFullSet,
          vacationPoolEnabled,
          teamMode: mode === 'team',
        },
      },
      (res: any) => {
        setCreating(false);
        if (res?.ok) {
          navigate(`/lobby/${res.roomCode}`);
        } else {
          showToast(res?.error || 'Could not create room.', 'error');
        }
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <form onSubmit={handleCreate} className="rounded-3xl border border-white/15 bg-[#17223B]/80 p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <h1 className="font-display text-3xl font-black text-white">Create Match Room</h1>
            <p className="text-sm text-slate-400 mt-1">Configure map, game mode, player slots, bots, and house rules.</p>
          </div>

          {/* Game Mode */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400">Game Mode</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { id: 'private', label: 'Private', icon: Lock },
                { id: 'public', label: 'Public', icon: Globe },
                { id: 'friends', label: 'Friends', icon: Users },
                { id: 'bot_practice', label: 'Bot Practice', icon: Bot },
                { id: 'team', label: 'Team Mode', icon: Swords },
              ].map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id as GameMode);
                      if (m.id === 'bot_practice' && botCount === 0) setBotCount(3);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-bold transition ${
                      active ? 'border-[#19D3AE] bg-[#19D3AE]/15 text-[#19D3AE]' : 'border-white/10 bg-[#101827] text-slate-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Map Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400">Board Map</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {maps.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMapId(m.id);
                    setStartingMoney(m.startingMoney);
                  }}
                  className={`text-left rounded-2xl border p-4 transition ${
                    mapId === m.id
                      ? 'border-[#FFC857] bg-[#FFC857]/10'
                      : 'border-white/10 bg-[#101827] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-black text-white">{m.name}</span>
                    <span className="text-xs font-bold text-[#19D3AE]">{m.tiles.length} tiles</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">{m.subtitle}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Numeric Rule Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Max Players ({maxPlayers})
              </label>
              <input
                type="range"
                min={2}
                max={8}
                value={maxPlayers}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxPlayers(val);
                  if (botCount >= val) setBotCount(val - 1);
                }}
                className="w-full accent-[#19D3AE]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Starting Cash ($)
              </label>
              <select
                value={startingMoney}
                onChange={(e) => setStartingMoney(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-3 py-2.5 text-sm font-bold text-white"
              >
                <option value={1000}>$1,000 (Fast)</option>
                <option value={1500}>$1,500 (Standard)</option>
                <option value={2000}>$2,000 (Rich)</option>
                <option value={3000}>$3,000 (Tycoon)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Turn Timer
              </label>
              <select
                value={turnTimeSeconds}
                onChange={(e) => setTurnTimeSeconds(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-3 py-2.5 text-sm font-bold text-white"
              >
                <option value={30}>30 seconds (Blitz)</option>
                <option value={60}>60 seconds (Standard)</option>
                <option value={90}>90 seconds (Relaxed)</option>
                <option value={120}>120 seconds (Strategic)</option>
              </select>
            </div>
          </div>

          {/* Bots & House Rules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#101827]/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#8B5CF6]">AI Bot Opponents</span>
                <span className="text-xs font-bold text-white">{botCount} bots</span>
              </div>
              <input
                type="range"
                min={0}
                max={maxPlayers - 1}
                value={botCount}
                onChange={(e) => setBotCount(Number(e.target.value))}
                className="w-full accent-[#8B5CF6]"
              />
              <select
                value={botDifficulty}
                onChange={(e) => setBotDifficulty(e.target.value as any)}
                className="w-full rounded-xl border border-white/10 bg-[#17223B] px-3 py-2 text-xs font-bold text-white"
              >
                <option value="casual">Bot Strategy: Casual</option>
                <option value="balanced">Bot Strategy: Balanced</option>
                <option value="shark">Bot Strategy: Shark</option>
              </select>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#101827]/70 p-4 space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#FFC857]">House Rules</div>
              <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
                <span>2× Rent on Complete Color Set</span>
                <input
                  type="checkbox"
                  checked={doubleRentOnFullSet}
                  onChange={(e) => setDoubleRentOnFullSet(e.target.checked)}
                  className="h-4 w-4 accent-[#19D3AE]"
                />
              </label>
              <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
                <span>Vacation Cash Pool (Taxes)</span>
                <input
                  type="checkbox"
                  checked={vacationPoolEnabled}
                  onChange={(e) => setVacationPoolEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#19D3AE]"
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-4 text-base font-black text-[#101827] shadow-lg hover:brightness-110 disabled:opacity-50 transition"
          >
            <Plus className="w-5 h-5" />
            {creating ? 'Creating Room...' : 'Create & Enter Lobby'}
          </button>
        </form>
      </main>
    </div>
  );
};
