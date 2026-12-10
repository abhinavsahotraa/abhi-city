import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import { AbhiCityLogo } from '../components/CityDoodles';

export const LoginPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#101827] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <AbhiCityLogo compact />
        </div>

        <div className="rounded-3xl border border-white/15 bg-[#17223B]/80 p-7 shadow-2xl backdrop-blur-xl space-y-5 text-center">
          <h1 className="font-display text-2xl font-black text-white">Accounts Disabled in Free Mode</h1>
          <p className="text-sm text-slate-300">
            No sign-up or login is required! Enter ABHI CITY immediately as a guest with your nickname and custom character.
          </p>
          <Link
            to="/play"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-3.5 text-sm font-black text-[#101827] hover:brightness-110 transition"
          >
            <Play className="w-4 h-4 fill-current" /> PLAY AS GUEST
          </Link>
        </div>
      </div>
    </div>
  );
};
