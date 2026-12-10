import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, Sparkles, X } from 'lucide-react';
import { CardEvent } from '../../types/game';

export const CardEventOverlay: React.FC<{
  card: CardEvent | null;
  onDismiss: () => void;
}> = ({ card, onDismiss }) => {
  return (
    <AnimatePresence>
      {card && (
        <motion.div
          initial={{ opacity: 0, rotateY: 75, scale: 0.88 }}
          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto absolute bottom-12 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-xs"
        >
          <div
            className={`rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl ${
              card.deck === 'treasure'
                ? 'border-[#FFC857]/60 bg-gradient-to-br from-[#2B2214]/95 to-[#101827]/95'
                : 'border-[#8B5CF6]/60 bg-gradient-to-br from-[#241840]/95 to-[#101827]/95'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {card.deck === 'treasure' ? (
                  <Gift className="w-4 h-4 text-[#FFC857]" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#8B5CF6]" />
                )}
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FFC857]">
                  {card.deck} Card
                </span>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-lg bg-white/10 p-1 text-slate-300 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="mt-1.5 font-display text-sm font-black text-white">{card.title}</div>
            <p className="text-xs text-slate-200 mt-0.5 leading-snug">{card.description}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
