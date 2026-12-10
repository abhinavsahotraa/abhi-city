import React, { useEffect, useState } from 'react';
import { History, Info, RefreshCw, Trophy } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { CharacterAvatar } from '../characters/CharacterAvatar';

interface SessionHistoryItem {
  gameId: string;
  roomCode: string;
  mapId: string;
  mode: string;
  winnerName: string;
  winnerCharacterId: string;
  durationSeconds: number;
  endedAt: number;
  rankings: Array<{
    playerKey: string;
    displayName: string;
    characterId: string;
    placement: number;
    finalCash: number;
    finalNetWorth: number;
    propertiesOwned: number;
    won: boolean;
  }>;
}

export const GameHistoryPage: React.FC = () => {
  const { maps, characters } = useApp();
  const [history, setHistory] = useState<SessionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ history: SessionHistoryItem[] }>('/guest/history');
      setHistory(res.history || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <History className="w-7 h-7 text-[#19D3AE]" />
            <h1 className="font-display text-3xl font-black text-white">Server Session History</h1>
          </div>
          <button
            type="button"
            onClick={loadHistory}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#17223B]/60 p-4 flex items-center gap-3 text-xs text-slate-300">
          <Info className="w-4 h-4 text-[#FFC857] shrink-0" />
          <span>
            Showing matches completed during the current in-memory server session. Permanent cross-restart history is disabled in Free Guest Mode.
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading session matches...</p>
        ) : history.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-8 text-center text-sm text-slate-400">
            No completed matches recorded in this server session yet. Finish a match to see the leaderboard here!
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => {
              const mapName = maps.find((m) => m.id === item.mapId)?.name || item.mapId;
              const mins = Math.floor(item.durationSeconds / 60);
              const secs = item.durationSeconds % 60;
              return (
                <div
                  key={item.gameId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#17223B]/70 p-4"
                >
                  <div className="flex items-center gap-3">
                    <CharacterAvatar characterId={item.winnerCharacterId} characters={characters} size={44} />
                    <div>
                      <div className="flex items-center gap-2 font-bold text-white">
                        <Trophy className="w-4 h-4 text-[#FFC857]" />
                        {item.winnerName} won on {mapName}
                      </div>
                      <div className="text-xs text-slate-400">
                        Room {item.roomCode} • {item.rankings.length} players • {mins}m {secs}s
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right text-xs text-slate-300">
                    Top Net Worth:{' '}
                    <span className="font-black text-[#19D3AE]">
                      ${(item.rankings[0]?.finalNetWorth || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
