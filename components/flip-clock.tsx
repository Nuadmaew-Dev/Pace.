"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const halfTurn = 0.1;

function FlipDigit({ value, reduced }: { value: string; reduced: boolean }) {
  return (
    <span className="flip-digit">
      {reduced ? (
        <span className="flip-static">{value}</span>
      ) : (
        <AnimatePresence initial={false}>
          <motion.span key={value} className="flip-glyph"
            initial={{ rotateX: 85, opacity: 0 }}
            animate={{ rotateX: 0, opacity: 1, transition: { duration: 0.14, delay: halfTurn, ease: "easeOut" } }}
            exit={{ rotateX: -85, opacity: 0, transition: { duration: halfTurn, ease: "easeIn" } }}>
            {value}
          </motion.span>
        </AnimatePresence>
      )}
    </span>
  );
}

export function FlipClock({ time, fraction = "" }: { time: string; fraction?: string }) {
  const [mounted, setMounted] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => setMounted(true), []);

  return (
    <div className="digits" data-long={time.length > 5} role="timer">
      <span className="sr-only" data-slot="timer-value">{time}{fraction}</span>
      <span className="flip-faces" aria-hidden="true">
        {Array.from(time, (char, index) => {
          const position = time.length - index;
          return char === ":"
            ? <span key={position} className="colon">:</span>
            : <FlipDigit key={position} value={char} reduced={!mounted || Boolean(reduced)} />;
        })}
        {fraction && <span className="fraction">{fraction}</span>}
      </span>
    </div>
  );
}
