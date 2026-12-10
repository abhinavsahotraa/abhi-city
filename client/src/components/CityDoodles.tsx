import React from 'react';
import { motion } from 'framer-motion';

export function getCountryFlag(countryCode?: string): string {
  if (!countryCode || countryCode.length !== 2) return '';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export const AbhiCityLogo: React.FC<{ compact?: boolean; animated?: boolean }> = ({
  compact = false,
  animated = true,
}) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <motion.div
        animate={animated ? { rotate: [0, -3, 3, 0], y: [0, -2, 0] } : undefined}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#19D3AE] via-[#8B5CF6] to-[#FFC857] p-[2px] shadow-[0_0_20px_rgba(25,211,174,0.35)]"
      >
        <div className="w-full h-full rounded-[10px] bg-[#101827] flex items-center justify-center">
          <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none">
            <rect x="4" y="16" width="7" height="16" rx="1.5" fill="#19D3AE" />
            <rect x="13" y="8" width="9" height="24" rx="1.5" fill="#8B5CF6" />
            <rect x="24" y="12" width="8" height="20" rx="1.5" fill="#FFC857" />
            <circle cx="17.5" cy="14" r="1.5" fill="#FFFFFF" />
            <circle cx="17.5" cy="20" r="1.5" fill="#FFFFFF" />
            <path d="M17.5 3L20 7H15L17.5 3Z" fill="#FFC857" />
          </svg>
        </div>
      </motion.div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display font-black tracking-tight text-xl sm:text-2xl bg-gradient-to-r from-white via-[#19D3AE] to-[#FFC857] bg-clip-text text-transparent">
            ABHI CITY
          </div>
          <div className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase mt-0.5">
            Rule The City
          </div>
        </div>
      )}
    </div>
  );
};

export const FloatingCityDoodles: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 opacity-20" aria-hidden="true">
      {/* Floating skyline top-right */}
      <svg className="absolute -top-8 right-6 w-64 h-64 text-[#19D3AE]" viewBox="0 0 200 200" fill="none">
        <path d="M20 150V90H50V150M55 150V55H95V150M100 150V75H135V150M140 150V105H175V150" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
        <circle cx="155" cy="40" r="12" stroke="#FFC857" strokeWidth="2" strokeDasharray="3 3" />
      </svg>

      {/* Airplane & clouds bottom-left */}
      <svg className="absolute bottom-8 left-4 w-56 h-56 text-[#8B5CF6]" viewBox="0 0 200 200" fill="none">
        <path d="M30 120C42 108 65 108 75 120C88 115 105 122 105 135H25C20 130 22 123 30 120Z" stroke="currentColor" strokeWidth="2" />
        <path d="M120 70L170 50L148 92L138 78L120 70Z" stroke="#FFC857" strokeWidth="2" strokeLinejoin="round" />
        <path d="M40 50L44 58L52 60L44 63L40 71L36 63L28 60L36 58L40 50Z" stroke="#19D3AE" strokeWidth="1.5" />
      </svg>
    </div>
  );
};
