import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Palette, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AbhiCityLogo } from '../components/CityDoodles';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { CharacterCustomization } from '../types/game';
import { audioEngine } from '../services/audio';

const RING_SWATCHES = ['#19D3AE', '#FFC857', '#8B5CF6', '#F43F5E', '#38BDF8', '#22C55E', '#FB923C', '#EC4899'];

export const GuestEntryPage: React.FC = () => {
  const { characters, guestSession, guestName, guestCharId, guestCustomization, saveGuestIdentity, showToast } =
    useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nextPath = params.get('next') || '/dashboard';

  const [nickname, setNickname] = useState(guestName);
  const [selectedCharId, setSelectedCharId] = useState(guestCharId);
  const [custom, setCustom] = useState<CharacterCustomization>(guestCustomization);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (guestSession) {
      setNickname(guestSession.nickname);
      setSelectedCharId(guestSession.characterId);
      setCustom(guestSession.customization);
    }
  }, [guestSession]);

  const activeDef = characters.find((c) => c.id === selectedCharId) || characters[0];

  const handleSelectChar = (id: string) => {
    audioEngine.playSfx('click');
    setSelectedCharId(id);
    const def = characters.find((c) => c.id === id);
    if (def) {
      setCustom((prev) => ({
        hatColor: def.defaultHatColor,
        hairColor: def.defaultHairColor,
        clothingColor: def.defaultOutfitColor,
        accessoryColor: def.defaultAccentColor,
        tokenRingColor: prev.tokenRingColor || '#19D3AE',
      }));
    }
  };

  const resetColors = () => {
    if (!activeDef) return;
    audioEngine.playSfx('click');
    setCustom({
      hatColor: activeDef.defaultHatColor,
      hairColor: activeDef.defaultHairColor,
      clothingColor: activeDef.defaultOutfitColor,
      accessoryColor: activeDef.defaultAccentColor,
      tokenRingColor: '#19D3AE',
    });
  };

  const handleEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      showToast('Please enter a nickname (at least 2 characters).', 'error');
      return;
    }
    audioEngine.unlock();
    audioEngine.playSfx('buy');
    setSubmitting(true);
    const saved = await saveGuestIdentity(trimmed, selectedCharId, custom, true);
    setSubmitting(false);
    if (saved) {
      showToast(`Entered as ${saved.nickname}!`, 'success');
      navigate(nextPath);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white py-8 px-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back Home
          </Link>
          <AbhiCityLogo compact />
        </div>

        <form
          onSubmit={handleEnter}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-3xl border border-white/15 bg-[#17223B]/80 p-5 sm:p-8 shadow-2xl backdrop-blur-xl"
        >
          {/* Left: Nickname + Character Grid */}
          <div className="lg:col-span-7 min-w-0 space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#19D3AE]/15 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#19D3AE] border border-[#19D3AE]/30">
                <Sparkles className="w-3.5 h-3.5" /> Free Guest Entry • No Sign-Up Required
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-white mt-2">
                Set Up Your Guest Player
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Pick a nickname, choose your cartoon character, customize colors, and jump straight into multiplayer.
              </p>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
                Player Nickname (2–24 characters)
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Enter your nickname..."
                className="w-full rounded-2xl border border-white/15 bg-[#101827] px-4 py-3 text-base font-bold text-white outline-none focus:border-[#19D3AE]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                Choose Your Character
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {characters.map((ch) => {
                  const selected = ch.id === selectedCharId;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleSelectChar(ch.id)}
                      className={`relative flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                        selected
                          ? 'border-[#19D3AE] bg-[#19D3AE]/15 shadow-[0_0_20px_rgba(25,211,174,0.2)]'
                          : 'border-white/10 bg-[#101827]/70 hover:border-white/25'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#19D3AE] text-[#101827]">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <CharacterAvatar
                        characterId={ch.id}
                        characters={characters}
                        customization={selected ? custom : undefined}
                        size={60}
                      />
                      <span className="mt-1.5 text-[11px] font-bold text-white truncate w-full">{ch.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Preview + Color Customizer + Submit */}
          <div className="lg:col-span-5 min-w-0 flex flex-col justify-between rounded-3xl border border-white/10 bg-[#101827]/85 p-5 space-y-5">
            {activeDef && (
              <>
                <div className="flex flex-col items-center text-center space-y-2.5">
                  <CharacterAvatar
                    characterId={activeDef.id}
                    characters={characters}
                    customization={custom}
                    size={136}
                  />
                  <div>
                    <div className="font-display text-xl font-black text-white">{nickname.trim() || 'GuestTycoon'}</div>
                    <div className="text-xs font-semibold text-[#FFC857]">{activeDef.displayName}</div>
                    {guestSession?.guestId && (
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">ID: {guestSession.guestId}</div>
                    )}
                  </div>
                </div>

                <div className="space-y-3.5 rounded-2xl border border-white/10 bg-[#17223B]/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFC857]">
                      <Palette className="w-3.5 h-3.5" /> Color Customization
                    </span>
                    <button
                      type="button"
                      onClick={resetColors}
                      className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-300">Board Token Ring</div>
                    <div className="flex flex-wrap gap-2">
                      {RING_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setCustom((c) => ({ ...c, tokenRingColor: hex }))}
                          className={`w-6 h-6 rounded-full border-2 transition ${
                            custom.tokenRingColor === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {activeDef.customizableRegions.hat && (
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                      <span>{activeDef.customizableRegions.hat.label}</span>
                      <input
                        type="color"
                        value={custom.hatColor || activeDef.defaultHatColor}
                        onChange={(e) => setCustom((c) => ({ ...c, hatColor: e.target.value }))}
                        className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                      />
                    </div>
                  )}

                  {activeDef.customizableRegions.hair && (
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                      <span>{activeDef.customizableRegions.hair.label}</span>
                      <input
                        type="color"
                        value={custom.hairColor || activeDef.defaultHairColor}
                        onChange={(e) => setCustom((c) => ({ ...c, hairColor: e.target.value }))}
                        className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                      />
                    </div>
                  )}

                  {activeDef.customizableRegions.accent && (
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                      <span>{activeDef.customizableRegions.accent.label}</span>
                      <input
                        type="color"
                        value={custom.accessoryColor || activeDef.defaultAccentColor}
                        onChange={(e) => setCustom((c) => ({ ...c, accessoryColor: e.target.value }))}
                        className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-4 text-base font-black text-[#101827] shadow-[0_0_26px_rgba(25,211,174,0.35)] hover:brightness-110 disabled:opacity-50 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {submitting ? 'Entering...' : 'PLAY AS GUEST'}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
