"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Display } from "@/lib/device-preferences";

function CountingDigit({ value, direction, animation }: { value: string; direction: 1 | -1; animation: Display["animation"] }) {
  const flip = animation === "flip";
  return (
    <span className="counting-digit">
      {animation === "none" ? (
        <span>{value}</span>
      ) : (
        <AnimatePresence initial={false} key={animation}>
          <motion.span key={value} className="counting-glyph"
            initial={flip ? { rotateX: direction * 80, opacity: 0 } : { y: `${direction * 58}%`, opacity: 0 }}
            animate={flip ? { rotateX: 0, opacity: 1 } : { y: 0, opacity: 1 }}
            exit={flip ? { rotateX: -direction * 80, opacity: 0 } : { y: `${-direction * 58}%`, opacity: 0 }}
            transition={{ duration: 0.34, ease: "easeInOut" }}>
            {value}
          </motion.span>
        </AnimatePresence>
      )}
    </span>
  );
}

export function CountingClock({ time, countsDown, fraction = "", prefix = "", animation = "scroll" }: {
  time: string; countsDown: boolean; fraction?: string; prefix?: string; animation?: Display["animation"];
}) {
  const [mounted, setMounted] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => setMounted(true), []);

  return (
    <div className="digits" data-long={time.length > 5 || Boolean(prefix)} role="timer">
      <span className="sr-only" data-slot="timer-value">{prefix}{time}{fraction}</span>
      <span className="counting-faces" aria-hidden="true">
        {prefix && <span className="clock-prefix">{prefix}</span>}
        {Array.from(time, (char, index) => {
          const position = time.length - index;
          return char === ":"
            ? <span key={position} className="colon">:</span>
            : <CountingDigit key={position} value={char} direction={countsDown ? -1 : 1} animation={!mounted || reduced ? "none" : animation} />;
        })}
        {fraction && <span className="fraction">{fraction}</span>}
      </span>
    </div>
  );
}
