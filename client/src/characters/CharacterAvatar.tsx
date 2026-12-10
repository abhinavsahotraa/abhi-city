import React, { useEffect, useState } from 'react';
import { CharacterCustomization, CharacterDefinition } from '../types/game';

interface Props {
  characterId: string;
  characters?: CharacterDefinition[];
  customization?: Partial<CharacterCustomization>;
  size?: number | 'full';
  className?: string;
  showRing?: boolean;
}

const recolorCache = new Map<string, string>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}

function inHueRange(h: number, range: [number, number]): boolean {
  const [a, b] = range;
  if (a <= b) return h >= a && h <= b;
  return h >= a || h <= b;
}

function isLikelySkinTone(r: number, g: number, b: number, h: number, s: number, l: number): boolean {
  // Skin tones in this illustration pack sit around warm peach/tan: hue 14..38, moderate saturation, medium-high lightness
  return h >= 12 && h <= 38 && s >= 0.18 && s <= 0.65 && l >= 0.52 && l <= 0.88 && r > g && g > b;
}

export const CharacterAvatar: React.FC<Props> = ({
  characterId,
  characters,
  customization,
  size = 64,
  className = '',
  showRing = true,
}) => {
  const def = characters?.find((c) => c.id === characterId);
  const src = def?.assetPath || `/assets/characters/${characterId}.png`;
  const [renderedSrc, setRenderedSrc] = useState<string>(src);

  const hatColor = customization?.hatColor;
  const hairColor = customization?.hairColor;
  const accessoryColor = customization?.accessoryColor;
  const ringColor = customization?.tokenRingColor || '#19D3AE';

  const hasCustomOverrides = Boolean(
    def &&
      ((hatColor && hatColor.toLowerCase() !== def.defaultHatColor.toLowerCase()) ||
        (hairColor && hairColor.toLowerCase() !== def.defaultHairColor.toLowerCase()) ||
        (accessoryColor && accessoryColor.toLowerCase() !== def.defaultAccentColor.toLowerCase()))
  );

  useEffect(() => {
    if (!hasCustomOverrides || !def) {
      setRenderedSrc(src);
      return;
    }

    const cacheKey = `${characterId}|${hatColor || ''}|${hairColor || ''}|${accessoryColor || ''}`;
    const cached = recolorCache.get(cacheKey);
    if (cached) {
      setRenderedSrc(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      const hatTarget = hatColor ? rgbToHsl(...hexToRgb(hatColor)) : null;
      const hairTarget = hairColor ? rgbToHsl(...hexToRgb(hairColor)) : null;
      const accTarget = accessoryColor ? rgbToHsl(...hexToRgb(accessoryColor)) : null;

      const hatDef = def.customizableRegions?.hat;
      const hairDef = def.customizableRegions?.hair;
      const accDef = def.customizableRegions?.accent;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 30) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const [h, s, l] = rgbToHsl(r, g, b);

        // Preserve black ink outlines & bright white highlights (eyes/teeth/smoke)
        if (l < 0.11 || (l > 0.91 && s < 0.18)) continue;

        let targetHsl: [number, number, number] | null = null;

        if (hatTarget && hatColor?.toLowerCase() !== def.defaultHatColor.toLowerCase() && hatDef) {
          // For tan/brown hats, restrict to upper half of portrait so skin below is untouched
          const py = Math.floor(i / 4 / canvas.width) / canvas.height;
          const isSkinConflict = isLikelySkinTone(r, g, b, h, s, l);
          if (inHueRange(h, hatDef.hueRange) && s > 0.14 && (!isSkinConflict || py < 0.44)) {
            targetHsl = [hatTarget[0], Math.max(0.25, hatTarget[1]), Math.min(0.78, Math.max(0.24, l * 0.65 + hatTarget[2] * 0.35))];
          }
        }

        if (!targetHsl && accTarget && accessoryColor?.toLowerCase() !== def.defaultAccentColor.toLowerCase() && accDef) {
          if (inHueRange(h, accDef.hueRange) && s > 0.15 && !isLikelySkinTone(r, g, b, h, s, l)) {
            targetHsl = [accTarget[0], Math.max(0.25, accTarget[1]), Math.min(0.78, Math.max(0.24, l * 0.65 + accTarget[2] * 0.35))];
          }
        }

        if (!targetHsl && hairTarget && hairColor?.toLowerCase() !== def.defaultHairColor.toLowerCase() && hairDef) {
          if (hairDef.isDarkHair) {
            // Very dark hair (not pure black outline) -> subtle tint
            if (l >= 0.11 && l <= 0.24 && s < 0.25) {
              targetHsl = [hairTarget[0], Math.min(0.65, hairTarget[1]), Math.min(0.55, Math.max(0.2, hairTarget[2] * 0.7))];
            }
          } else {
            const sampleHsl = rgbToHsl(...hexToRgb(hairDef.sampleHex));
            const hueDist = Math.min(Math.abs(h - sampleHsl[0]), 360 - Math.abs(h - sampleHsl[0]));
            if (hueDist < 35 && s > 0.15 && !isLikelySkinTone(r, g, b, h, s, l)) {
              targetHsl = [hairTarget[0], Math.max(0.22, hairTarget[1]), Math.min(0.75, Math.max(0.25, l * 0.65 + hairTarget[2] * 0.35))];
            }
          }
        }

        if (targetHsl) {
          const [nr, ng, nb] = hslToRgb(targetHsl[0], targetHsl[1], targetHsl[2]);
          data[i] = nr;
          data[i + 1] = ng;
          data[i + 2] = nb;
        }
      }

      ctx.putImageData(imgData, 0, 0);
      const url = canvas.toDataURL('image/png');
      recolorCache.set(cacheKey, url);
      if (!cancelled) setRenderedSrc(url);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [characterId, src, hatColor, hairColor, accessoryColor, hasCustomOverrides, def]);

  const ringWidth = size === 'full' ? '1.5px' : size <= 20 ? '1.5px' : '2.5px';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 aspect-square select-none ${className}`}
      style={{
        width: size === 'full' ? '100%' : size,
        height: size === 'full' ? '100%' : size,
        background: showRing ? `radial-gradient(circle, rgba(16,24,39,0.92) 55%, ${ringColor}33 100%)` : 'transparent',
        boxShadow: showRing ? `0 0 0 ${ringWidth} ${ringColor}, 0 4px 10px rgba(0,0,0,0.45)` : undefined,
      }}
    >
      <img
        src={renderedSrc}
        alt={def?.displayName || characterId}
        className="w-[88%] h-[88%] object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] pointer-events-none"
        draggable={false}
      />
    </div>
  );
};
