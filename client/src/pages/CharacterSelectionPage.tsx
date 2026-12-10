import React, { useEffect, useState } from 'react';
import { Check, Palette, RotateCcw, Save } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CharacterAvatar } from '../characters/CharacterAvatar';
import { apiRequest } from '../services/api';
import { CharacterCustomization } from '../types/game';
import { audioEngine } from '../services/audio';

const COLOR_SWATCHES = [
  '#19D3AE',
  '#FFC857',
  '#8B5CF6',
  '#F43F5E',
  '#38BDF8',
  '#22C55E',
  '#FB923C',
  '#EC4899',
  '#E2E8F0',
  '#D96B43',
];

export const CharacterSelectionPage: React.FC = () => {
  const {
    user,
    profile,
    characters,
    guestName,
    guestCharId,
    guestCustomization,
    setGuestIdentity,
    refreshProfile,
    showToast,
  } = useApp();

  const [selectedId, setSelectedId] = useState(profile?.selectedCharacterId || guestCharId || 'char_01_peace_hippie');
  const [nickname, setNickname] = useState(profile?.nickname || guestName || 'TycoonPlayer');
  const [custom, setCustom] = useState<CharacterCustomization>(
    profile?.customization || guestCustomization || { tokenRingColor: '#19D3AE' }
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setSelectedId(profile.selectedCharacterId);
      setNickname(profile.nickname);
      setCustom(profile.customization);
    }
  }, [profile]);

  const activeDef = characters.find((c) => c.id === selectedId) || characters[0];

  const handleSelectCharacter = (id: string) => {
    audioEngine.playSfx('click');
    setSelectedId(id);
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

  const handleSave = async () => {
    setSaving(true);
    audioEngine.playSfx('buy');
    try {
      const cleanName = nickname.trim().slice(0, 24) || 'Tycoon';
      if (user) {
        await apiRequest('/profile', {
          method: 'PUT',
          body: JSON.stringify({
            nickname: cleanName,
            selectedCharacterId: selectedId,
            customization: custom,
          }),
        });
        await refreshProfile();
      } else {
        setGuestIdentity(cleanName, selectedId, custom);
      }
      showToast('Character & style saved!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Could not save character.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-black text-white">Character Studio</h1>
          <p className="text-sm text-slate-400 mt-1">
            Choose your cartoon tycoon and customize hat, hair, accessory, and token ring colors.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Character Gallery */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {characters.map((ch) => {
              const isSelected = ch.id === selectedId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleSelectCharacter(ch.id)}
                  className={`relative flex flex-col items-center rounded-3xl border p-4 text-center transition-all ${
                    isSelected
                      ? 'border-[#19D3AE] bg-[#19D3AE]/15 shadow-[0_0_26px_rgba(25,211,174,0.22)] -translate-y-0.5'
                      : 'border-white/10 bg-[#17223B]/60 hover:border-white/25 hover:bg-[#17223B]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#19D3AE] text-[#101827]">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                  <CharacterAvatar
                    characterId={ch.id}
                    characters={characters}
                    customization={isSelected ? custom : undefined}
                    size={96}
                  />
                  <div className="mt-3 font-display text-sm font-black text-white">{ch.displayName}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{ch.tagline}</div>
                </button>
              );
            })}
          </div>

          {/* Right: Large Preview & Selective Color Customizer */}
          <div className="lg:col-span-5 rounded-3xl border border-white/15 bg-gradient-to-b from-[#17223B] to-[#0E1525] p-6 shadow-2xl space-y-5 sticky top-24">
            {activeDef && (
              <>
                <div className="flex flex-col items-center text-center space-y-3">
                  <CharacterAvatar
                    characterId={activeDef.id}
                    characters={characters}
                    customization={custom}
                    size={168}
                  />
                  <div>
                    <h2 className="font-display text-2xl font-black text-white">{activeDef.displayName}</h2>
                    <p className="text-xs text-slate-300 mt-1">{activeDef.tagline}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Display Nickname
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-[#19D3AE]"
                  />
                </div>

                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#101827]/70 p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFC857]">
                      <Palette className="w-4 h-4" /> Layer Color Controls
                    </span>
                    <button
                      type="button"
                      onClick={resetColors}
                      className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>

                  {/* Token Ring Color */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold text-slate-300">
                      <span>Board Token Ring</span>
                      <span className="font-mono text-[11px]">{custom.tokenRingColor}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={`ring-${hex}`}
                          type="button"
                          onClick={() => setCustom((c) => ({ ...c, tokenRingColor: hex }))}
                          className={`w-7 h-7 rounded-full border-2 transition ${
                            custom.tokenRingColor === hex ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {activeDef.customizableRegions.hat && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-300">
                        <span>{activeDef.customizableRegions.hat.label}</span>
                        <input
                          type="color"
                          value={custom.hatColor || activeDef.defaultHatColor}
                          onChange={(e) => setCustom((c) => ({ ...c, hatColor: e.target.value }))}
                          className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>
                    </div>
                  )}

                  {activeDef.customizableRegions.hair && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-300">
                        <span>{activeDef.customizableRegions.hair.label}</span>
                        <input
                          type="color"
                          value={custom.hairColor || activeDef.defaultHairColor}
                          onChange={(e) => setCustom((c) => ({ ...c, hairColor: e.target.value }))}
                          className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>
                    </div>
                  )}

                  {activeDef.customizableRegions.accent && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-slate-300">
                        <span>{activeDef.customizableRegions.accent.label}</span>
                        <input
                          type="color"
                          value={custom.accessoryColor || activeDef.defaultAccentColor}
                          onChange={(e) => setCustom((c) => ({ ...c, accessoryColor: e.target.value }))}
                          className="w-7 h-5 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#19D3AE] to-[#10B981] py-3.5 text-sm font-black text-[#101827] shadow-lg hover:brightness-110 transition"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Character & Style'}
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
