import React from 'react';
import { Accessibility, Music, Volume2, VolumeX } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { audioEngine } from '../services/audio';

export const SettingsPage: React.FC = () => {
  const { soundPrefs, updateSoundPrefs, showToast } = useApp();

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-black text-white">Audio & Visual Settings</h1>
          <p className="text-sm text-slate-400 mt-1">Customize sound effects, music levels, and accessibility.</p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#17223B]/80 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {soundPrefs.isMuted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-[#19D3AE]" />}
              <div>
                <div className="text-sm font-bold text-white">Master Mute</div>
                <div className="text-xs text-slate-400">Silence all game music and sound effects</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={soundPrefs.isMuted}
              onChange={(e) => void updateSoundPrefs({ isMuted: e.target.checked })}
              className="h-5 w-5 accent-[#19D3AE]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-bold">
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[#8B5CF6]" /> Music Volume
              </span>
              <span className="text-[#8B5CF6]">{soundPrefs.musicVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={soundPrefs.musicVolume}
              onChange={(e) => void updateSoundPrefs({ musicVolume: Number(e.target.value) })}
              className="w-full accent-[#8B5CF6]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm font-bold">
              <span className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#19D3AE]" /> Sound Effects Volume
              </span>
              <span className="text-[#19D3AE]">{soundPrefs.sfxVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={soundPrefs.sfxVolume}
              onChange={(e) => void updateSoundPrefs({ sfxVolume: Number(e.target.value) })}
              className="w-full accent-[#19D3AE]"
            />
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-5">
            <div className="flex items-center gap-3">
              <Accessibility className="w-5 h-5 text-[#FFC857]" />
              <div>
                <div className="text-sm font-bold text-white">Reduced Motion</div>
                <div className="text-xs text-slate-400">Minimize dice & board spring animations</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={soundPrefs.reducedMotion}
              onChange={(e) => void updateSoundPrefs({ reducedMotion: e.target.checked })}
              className="h-5 w-5 accent-[#FFC857]"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playSfx('diceRoll');
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold hover:bg-white/10"
            >
              Test Dice SFX
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playSfx('buy');
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold hover:bg-white/10"
            >
              Test Purchase SFX
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.unlock();
                audioEngine.playSfx('win');
                showToast('Preferences saved!', 'success');
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold hover:bg-white/10"
            >
              Test Victory SFX
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
