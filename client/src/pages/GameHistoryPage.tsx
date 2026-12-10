import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Trophy } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/api';
import { MatchHistoryRecord } from '../types/game';

export const GameHistoryPage: React.FC = () => {
  const { user, maps } = useApp();
  const [history, setHistory] = useState<MatchHistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<{ history: MatchHistoryRecord[] }>('/profile')
      .then((res) => setHistory(res.history || []))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <History className="w-7 h-7 text-[#19D3AE]" />
          <h1 className="font-display text-3xl font-black text-white">Match History</h1>
        </div>

        {!user ? (
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-8 text-center space-y-3">
            <p className="text-sm text-slate-300">Log in to view your completed Abhi City matches.</p>
            <Link to="/login" className="inline-block rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827]">
              Log In
            </Link>
          </div>
        ) : loading ? (
          <p className="text-sm text-slate-400">Loading match records...</p>
        ) : history.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-8 text-center text-sm text-slate-400">
            No completed matches recorded yet. Finish a game to log your results here!
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => {
              const mapName = maps.find((m) => m.id === item.mapId)?.name || item.mapId;
              const mins = Math.floor(item.durationSeconds / 60);
              const secs = item.durationSeconds % 60;
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#17223B]/70 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-display font-black ${
                        item.won ? 'bg-[#FFC857]/20 text-[#FFC857]' : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {item.won ? <Trophy className="w-5 h-5" /> : `#${item.placement}`}
                    </div>
                    <div>
                      <div className="font-bold text-white">
                        {mapName} • {item.won ? 'Victory' : `Rank #${item.placement}`}
                      </div>
                      <div className="text-xs text-slate-400">
                        Duration: {mins}m {secs}s • {item.propertiesOwned} properties owned
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-black text-[#19D3AE]">${item.finalNetWorth.toLocaleString()} Net Worth</div>
                    <div className="text-xs text-slate-400">Final Cash: ${item.finalCash.toLocaleString()}</div>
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
