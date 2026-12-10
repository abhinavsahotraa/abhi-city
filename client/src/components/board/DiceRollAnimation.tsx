import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type DiceAnimPhase = 'idle' | 'initial' | 'spinning' | 'settling' | 'settled';

interface DieProps {
  value: number;
  phase: DiceAnimPhase;
  delay?: number;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const SingleDie3D: React.FC<DieProps> = ({ value, phase, delay = 0 }) => {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];

  const getAnimate = () => {
    if (phase === 'initial') {
      return { rotateX: 45, rotateY: -45, rotateZ: -20, scale: 0.9, y: 6 };
    }
    if (phase === 'spinning') {
      return {
        rotateX: [0, 360, 720],
        rotateY: [0, -360, -720],
        rotateZ: [0, 180, 360],
        y: [0, -16, 4, -12, 0],
        scale: [1, 1.18, 0.96, 1.14, 1],
      };
    }
    if (phase === 'settling') {
      return {
        rotateX: [18, 0],
        rotateY: [-14, 0],
        rotateZ: [8, 0],
        y: [-6, 0],
        scale: [1.1, 0.97, 1],
      };
    }
    return { rotateX: 0, rotateY: 0, rotateZ: 0, y: 0, scale: 1 };
  };

  const getTransition = () => {
    if (phase === 'initial') return { duration: 0.18, ease: 'easeOut' as const };
    if (phase === 'spinning') {
      return { duration: 0.95, repeat: Infinity, ease: 'linear' as const, delay };
    }
    if (phase === 'settling') return { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const };
    return { duration: 0.2 };
  };

  const isAnimating = phase === 'initial' || phase === 'spinning';

  return (
    <div style={{ perspective: '520px' }} className="relative">
      {/* Ground shadow */}
      <motion.div
        animate={
          phase === 'spinning'
            ? { scale: [0.85, 0.65, 0.9], opacity: [0.45, 0.25, 0.45] }
            : { scale: 1, opacity: 0.45 }
        }
        transition={{ duration: 0.45, repeat: phase === 'spinning' ? Infinity : 0 }}
        className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-10 h-2.5 rounded-full bg-black/70 blur-[3px]"
      />
      <motion.div
        animate={getAnimate()}
        transition={getTransition()}
        style={{ transformStyle: 'preserve-3d' }}
        className={`relative w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-white via-slate-50 to-slate-200 border border-white shadow-[0_12px_26px_rgba(0,0,0,0.55),inset_0_-4px_0_rgba(15,23,42,0.22)] ${
          isAnimating ? 'ring-2 ring-[#19D3AE]/60' : ''
        }`}
      >
        {/* Subtle top highlight */}
        <div className="absolute inset-x-1.5 top-1 h-2 rounded-full bg-white/70 pointer-events-none" />
        {pips.map(([x, y], i) => (
          <span
            key={i}
            className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 transition-opacity ${
              isAnimating ? 'opacity-35' : 'opacity-100'
            } ${value === 1 ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 bg-rose-500 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]' : 'w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[#101827]'}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export const DiceRollAnimation: React.FC<{
  dice: [number, number] | null;
  phase: DiceAnimPhase;
  rollerName?: string;
}> = ({ dice, phase, rollerName }) => {
  const d1 = dice?.[0] ?? 6;
  const d2 = dice?.[1] ?? 1;
  const isDoubles = Boolean(dice && d1 === d2);
  const showResult = Boolean(dice && (phase === 'settling' || phase === 'settled' || phase === 'idle'));

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-center gap-4 sm:gap-5">
        <SingleDie3D value={d1} phase={phase} delay={0} />
        <SingleDie3D value={d2} phase={phase} delay={0.07} />
      </div>

      <AnimatePresence mode="wait">
        {showResult && dice && (
          <motion.div
            key={`${d1}-${d2}-${rollerName || ''}`}
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1 backdrop-blur-md"
          >
            <span className="text-[11px] sm:text-xs font-extrabold text-white">
              {rollerName ? `${rollerName} rolled ${d1 + d2}!` : `Total: ${d1 + d2}`}
            </span>
            {isDoubles && (
              <span className="rounded-full bg-[#FFC857] px-2 py-0.5 text-[10px] font-black text-[#101827] shadow-[0_0_12px_rgba(255,200,87,0.6)]">
                DOUBLES!
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
