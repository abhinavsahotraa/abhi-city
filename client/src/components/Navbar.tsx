import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass,
  History,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  Volume2,
  VolumeX,
  X,
  Smile,
} from 'lucide-react';
import { AbhiCityLogo } from './CityDoodles';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { audioEngine } from '../services/audio';
import { ConnectionBanner } from './ConnectionBanner';

export const Navbar: React.FC = () => {
  const { characters, guestName, guestCharId, guestCustomization, connectionStatus, soundPrefs, updateSoundPrefs } =
    useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Play', icon: LayoutDashboard },
    { to: '/maps', label: 'Maps', icon: Compass },
    { to: '/characters', label: 'Characters', icon: Smile },
    { to: '/friends', label: 'Invite', icon: Users },
    { to: '/history', label: 'Session Log', icon: History },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const statusDot =
    connectionStatus === 'connected'
      ? 'bg-[#19D3AE]'
      : connectionStatus === 'disconnected'
        ? 'bg-rose-500'
        : 'bg-[#FFC857] animate-pulse';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#101827]/85 backdrop-blur-xl">
      <ConnectionBanner />
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" onClick={() => audioEngine.playSfx('click')}>
          <AbhiCityLogo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => audioEngine.playSfx('click')}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#19D3AE]/15 text-[#19D3AE] shadow-[inset_0_0_0_1px_rgba(25,211,174,0.4)]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-slate-300">
            <span className={`w-2 h-2 rounded-full ${statusDot}`} />
            {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'reconnecting' ? 'Reconnecting' : 'Offline'}
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx('click');
              updateSoundPrefs({ isMuted: !soundPrefs.isMuted });
            }}
            aria-label={soundPrefs.isMuted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:border-[#19D3AE]/50 hover:text-white transition"
          >
            {soundPrefs.isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#19D3AE]" />}
          </button>

          <Link
            to="/play"
            onClick={() => audioEngine.playSfx('click')}
            className="flex items-center gap-2 rounded-xl border border-[#19D3AE]/35 bg-[#19D3AE]/10 px-2.5 py-1.5 hover:border-[#19D3AE] transition"
            title="Edit Guest Profile"
          >
            <CharacterAvatar
              characterId={guestCharId}
              characters={characters}
              customization={guestCustomization}
              size={30}
            />
            <span className="hidden sm:inline text-sm font-bold text-white max-w-[115px] truncate">{guestName}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#101827]/95 px-4 py-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  audioEngine.playSfx('click');
                  setMobileOpen(false);
                }}
                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                  active ? 'bg-[#19D3AE]/15 text-[#19D3AE]' : 'text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/play"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center rounded-xl bg-[#19D3AE] py-2.5 text-sm font-black text-[#101827] mt-2"
          >
            Edit Guest Identity ({guestName})
          </Link>
        </div>
      )}
    </header>
  );
};
