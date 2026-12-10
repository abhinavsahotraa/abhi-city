import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Info, PlusCircle, Users } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { audioEngine } from '../services/audio';

export const FriendsPage: React.FC = () => {
  const { roomLobby, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const copyRoomInvite = () => {
    if (!roomLobby) return;
    const url = `${window.location.origin}/join/${roomLobby.roomCode}`;
    navigator.clipboard.writeText(url).catch(() => undefined);
    setCopied(true);
    audioEngine.playSfx('click');
    showToast(`Copied invite link for room ${roomLobby.roomCode}!`, 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-center gap-3">
          <Users className="w-7 h-7 text-[#19D3AE]" />
          <h1 className="font-display text-3xl font-black text-white">Invite Friends</h1>
        </div>

        <div className="rounded-3xl border border-amber-400/25 bg-amber-400/10 p-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-[#FFC857] shrink-0 mt-0.5" />
          <div className="text-sm text-slate-200 space-y-1">
            <div className="font-bold text-white">Saved Friends Lists Are Disabled in Free Guest Mode</div>
            <p className="text-xs text-slate-300">
              No account or database is needed to play with friends — create a private or friends room and share your 6-letter room code or invite link!
            </p>
          </div>
        </div>

        {roomLobby ? (
          <div className="rounded-3xl border border-[#19D3AE]/35 bg-[#17223B]/80 p-6 space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#19D3AE]">Your Active Room</div>
            <div className="font-display text-3xl font-black tracking-widest text-white">{roomLobby.roomCode}</div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={copyRoomInvite}
                className="flex items-center gap-2 rounded-xl bg-[#19D3AE] px-5 py-2.5 text-sm font-black text-[#101827]"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied Invite Link!' : 'Copy Invite Link'}
              </button>
              <Link
                to={`/lobby/${roomLobby.roomCode}`}
                className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-bold text-white"
              >
                Return to Lobby
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#17223B]/70 p-8 text-center space-y-4">
            <p className="text-sm text-slate-300">Create a room first to get a shareable invite link and room code.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/create-room?mode=private"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-6 py-3 text-sm font-black text-[#101827]"
              >
                <PlusCircle className="w-4 h-4" /> Create Private Room
              </Link>
              <Link
                to="/join-room"
                className="rounded-2xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white"
              >
                Join by Code
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
