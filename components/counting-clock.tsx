"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

function CountingDigit({ value, direction, reduced }: { value: string; direction: 1 | -1; reduced: boolean }) {
  return (
    <span className="counting-digit">
      {reduced ? (
        <span>{value}</span>
      ) : (
        <AnimatePresence initial={false}>
          <motion.span key={value} className="counting-glyph"
            initial={{ y: `${direction * 58}%`, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: `${-direction * 58}%`, opacity: 0 }}
            transition={{ duration: 0.34, ease: "easeInOut" }}>
            {value}
          </motion.span>
        </AnimatePresence>
      )}
    </span>
  );
}

export function CountingClock({ time, countsDown, fraction = "" }: { time: string; countsDown: boolean; fraction?: string }) {
  const [mounted, setMounted] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => setMounted(true), []);

  return (
    <div className="digits" data-long={time.length > 5} role="timer">
      <span className="sr-only" data-slot="timer-value">{time}{fraction}</span>
      <span className="counting-faces" aria-hidden="true">
        {Array.from(time, (char, index) => {
          const position = time.length - index;
          return char === ":"
            ? <span key={position} className="colon">:</span>
            : <CountingDigit key={position} value={char} direction={countsDown ? -1 : 1} reduced={!mounted || Boolean(reduced)} />;
        })}
        {fraction && <span className="fraction">{fraction}</span>}
      </span>
    </div>
  );
}
