"use client";

import { motion } from "framer-motion";

interface SymbolProps {
  play: boolean;
  reducedMotion: boolean;
}

const drawTransition = (reducedMotion: boolean) =>
  reducedMotion
    ? { duration: 0 }
    : { duration: 0.9, ease: [0, 0, 0.2, 1] as const };

/** Copper sunrise icon matching WakaTime-Preview.html */
export function SunriseSymbol({ play, reducedMotion }: SymbolProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="w-full h-full block overflow-visible select-none"
    >
      <circle
        cx="32"
        cy="31"
        r="28"
        stroke="var(--wk-halo)"
        fill="none"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <path fill="var(--wk-tint)" d="M12 41a20 20 0 0 1 40 0z" />
      <motion.path
        pathLength={1}
        d="M6 41h52M16 41a16 16 0 1 1 32 0M32 9v9M12 17l6 7m34-7-6 7M14 47h36M24 53h16"
        fill="none"
        stroke="var(--wk-orange)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.1"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={play ? { pathLength: 1 } : undefined}
        transition={drawTransition(reducedMotion)}
      />
    </svg>
  );
}

/** Copper flame icon matching WakaTime-Preview.html */
export function FlameSymbol({ play, reducedMotion }: SymbolProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="w-full h-full block overflow-visible select-none"
    >
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke="var(--wk-halo)"
        fill="none"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <path fill="var(--wk-tint)" d="M33 8C39 31 9 33 17 46S48 60 49 39L43 20 40 30Z" />
      <motion.path
        pathLength={1}
        d="M31 9c4 16-17 17-16 32a17 17 0 0 0 34-2c0-6-2-12-6-16 0 5-2 8-5 10 3-10 0-18-7-24ZM31 55c-10-7-2-14 3-17-1 6 9 9 1 17"
        fill="none"
        stroke="var(--wk-orange)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.1"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={play ? { pathLength: 1 } : undefined}
        transition={drawTransition(reducedMotion)}
      />
    </svg>
  );
}

/** Copper code monitor icon matching WakaTime-Preview.html */
export function EditorSymbol({ play, reducedMotion }: SymbolProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="w-full h-full block overflow-visible select-none"
    >
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke="var(--wk-halo)"
        fill="none"
        strokeWidth="1"
        strokeDasharray="2 4"
      />
      <rect fill="var(--wk-tint)" x="9" y="15" rx="4" width="46" height="33" />
      <motion.path
        pathLength={1}
        d="M14 15h36q5 0 5 5v22q0 5-5 5H14q-5 0-5-5V20q0-5 5-5M9 23h46m-34 7 6 5-6 5m12 0h10M24 53h16"
        fill="none"
        stroke="var(--wk-orange)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.1"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={play ? { pathLength: 1 } : undefined}
        transition={drawTransition(reducedMotion)}
      />
    </svg>
  );
}
