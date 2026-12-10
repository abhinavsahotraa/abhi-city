import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { BoardTileConfig, CharacterDefinition, PlayerState } from '../../types/game';
import { CharacterAvatar } from '../../characters/CharacterAvatar';
import { getTileArtworkPath } from './propertyArtwork';

export interface PurchaseBannerData {
  id: number;
  tile: BoardTileConfig;
  buyer: PlayerState;
  price: number;
}

export const PropertyPurchaseAnimation: React.FC<{
  banner: PurchaseBannerData | null;
  characters: CharacterDefinition[];
}> = ({ banner, characters }) => {
  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.id}
          initial={{ opacity: 0, y: -18, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xs"
        >
          <div
            className="flex items-center gap-3 rounded-2xl border bg-[#101827]/95 p-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.7)] backdrop-blur-xl"
            style={{
              borderColor: banner.buyer.tokenColor,
              boxShadow: `0 0 28px ${banner.buyer.tokenColor}55, 0 12px 32px rgba(0,0,0,0.7)`,
            }}
          >
            <img
              src={getTileArtworkPath(banner.tile)}
              alt={banner.tile.name}
              className="w-14 h-11 rounded-xl object-cover border border-white/15 shrink-0"
            />
            <div className="min-w-0 flex-1 text-left">
              <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#19D3AE]">
                <Sparkles className="w-3 h-3" /> Property Acquired!
              </div>
              <div className="text-xs sm:text-sm font-black text-white truncate">{banner.tile.name}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <CharacterAvatar
                  characterId={banner.buyer.characterId}
                  characters={characters}
                  customization={banner.buyer.customization}
                  size={16}
                />
                <span className="truncate font-bold">{banner.buyer.displayName}</span>
                <span className="text-[#FFC857] font-black">• ${banner.price}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
