import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AbhiCityLogo } from '../components/CityDoodles';

export const LoginPage: React.FC = () => {
  const { loginWithCredentials, showToast } = useApp();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginWithCredentials(identifier, password);
      showToast('Welcome back to Abhi City!', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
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
            <h1 className="font-display text-2xl font-black text-white">Welcome Back</h1>
            <p className="text-sm text-slate-400 mt-1">Sign in to access your profile, friends, and match stats.</p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
              {error}
            </div>
          )}

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="tycoon_abhi"
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-3 text-sm text-white outline-none focus:border-[#19D3AE]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-3 text-sm text-white outline-none focus:border-[#19D3AE]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-3.5 text-sm font-black text-[#101827] hover:brightness-110 disabled:opacity-50 transition"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Signing In...' : 'Log In'}
          </button>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span>
              New here?{' '}
              <Link to="/register" className="font-bold text-[#FFC857] hover:underline">
                Create account
              </Link>
            </span>
            <Link to="/dashboard" className="font-semibold text-[#19D3AE] hover:underline">
              Play as Guest →
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
