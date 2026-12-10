import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AbhiCityLogo } from '../components/CityDoodles';
import { CharacterAvatar } from '../characters/CharacterAvatar';

export const RegisterPage: React.FC = () => {
  const { characters, registerAccount, showToast } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [characterId, setCharacterId] = useState('char_01_peace_hippie');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerAccount(username, email, password, characterId);
      showToast('Account created! Welcome to Abhi City.', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] flex flex-col items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <AbhiCityLogo compact />
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/15 bg-[#17223B]/80 p-7 shadow-2xl backdrop-blur-xl space-y-5"
        >
          <div>
            <h1 className="font-display text-2xl font-black text-white">Create Your Empire Account</h1>
            <p className="text-sm text-slate-400 mt-1">Save your character look, friends list, and career match stats.</p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Username</label>
              <input
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="abhi_tycoon"
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-sm text-white outline-none focus:border-[#19D3AE]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-sm text-white outline-none focus:border-[#19D3AE]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Password (6+ chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-sm text-white outline-none focus:border-[#19D3AE]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Pick Your Starting Character
            </label>
            <div className="grid grid-cols-6 gap-2">
              {characters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setCharacterId(ch.id)}
                  className={`flex flex-col items-center rounded-xl p-1.5 border transition ${
                    characterId === ch.id
                      ? 'border-[#19D3AE] bg-[#19D3AE]/20 scale-105'
                      : 'border-white/10 bg-[#101827]/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  <CharacterAvatar characterId={ch.id} characters={characters} size={42} showRing={characterId === ch.id} />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFC857] to-[#F59E0B] py-3.5 text-sm font-black text-[#101827] hover:brightness-110 disabled:opacity-50 transition"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>

          <p className="text-center text-xs text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#19D3AE] hover:underline">
              Log In
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};
