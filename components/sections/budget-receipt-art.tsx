"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { ProjectTypeId } from "@/lib/budget-calculator";

const GLYPH_PATHS: Record<ProjectTypeId | "stack" | "check", string> = {
  landing: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20",
  saas: "M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z",
  ecom: "M3 8h18l-1 13H4zM8 10V6a4 4 0 1 1 8 0v4",
  api: "M3 3h18v7H3zM3 14h18v7H3zM7 6.5h2M7 17.5h2",
  custom: "M10 3q0 9 8 9-8 0-8 9 0-9-8-9 8 0 8-9zM19 2v6m-3-3h6M19 16v5m-2.5-2.5h5",
  stack: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  check: "M4 12l5 5L20 6",
};

interface BudgetReceiptArtProps {
  projectType: ProjectTypeId | null;
  featureCount: number;
  step: number;
  entered: boolean;
}

/**
 * Decorative isometric three-plate stack on a fine dotted grid.
 * Plates separate gently as features are added and show a checkmark on the review step.
 */
export default function BudgetReceiptArt({
  projectType,
  featureCount,
  step,
  entered,
}: BudgetReceiptArtProps) {
  const uid = React.useId().replace(/:/g, "");
  const reduce = !!useReducedMotion();

  const glyphKey: ProjectTypeId | "stack" | "check" =
    step === 3 ? "check" : projectType ?? "stack";

  const topOffset = -Math.min(21, (projectType ? 8 : 0) + featureCount * 2 + step);
  const bottomOffset = Math.min(14, featureCount * 2 + step * 2);

  const gridId = `calc-grid-${uid}`;
  const copperId = `calc-copper-${uid}`;
  const edgeId = `calc-edge-${uid}`;
  const slateId = `calc-slate-${uid}`;
  const slabId = `calc-slab-${uid}`;
  const lipId = `calc-lip-${uid}`;

  return (
    <div className="calc-art" aria-hidden="true">
      <svg viewBox="0 0 360 232" className="w-full max-w-[351px] overflow-visible">
        <defs>
          <pattern id={gridId} width="17" height="17" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r=".8" fill="var(--calc-sub)" opacity=".38" />
          </pattern>
          <linearGradient id={copperId} x1="0" y1="0" x2=".7" y2="1">
            <stop stopColor="#ffce92" />
            <stop offset="1" stopColor="#ff7b39" />
          </linearGradient>
          <linearGradient id={edgeId}>
            <stop stopColor="#ffa660" />
            <stop offset=".5" stopColor="#ea6025" />
            <stop offset="1" stopColor="#aa3710" />
          </linearGradient>
          <linearGradient id={slateId} x2="0.6" y2="1">
            <stop stopColor="#555963" />
            <stop offset="1" stopColor="#262932" />
          </linearGradient>
          <path
            id={slabId}
            d="M-97-6-12-47Q0-53 12-47L97-6Q109 0 97 6L12 47Q0 53-12 47L-97 6Q-109 0-97-6Z"
          />
          <path
            id={lipId}
            d="M-103 0V10Q-103 14-97 17L-12 58Q0 64 12 58L97 17Q103 14 103 10V0Z"
          />
        </defs>

        <rect x="9" y="5" width="343" height="220" fill={`url(#${gridId})`} />

        {/* Subtle isometric guide rails */}
        <g fill="none" stroke="var(--calc-ink)" opacity=".46" strokeLinejoin="round">
          <motion.path
            d="M40 143 180 75 320 143 180 211Z M40 117 180 49 320 117 180 185Z"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: entered || reduce ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : 0.12, ease: "easeOut" }}
          />
          <path d="M40 117V143M320 117V143M180 185V211" strokeDasharray="3 3" />
        </g>

        {/* Bottom graphite plate */}
        <g transform="translate(180 144)">
          <motion.g
            animate={{ y: bottomOffset }}
            transition={reduce ? { duration: 0 } : { duration: 0.52, ease: [0.2, 0.9, 0.24, 1] }}
          >
            <use href={`#${lipId}`} fill="#16181e" stroke="#6a6d74" />
            <use href={`#${slabId}`} fill={`url(#${slateId})`} stroke="#84868d" />
            <path
              d="M-87 17l19 9"
              stroke="#ffab68"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </motion.g>
        </g>

        {/* Middle copper/orange plate */}
        <g transform="translate(180 113)">
          <use href={`#${lipId}`} fill={`url(#${edgeId})`} />
          <use href={`#${slabId}`} fill={`url(#${copperId})`} stroke="#ffbf87" />
          <path
            d="M-88 17l24 12"
            stroke="#ffcf94"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Top graphite plate with project-specific icon */}
        <g transform="translate(180 82)">
          <motion.g
            animate={{ y: topOffset }}
            transition={reduce ? { duration: 0 } : { duration: 0.52, ease: [0.2, 0.9, 0.24, 1] }}
          >
            <use href={`#${lipId}`} fill="#24262b" stroke="#64676e" />
            <use href={`#${slabId}`} fill={`url(#${slateId})`} stroke="#96979d" />
            <use
              href={`#${slabId}`}
              transform="scale(.86)"
              fill="none"
              stroke="#acaeb8"
              strokeOpacity=".5"
            />
            <motion.g
              key={glyphKey}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduce ? 0 : 0.28 }}
              transform="matrix(2.4 1.14 -2.4 1.14 0 -27.4)"
              stroke="#ffae6c"
              fill="none"
              strokeWidth="1.7"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d={GLYPH_PATHS[glyphKey]} />
            </motion.g>
          </motion.g>
        </g>

        {/* Corner registration marks */}
        <g stroke="var(--calc-ink)" strokeWidth="1.3">
          <path d="M56 58h12m-6-6v12m226 102h12m-6-6v12" />
        </g>
      </svg>
    </div>
  );
}
