"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect } from "react";
import { formatTime } from "@/lib/timing";

export function CountingDuration({ milliseconds }: { milliseconds: number }) {
  const reduced = useReducedMotion();
  const count = useMotionValue(milliseconds);
  const display = useTransform(count, (value) => formatTime(Math.round(value / 1000) * 1000));

  useEffect(() => {
    if (reduced) {
      count.set(milliseconds);
      return;
    }
    const animation = animate(count, milliseconds, { duration: 0.4, ease: "easeOut" });
    return () => animation.stop();
  }, [count, milliseconds, reduced]);

  return (
    <>
      <span className="sr-only">{formatTime(milliseconds)}</span>
      <motion.span aria-hidden="true">{display}</motion.span>
    </>
  );
}
