import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, MapPin } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { getCountryFlag } from '../components/CityDoodles';
import { audioEngine } from '../services/audio';

export const MapSelectionPage: React.FC = () => {
  const { maps } = useApp();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState<string>('mr_worldwide');

  const activeMap = maps.find((m) => m.id === selectedId) || maps[0];

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-black text-white">Select Your City Board</h1>
            <p className="text-sm text-slate-400 mt-1">
              4 unique international boards with distinct visuals, currencies, and fixed property economies.
            </p>
          </div>
          {activeMap && (
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                navigate(`/create-room?map=${activeMap.id}`);
              }}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] px-6 py-3 text-sm font-black text-[#101827] shadow-lg hover:brightness-110 transition"
            >
              Host on {activeMap.name} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {maps.map((m) => {
            const isSelected = m.id === (activeMap?.id || selectedId);
            const cities = m.tiles.filter((t) => t.type === 'property');
            const countries = Array.from(new Set(cities.map((c) => c.countryCode).filter(Boolean)));
            return (
              <div
                key={m.id}
                onClick={() => {
                  audioEngine.playSfx('click');
                  setSelectedId(m.id);
                }}
                className={`cursor-pointer rounded-3xl border p-6 transition-all space-y-4 ${
                  isSelected
                    ? 'border-[#19D3AE] bg-[#17223B] shadow-[0_0_32px_rgba(25,211,174,0.2)]'
                    : 'border-white/10 bg-[#17223B]/50 hover:border-white/25'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: m.accentColor }} />
                      <h2 className="font-display text-2xl font-black text-white">{m.name}</h2>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{m.subtitle}</p>
                  </div>
                  {isSelected && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#19D3AE] text-[#101827]">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  )}
                </div>

                {/* Theme Preview Strip */}
                <div
                  className="rounded-2xl border border-white/10 p-4 flex items-center justify-between"
                  style={{ background: m.boardCenterBg }}
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Board Stats</div>
                    <div className="text-sm font-extrabold text-white">
                      {m.tiles.length} Tiles • {cities.length} Cities • Start ${m.startingMoney}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end max-w-[140px]">
                    {countries.map((cc) => (
                      <span key={cc} className="text-lg" title={cc}>
                        {getCountryFlag(cc)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Highlighted Cities */}
                <div className="flex flex-wrap gap-1.5">
                  {cities.slice(0, 10).map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/25 px-2 py-1 text-[11px] font-semibold text-slate-200"
                    >
                      <MapPin className="w-3 h-3" style={{ color: c.groupColor }} />
                      {c.name} <span className="text-slate-400">${c.price}</span>
                    </span>
                  ))}
                  {cities.length > 10 && (
                    <span className="rounded-lg bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-400">
                      +{cities.length - 10} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
