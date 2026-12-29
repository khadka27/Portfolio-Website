"use client";

import { motion, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface RidgeLineProps {
  progress: MotionValue<number>;
}

/**
 * Original inline SVG inspired by the twin-peaked fishtail silhouette of Machapuchare
 * overlooking Pokhara. Desktop version starts near the lower edge of the portrait (right),
 * crosses the gutter below the actions, and sweeps to the featured project index (left).
 */
export default function RidgeLine({ progress }: RidgeLineProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative w-full select-none"
    >
      {/* Desktop twin-peaked ridgeline (right → left toward project 01) */}
      <svg
        viewBox="0 0 1200 112"
        fill="none"
        preserveAspectRatio="none"
        className="hidden lg:block w-full h-[84px] xl:h-[96px] overflow-visible"
      >
        {/* Faint static baseline echo for orientation prior to scroll */}
        <path
          d="M 1070 4 C 1020 34, 965 56, 895 62 L 828 62 C 792 62, 768 28, 742 14 C 726 30, 715 48, 700 50 C 682 32, 665 6, 646 2 C 618 28, 578 58, 510 64 C 360 72, 165 68, 86 78 C 56 82, 34 92, 22 108"
          stroke="var(--arc-echo)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Active scroll-drawn copper stroke */}
        <motion.path
          d="M 1070 4 C 1020 34, 965 56, 895 62 L 828 62 C 792 62, 768 28, 742 14 C 726 30, 715 48, 700 50 C 682 32, 665 6, 646 2 C 618 28, 578 58, 510 64 C 360 72, 165 68, 86 78 C 56 82, 34 92, 22 108"
          stroke="var(--ridge-stroke)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={reducedMotion ? { pathLength: 1 } : { pathLength: progress }}
        />
        {/* Subtle terminal dot near project 01 */}
        <circle cx="22" cy="108" r="2.75" fill="var(--ridge-stroke)" opacity="0.9" />
      </svg>

      {/* Simplified mobile twin-peak line */}
      <svg
        viewBox="0 0 360 54"
        fill="none"
        className="lg:hidden w-full h-[46px] overflow-visible"
      >
        <path
          d="M 320 6 C 275 26, 232 34, 198 34 C 176 34, 164 16, 150 10 C 142 19, 134 28, 126 29 C 116 20, 106 8, 96 6 C 78 24, 52 38, 14 48"
          stroke="var(--arc-echo)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <motion.path
          d="M 320 6 C 275 26, 232 34, 198 34 C 176 34, 164 16, 150 10 C 142 19, 134 28, 126 29 C 116 20, 106 8, 96 6 C 78 24, 52 38, 14 48"
          stroke="var(--ridge-stroke)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={reducedMotion ? { pathLength: 1 } : { pathLength: progress }}
        />
        <circle cx="14" cy="48" r="2.5" fill="var(--ridge-stroke)" />
      </svg>
    </div>
  );
}
