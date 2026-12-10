import React from 'react';
import { motion } from 'framer-motion';

interface DieProps {
  value: number;
  rolling: boolean;
  accent?: string;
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

const SingleDie: React.FC<DieProps> = ({ value, rolling }) => {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  return (
    <motion.div
      animate={
        rolling
          ? { rotate: [0, 90, 180, 270, 360], scale: [1, 1.15, 0.95, 1.1, 1] }
          : { rotate: 0, scale: 1 }
      }
      transition={{ duration: rolling ? 0.45 : 0.25, repeat: rolling ? Infinity : 0 }}
      className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-white to-slate-200 shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_-3px_0_rgba(15,23,42,0.18)] border border-white/80"
    >
      {pips.map(([x, y], i) => (
        <span
          key={i}
          className={`absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 ${
            value === 1 ? 'bg-rose-500 w-3 h-3' : 'bg-[#101827]'
          }`}
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      ))}
    </motion.div>
  );
};

export const DiceRoller: React.FC<{
  dice: [number, number] | null;
  rolling: boolean;
}> = ({ dice, rolling }) => {
  const d1 = dice?.[0] ?? 6;
  const d2 = dice?.[1] ?? 1;
  const isDoubles = dice && d1 === d2;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-3">
        <SingleDie value={d1} rolling={rolling} />
        <SingleDie value={d2} rolling={rolling} />
      </div>
      {dice && !rolling && (
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <span className="text-slate-300">Total: {d1 + d2}</span>
          {isDoubles && (
            <span className="rounded-full bg-[#FFC857]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#FFC857] border border-[#FFC857]/40">
              DOUBLES!
            </span>
          )}
        </div>
      )}
    </div>
  );
};
