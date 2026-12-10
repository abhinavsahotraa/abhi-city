import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, KeyRound } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { audioEngine } from '../services/audio';

export const JoinRoomPage: React.FC = () => {
  const { roomCode: paramCode } = useParams<{ roomCode?: string }>();
  const { guestName, guestCharId, guestCustomization, socket, saveGuestIdentity, showToast } = useApp();
  const navigate = useNavigate();

  const [code, setCode] = useState(paramCode?.toUpperCase() || '');
  const [nickname, setNickname] = useState(guestName);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (paramCode) {
      setCode(paramCode.toUpperCase());
    }
  }, [paramCode]);

  useEffect(() => {
    setNickname(guestName);
  }, [guestName]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket) {
      showToast('Connecting to game server...', 'error');
      return;
    }
    const cleanCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,10}$/.test(cleanCode)) {
      showToast('Enter a valid 4–10 character alphanumeric room code.', 'error');
      return;
    }
    audioEngine.unlock();
    audioEngine.playSfx('click');
    setJoining(true);

    const cleanName = nickname.trim().slice(0, 24) || 'GuestTycoon';
    if (cleanName !== guestName) {
      await saveGuestIdentity(cleanName, guestCharId, guestCustomization, true);
    }

    socket.emit(
      'join-room',
      {
        roomCode: cleanCode,
        displayName: cleanName,
        characterId: guestCharId,
        customization: guestCustomization,
      },
      (res: any) => {
        setJoining(false);
        if (res?.ok) {
          if (res.game) navigate(`/game/${cleanCode}`);
          else navigate(`/lobby/${cleanCode}`);
        } else {
          showToast(res?.error || 'Could not join room.', 'error');
        }
      }
    );
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-14">
        <form
          onSubmit={handleJoin}
          className="rounded-3xl border border-white/15 bg-[#17223B]/85 p-7 shadow-2xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#FFC857]/20 p-3 text-[#FFC857]">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-black text-white">Join a Game</h1>
              <p className="text-xs text-slate-400">Enter the 6-character room code from your friend.</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Room Code</label>
            <input
              type="text"
              required
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. ABHI42"
              className="w-full rounded-2xl border border-white/15 bg-[#101827] px-4 py-3.5 text-center font-display text-2xl font-black tracking-[0.25em] text-[#19D3AE] uppercase outline-none focus:border-[#19D3AE]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Guest Nickname
            </label>
            <input
              type="text"
              minLength={2}
              maxLength={24}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-[#19D3AE]"
            />
          </div>

          <button
            type="submit"
            disabled={joining}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFC857] to-[#F59E0B] py-3.5 text-sm font-black text-[#101827] shadow-lg hover:brightness-110 disabled:opacity-50 transition"
          >
            {joining ? 'Joining...' : 'Enter Room'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </main>
    </div>
  );
};
