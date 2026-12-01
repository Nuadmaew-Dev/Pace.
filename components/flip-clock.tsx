"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const halfTurn = 0.16;

function FlipDigit({ value, reduced }: { value: string; reduced: boolean }) {
  return (
    <span className="flip-digit">
      {reduced ? (
        <span className="flip-static">{value}</span>
      ) : (
        <>
          <AnimatePresence initial={false}>
            <motion.span key={value} className="flip-half flip-upper" style={{ zIndex: 0 }}
              exit={{ rotateX: -90, zIndex: 1 }}
              transition={{ rotateX: { duration: halfTurn, ease: "easeIn" }, zIndex: { duration: 0 } }}>
              <span>{value}</span>
            </motion.span>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            <motion.span key={value} className="flip-half flip-lower"
              initial={{ rotateX: 90 }}
              animate={{ rotateX: 0, transition: { duration: halfTurn, delay: halfTurn, ease: "easeOut" } }}
              exit={{ opacity: 0, transition: { duration: 0, delay: halfTurn * 2 } }}>
              <span>{value}</span>
            </motion.span>
          </AnimatePresence>
        </>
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
