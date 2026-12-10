import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, DollarSign, LogOut, Skull, Trophy } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { apiRequest } from '../services/api';
import { MatchHistoryRecord } from '../types/game';

export const ProfilePage: React.FC = () => {
  const { user, profile, stats, characters, logoutAccount } = useApp();
  const navigate = useNavigate();
  const [history, setHistory] = useState<MatchHistoryRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ history: MatchHistoryRecord[] }>('/profile')
      .then((res) => setHistory(res.history || []))
      .catch(() => undefined);
  }, [user]);

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-[#101827] text-white">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-3xl font-black">Sign In to View Profile</h1>
          <p className="text-sm text-slate-400">Create a free account to track your wins, earnings, and character customization.</p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827]">
              Log In
            </Link>
            <Link to="/register" className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-bold text-white">
              Sign Up
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#17223B]/80 p-6">
          <div className="flex items-center gap-4">
            <CharacterAvatar
              characterId={profile.selectedCharacterId}
              characters={characters}
              customization={profile.customization}
              size={84}
            />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white">{profile.nickname}</h1>
              <div className="text-xs text-slate-400">@{user.username} • {user.email}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/characters"
              className="rounded-xl border border-[#19D3AE]/40 bg-[#19D3AE]/15 px-4 py-2 text-xs font-bold text-[#19D3AE]"
            >
              Edit Character
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logoutAccount();
                navigate('/');
              }}
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-300"
            >
              <LogOut className="w-4 h-4" /> Log Out
            </button>
          </div>
        </div>

        {/* Career Stats Grid */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Games Played', value: stats.gamesPlayed, icon: Award, color: '#38BDF8' },
              { label: 'Wins', value: stats.gamesWon, icon: Trophy, color: '#FFC857' },
              { label: 'Losses', value: stats.gamesLost, icon: Skull, color: '#FB7185' },
              { label: 'Win Rate', value: `${stats.winPercentage}%`, icon: Trophy, color: '#19D3AE' },
              { label: 'Total Earnings', value: `$${stats.totalEarnings.toLocaleString()}`, icon: DollarSign, color: '#19D3AE' },
              { label: 'Properties', value: stats.propertiesPurchased, icon: Award, color: '#8B5CF6' },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="rounded-2xl border border-white/10 bg-[#17223B]/60 p-4 space-y-1">
                  <Icon className="w-4 h-4" style={{ color: s.color }} />
                  <div className="font-display text-xl font-black text-white">{s.value}</div>
                  <div className="text-[11px] text-slate-400">{s.label}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Matches */}
        <div className="rounded-3xl border border-white/10 bg-[#17223B]/60 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-black text-white">Recent Matches</h2>
            <Link to="/history" className="text-xs font-bold text-[#19D3AE] hover:underline">
              View All →
            </Link>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-slate-400">No completed matches yet. Jump into a room to build your legacy!</p>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#101827] px-4 py-3 text-xs"
                >
                  <div>
                    <span className={`font-black ${m.won ? 'text-[#FFC857]' : 'text-slate-300'}`}>
                      #{m.placement} {m.won ? 'VICTORY' : 'Finished'}
                    </span>
                    <span className="text-slate-400 ml-2">Map: {m.mapId}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#19D3AE]">${m.finalNetWorth} Net Worth</span>
                    <span className="text-slate-500 ml-2">{m.propertiesOwned} props</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
