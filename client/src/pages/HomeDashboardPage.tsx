import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, Compass, Globe, PlusCircle, RefreshCw, Search, Smile, Swords } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { apiRequest } from '../services/api';
import { audioEngine } from '../services/audio';

interface PublicRoomSummary {
  roomCode: string;
  mapId: string;
  mode: string;
  playerCount: number;
  maxPlayers: number;
  hostName: string;
}

export const HomeDashboardPage: React.FC = () => {
  const {
    user,
    profile,
    stats,
    characters,
    maps,
    guestName,
    guestCharId,
    guestCustomization,
    socket,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  const activeCharId = profile?.selectedCharacterId || guestCharId;
  const activeCustom = profile?.customization || guestCustomization;
  const activeName = profile?.nickname || user?.username || guestName;

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await apiRequest<{ rooms: PublicRoomSummary[] }>('/rooms');
      setPublicRooms(res.rooms);
    } catch {
      // ignore
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    void fetchRooms();
  }, []);

  const launchBotPractice = () => {
    if (!socket) return;
    audioEngine.unlock();
    audioEngine.playSfx('click');
    socket.emit(
      'create-room',
      {
        mapId: maps[0]?.id || 'mr_worldwide',
        mode: 'bot_practice',
        displayName: activeName,
        characterId: activeCharId,
        customization: activeCustom,
        rules: { botCount: 3, maxPlayers: 4 },
      },
      (res: any) => {
        if (res?.ok) navigate(`/lobby/${res.roomCode}`);
        else showToast(res?.error || 'Could not start Bot Practice.', 'error');
      }
    );
  };

  const joinPublicRoom = (code: string) => {
    if (!socket) return;
    audioEngine.playSfx('click');
    socket.emit(
      'join-room',
      {
        roomCode: code,
        displayName: activeName,
        characterId: activeCharId,
        customization: activeCustom,
      },
      (res: any) => {
        if (res?.ok) navigate(`/lobby/${code}`);
        else showToast(res?.error || 'Could not join room.', 'error');
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
        {/* Player Welcome Card */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-3xl border border-white/10 bg-gradient-to-r from-[#17223B] via-[#17223B] to-[#1D2D4D] p-6 shadow-xl">
          <div className="flex items-center gap-4">
            <CharacterAvatar characterId={activeCharId} characters={characters} customization={activeCustom} size={76} />
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#19D3AE]">
                {user ? 'Registered Tycoon' : 'Guest Mode'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">{activeName}</h1>
              {stats ? (
                <div className="flex flex-wrap gap-3 text-xs text-slate-300 mt-1">
                  <span>{stats.gamesPlayed} Played</span>
                  <span className="text-[#FFC857] font-bold">{stats.gamesWon} Wins ({stats.winPercentage}%)</span>
                  <span className="text-[#19D3AE] font-bold">${stats.totalEarnings.toLocaleString()} Earned</span>
                </div>
              ) : (
                <p className="text-xs text-slate-400 mt-1">
                  <Link to="/register" className="text-[#FFC857] font-bold hover:underline">
                    Create an account
                  </Link>{' '}
                  to save match history and add friends!
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/characters"
              onClick={() => audioEngine.playSfx('click')}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              <Smile className="w-4 h-4 text-[#FFC857]" /> Customize Avatar
            </Link>
            <Link
              to="/maps"
              onClick={() => audioEngine.playSfx('click')}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10 transition"
            >
              <Compass className="w-4 h-4 text-[#19D3AE]" /> Browse Maps
            </Link>
          </div>
        </section>

        {/* Quick Play Mode Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/create-room"
            onClick={() => audioEngine.playSfx('click')}
            className="group rounded-3xl border border-[#19D3AE]/35 bg-[#19D3AE]/10 p-6 hover:-translate-y-1 transition space-y-3"
          >
            <PlusCircle className="w-8 h-8 text-[#19D3AE]" />
            <h2 className="font-display text-xl font-black text-white">Create Room</h2>
            <p className="text-xs text-slate-300">Host a Private, Public, Friends, or Team Mode match with custom rules.</p>
          </Link>

          <Link
            to="/join-room"
            onClick={() => audioEngine.playSfx('click')}
            className="group rounded-3xl border border-[#FFC857]/35 bg-[#FFC857]/10 p-6 hover:-translate-y-1 transition space-y-3"
          >
            <Search className="w-8 h-8 text-[#FFC857]" />
            <h2 className="font-display text-xl font-black text-white">Join Room</h2>
            <p className="text-xs text-slate-300">Enter a 6-letter room code or follow an invite link from friends.</p>
          </Link>

          <button
            type="button"
            onClick={launchBotPractice}
            className="text-left group rounded-3xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 p-6 hover:-translate-y-1 transition space-y-3"
          >
            <Bot className="w-8 h-8 text-[#8B5CF6]" />
            <h2 className="font-display text-xl font-black text-white">Bot Practice</h2>
            <p className="text-xs text-slate-300">Instant match against 3 AI opponents on Mr. Worldwide. Zero waiting.</p>
          </button>

          <Link
            to="/create-room?mode=team"
            onClick={() => audioEngine.playSfx('click')}
            className="group rounded-3xl border border-sky-400/35 bg-sky-400/10 p-6 hover:-translate-y-1 transition space-y-3"
          >
            <Swords className="w-8 h-8 text-sky-400" />
            <h2 className="font-display text-xl font-black text-white">Team Mode</h2>
            <p className="text-xs text-slate-300">Form teams, skip rent on ally cities, and conquer the board together.</p>
          </Link>
        </section>

        {/* Public Rooms Browser */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-[#19D3AE]" />
              <h2 className="font-display text-xl font-black text-white">Open Public Lobbies</h2>
            </div>
            <button
              type="button"
              onClick={fetchRooms}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {publicRooms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 py-10 text-center space-y-2">
              <p className="text-sm text-slate-400">No open public rooms right now.</p>
              <Link
                to="/create-room?mode=public"
                className="inline-block rounded-xl bg-[#19D3AE] px-4 py-2 text-xs font-black text-[#101827]"
              >
                Host a Public Match
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {publicRooms.map((rm) => {
                const map = maps.find((m) => m.id === rm.mapId);
                return (
                  <div
                    key={rm.roomCode}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#17223B]/80 p-4"
                  >
                    <div>
                      <div className="font-display text-base font-black text-white">{map?.name || rm.mapId}</div>
                      <div className="text-xs text-slate-400">
                        Host: {rm.hostName} • {rm.playerCount}/{rm.maxPlayers} players
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => joinPublicRoom(rm.roomCode)}
                      className="rounded-xl bg-[#19D3AE] px-3.5 py-2 text-xs font-black text-[#101827] hover:brightness-110"
                    >
                      Join
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
