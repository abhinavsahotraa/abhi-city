import React from 'react';
import { Link } from 'react-router-dom';
import { Info, Smile } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';

export const ProfilePage: React.FC = () => {
  const { guestSession, guestName, guestCharId, guestCustomization, characters } = useApp();

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#17223B]/80 p-6">
          <div className="flex items-center gap-4">
            <CharacterAvatar
              characterId={guestCharId}
              characters={characters}
              customization={guestCustomization}
              size={84}
            />
            <div>
              <span className="rounded-lg bg-[#19D3AE]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#19D3AE]">
                Guest Session
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white mt-1">{guestName}</h1>
              <div className="text-xs font-mono text-slate-400">
                ID: {guestSession?.guestId || 'initializing...'}
              </div>
            </div>
          </div>

          <Link
            to="/play"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827] hover:brightness-110"
          >
            <Smile className="w-4 h-4" /> Edit Guest Look
          </Link>
        </div>

        <div className="rounded-3xl border border-amber-400/25 bg-amber-400/10 p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#FFC857] shrink-0 mt-0.5" />
          <div className="text-sm text-slate-200 space-y-1">
            <div className="font-bold text-white">Permanent Profiles & Lifetime Statistics Disabled</div>
            <p className="text-xs text-slate-300">
              ABHI CITY is running in Free Guest Mode using in-memory server sessions (no MySQL database required). Your nickname and character look are saved in your browser while this server session runs.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
