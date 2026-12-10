import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface MoneyChangeProps {
  amount: number;
  delta?: { id: number; delta: number } | null;
  reducedMotion?: boolean;
  className?: string;
}

export const MoneyChangeAnimation: React.FC<MoneyChangeProps> = ({
  amount,
  delta,
  reducedMotion = false,
  className = '',
}) => {
  const [displayAmount, setDisplayAmount] = useState(amount);
  const currentRef = useRef(amount);

  useEffect(() => {
    if (reducedMotion || currentRef.current === amount) {
      currentRef.current = amount;
      setDisplayAmount(amount);
      return;
    }

    const startVal = currentRef.current;
    const diff = amount - startVal;
    const duration = 420;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + diff * eased);
      currentRef.current = next;
      setDisplayAmount(next);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [amount, reducedMotion]);

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <span className="font-black text-[#FFC857] tabular-nums">${displayAmount.toLocaleString()}</span>
      <AnimatePresence>
        {delta && delta.delta !== 0 && (
          <motion.span
            key={delta.id}
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: -16, scale: 1 }}
            exit={{ opacity: 0, y: -28 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className={`pointer-events-none absolute -top-2 right-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-black shadow-lg ${
              delta.delta > 0
                ? 'bg-[#19D3AE] text-[#101827]'
                : 'bg-rose-500 text-white'
            }`}
          >
            {delta.delta > 0 ? `+$${delta.delta}` : `-$${Math.abs(delta.delta)}`}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
};
