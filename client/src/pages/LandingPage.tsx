import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Globe2, Handshake, ShieldCheck, Sparkles, Trophy, Users, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { AbhiCityLogo, FloatingCityDoodles } from '../components/CityDoodles';
import { audioEngine } from '../services/audio';
import { ConnectionBanner } from '../components/ConnectionBanner';

export const LandingPage: React.FC = () => {
  const { characters, maps, hasConfirmedGuestProfile } = useApp();

  const playTarget = hasConfirmedGuestProfile ? '/dashboard' : '/play';

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101827] text-white">
      <ConnectionBanner />
      <FloatingCityDoodles />

      {/* Ambient Neon Glows */}
      <div className="pointer-events-none absolute -top-40 -left-24 w-[520px] h-[520px] rounded-full bg-[#19D3AE]/15 blur-[130px]" />
      <div className="pointer-events-none absolute top-40 -right-24 w-[480px] h-[480px] rounded-full bg-[#8B5CF6]/20 blur-[140px]" />

      {/* Top Hero Header */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 py-4 sm:py-5">
        <AbhiCityLogo />
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center rounded-xl border border-[#19D3AE]/30 bg-[#19D3AE]/10 px-3 py-1.5 text-xs font-bold text-[#19D3AE]">
            Free Guest Multiplayer
          </span>
          <Link
            to="/play"
            onClick={() => {
              audioEngine.unlock();
              audioEngine.playSfx('click');
            }}
            className="rounded-xl bg-[#FFC857] px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-black text-[#101827] hover:brightness-110 transition whitespace-nowrap"
          >
            PLAY AS GUEST
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-20 space-y-16 sm:space-y-20 w-full overflow-x-hidden">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#19D3AE]/35 bg-[#19D3AE]/10 px-3.5 py-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-[#19D3AE]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" /> Instant Guest Play • No Sign-Up Required
            </div>

            <h1 className="font-display text-3xl sm:text-6xl font-black tracking-tight leading-[1.06] break-words">
              BUILD YOUR EMPIRE.{' '}
              <span className="bg-gradient-to-r from-[#19D3AE] via-[#FFC857] to-[#8B5CF6] bg-clip-text text-transparent">
                RULE THE CITY.
              </span>
            </h1>

            <p className="mx-auto lg:mx-0 max-w-xl text-sm sm:text-lg text-slate-300 leading-relaxed">
              Roll the dice. Buy the world. Make deals. Pick a nickname and cartoon tycoon to play live with friends in seconds.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-2">
              <Link
                to={playTarget}
                onClick={() => {
                  audioEngine.unlock();
                  audioEngine.playSfx('click');
                }}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-5 sm:px-7 py-3 sm:py-4 text-sm sm:text-base font-black text-[#101827] shadow-[0_0_32px_rgba(25,211,174,0.45)] hover:scale-[1.03] active:scale-95 transition"
              >
                PLAY AS GUEST <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </Link>
              <Link
                to="/create-room"
                onClick={() => audioEngine.playSfx('click')}
                className="rounded-2xl border border-[#FFC857]/50 bg-[#FFC857]/15 px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base font-extrabold text-[#FFC857] hover:bg-[#FFC857]/25 transition"
              >
                CREATE ROOM
              </Link>
              <Link
                to="/join-room"
                onClick={() => audioEngine.playSfx('click')}
                className="rounded-2xl border border-white/20 bg-white/5 px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base font-bold text-white hover:bg-white/10 transition"
              >
                JOIN GAME
              </Link>
            </div>
          </div>

          {/* Interactive Board + Character Preview Card */}
          <motion.div
            initial={{ y: 8 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-5 min-w-0"
          >
            <div className="relative rounded-3xl border border-white/15 bg-gradient-to-br from-[#192338]/90 to-[#0B1220]/95 p-5 shadow-[0_25px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="rounded-lg bg-[#8B5CF6]/20 px-2.5 py-1 text-xs font-bold text-purple-200 border border-[#8B5CF6]/40">
                  4 Playable World Maps
                </span>
                <span className="text-xs font-bold text-[#19D3AE]">2–8 Players • AI Bots</span>
              </div>

              {/* Stylized Miniature Board */}
              <div className="aspect-square rounded-2xl border border-white/15 bg-[#101827] p-3 grid grid-cols-5 grid-rows-5 gap-1.5 relative">
                {['START', 'Rio', 'Tel Aviv', 'JFK', 'VACATION', 'London', 'Tokyo', 'Paris', 'PRISON', 'Shenzhen', 'Munich', 'Berlin', 'Dubai', 'Monaco', 'GO JAIL', 'New York'].map(
                  (label, i) => {
                    const colors = ['#19D3AE', '#8D6E63', '#38BDF8', '#60A5FA', '#22C55E', '#FACC15', '#22C55E', '#3B82F6', '#F59E0B', '#A855F7', '#EC4899', '#EC4899', '#F43F5E', '#FFC857', '#EF4444', '#EF4444'];
                    const coords = [
                      [5, 5], [5, 4], [5, 3], [5, 2],
                      [5, 1], [4, 1], [3, 1], [2, 1],
                      [1, 1], [1, 2], [1, 3], [1, 4],
                      [1, 5], [2, 5], [3, 5], [4, 5],
                    ];
                    const [r, c] = coords[i];
                    return (
                      <div
                        key={label}
                        style={{ gridRow: r, gridColumn: c }}
                        className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#17223B] p-1 flex flex-col items-center justify-center text-center"
                      >
                        <div className="w-full h-1 rounded-full mb-1" style={{ backgroundColor: colors[i] }} />
                        <span className="text-[7px] sm:text-[8px] font-bold text-slate-200 truncate w-full">{label}</span>
                      </div>
                    );
                  }
                )}
                <div className="min-w-0 overflow-hidden col-start-2 col-end-5 row-start-2 row-end-5 rounded-xl bg-gradient-to-br from-[#192942] to-[#0E1626] border border-white/10 flex flex-col items-center justify-center p-2 sm:p-3 text-center gap-1.5 sm:gap-2">
                  <div className="flex -space-x-2">
                    {characters.slice(0, 4).map((c) => (
                      <CharacterAvatar key={c.id} characterId={c.id} characters={characters} size={30} className="sm:scale-110" />
                    ))}
                  </div>
                  <div className="font-display text-xs sm:text-sm font-black text-white">MR. WORLDWIDE</div>
                  <div className="text-[9px] sm:text-[10px] text-[#FFC857] font-bold">Roll • Buy • Trade • Conquer</div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Character Roster Showcase */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                Meet the 12 Abhi City Legends
              </h2>
              <p className="text-sm text-slate-400">
                Original hand-drawn cartoon tycoons with custom color styling and board tokens.
              </p>
            </div>
            <Link
              to="/characters"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#19D3AE] hover:underline"
            >
              Customize Your Character <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 sm:gap-4">
            {characters.map((ch) => (
              <Link
                key={ch.id}
                to="/characters"
                className="group flex flex-col items-center rounded-2xl border border-white/10 bg-[#17223B]/60 p-3 hover:border-[#19D3AE]/50 hover:-translate-y-1 transition"
              >
                <CharacterAvatar characterId={ch.id} characters={characters} size={64} />
                <span className="mt-2 text-xs font-bold text-white text-center truncate w-full">{ch.displayName}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Feature Highlights */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Globe2,
              color: '#19D3AE',
              title: `${maps.length || 4} Playable Global Maps`,
              desc: 'Compete across Mr. Worldwide, Death Valley, Neon Skylines, and Riviera Gold with distinct themes and fixed city economies.',
            },
            {
              icon: ShieldCheck,
              color: '#FFC857',
              title: 'Server-Authoritative Engine',
              desc: 'Dice rolls, rent math, houses, hotels, mortgages, timers, and bankruptcy are validated securely on the server with reconnection.',
            },
            {
              icon: Handshake,
              color: '#8B5CF6',
              title: 'Atomic Property Trading',
              desc: 'Negotiate multi-city + cash deals in real time with instant validation and team-mode strategy support.',
            },
            {
              icon: Users,
              color: '#38BDF8',
              title: 'Instant Rooms, Teams & Bots',
              desc: 'Host public lobbies, share private room codes with friends, form teams, or practice solo against AI bots.',
            },
            {
              icon: Trophy,
              color: '#FFC857',
              title: 'Zero-Account Guest Play',
              desc: 'Jump straight into multiplayer with a unique server guest session — no email, password, or database required.',
            },
            {
              icon: Volume2,
              color: '#19D3AE',
              title: 'Crisp Audio & Smooth Motion',
              desc: 'Synthesized sound effects, ambient synth soundtrack, confetti celebrations, and reduced-motion accessibility.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md space-y-3"
              >
                <div
                  className="inline-flex rounded-2xl p-3"
                  style={{ backgroundColor: `${feat.color}20`, color: feat.color }}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-white">{feat.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
};
