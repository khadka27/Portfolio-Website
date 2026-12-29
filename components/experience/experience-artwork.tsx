"use client";

import { useId } from "react";
import { motion } from "framer-motion";

export type TechGroupKey = "frontend" | "backend" | "data";

interface MotionFlag {
  reducedMotion: boolean;
}

const EASE_LIFT: [number, number, number, number] = [0.18, 0.76, 0.25, 1];
const EASE_OUT: [number, number, number, number] = [0, 0, 0.2, 1];

/**
 * Exact icon paths from Work-Experience-Preview.html used inside the SVG artwork.
 */
const ART_ICON_PATHS = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  chat: "M4 3h16v14H9l-5 4zM8 8h8M8 12h5",
  card: "M3 5h18v14H3zM3 10h18M7 15h3",
} as const;

/**
 * Shared dashed reticle ring + crosshair backdrop from Work-Experience-Preview.html.
 */
function ArtReticle() {
  return (
    <g
      stroke="var(--exp-muted)"
      strokeDasharray="3 5"
      opacity="0.38"
      fill="none"
    >
      <circle cx="180" cy="145" r="129" />
      <path d="M24 144H336M180 10v270" />
    </g>
  );
}

/**
 * Twin-peaked Machapuchare skyline adapted directly from Work-Experience-Preview.html.
 * Traced outline animates left-to-right in 1.65s (0.15s delay) and rests flush on header divider.
 */
export function MachapuchareSkyline({ reducedMotion }: MotionFlag) {
  const uid = useId().replace(/:/g, "");
  const id = (n: string) => `${uid}-${n}`;
  const ridgePath =
    "M0 155l104-27 45-25 18 3 48-45 13 2 21-35 24 26 13-9 33 39 18 3 18 22 34-6 44 25 32 2 75 25";

  return (
    <svg
      viewBox="0 0 540 155"
      fill="none"
      aria-hidden="true"
      className="w-full h-full block overflow-visible select-none"
      preserveAspectRatio="xMidYMax meet"
    >
      <defs>
        <linearGradient id={id("sun")} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ffb262" />
          <stop offset="1" stopColor="#f35923" />
        </linearGradient>
        <linearGradient id={id("copper")} x1="0" y1="0" x2="0.1" y2="1">
          <stop stopColor="#fc8745" stopOpacity="0.48" />
          <stop offset="1" stopColor="#fa762b" stopOpacity="0.02" />
        </linearGradient>
        <pattern
          id={id("hatch")}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <path d="M0 0v6" stroke="var(--exp-ink)" opacity="0.54" strokeWidth="1.5" />
        </pattern>
      </defs>

      {/* Dashed sun halo + warm sunset disc */}
      <motion.g
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reducedMotion ? 0 : 0.9, delay: reducedMotion ? 0 : 0.1, ease: EASE_OUT }}
      >
        <circle
          cx="333"
          cy="83"
          r="59"
          fill="none"
          stroke="var(--exp-edge)"
          strokeDasharray="2 5"
        />
        <circle cx="333" cy="83" r="45" fill={`url(#${id("sun")})`} />
      </motion.g>

      {/* Distant secondary ridge */}
      <path
        d="M55 155l99-55 21 6 52-35 18 18 28-9 54 30 63-37 38 27 19-7 83 62"
        fill="var(--bg)"
        stroke="var(--exp-edge)"
      />

      {/* Primary mountain silhouette */}
      <path d={ridgePath} fill="var(--bg)" />
      <path d={ridgePath} fill="none" stroke="var(--exp-edge)" />

      {/* Warm copper slope shadow */}
      <motion.path
        d="M37 155l112-52 18 3 48-45 13 2 21-35-16 48-17-3-15 32-26 7-21 18-41 8-9 17M286 45l-6 34 22 20-21-4-17-10 9-31z"
        fill={`url(#${id("copper")})`}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reducedMotion ? 0 : 0.85, delay: reducedMotion ? 0 : 0.35 }}
      />

      {/* Diagonal hatched face */}
      <motion.path
        d="M249 28l7 43 24 27-11 2 19 28 61 27H235l-17-22 16-38-21 3 16-30zM319 84l18 3 18 22 34-6 44 25-51-8-18 8-23-18z"
        fill={`url(#${id("hatch")})`}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reducedMotion ? 0 : 0.9, delay: reducedMotion ? 0 : 0.45 }}
      />

      {/* Traced primary ridge outline (1.65s draw-in) */}
      <motion.path
        d={ridgePath}
        pathLength={1}
        fill="none"
        stroke="var(--exp-accent)"
        strokeWidth="1.4"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{
          duration: reducedMotion ? 0 : 1.65,
          delay: reducedMotion ? 0 : 0.15,
          ease: EASE_OUT,
        }}
      />

      {/* Foreground base foothills */}
      <path
        d="M128 155l47-25 27 3 32-23 23 22 20 3 25 20M298 155l55-30 38 14 22-5 44 21"
        fill="var(--bg)"
        stroke="var(--exp-edge)"
      />
    </svg>
  );
}

/**
 * Key impact SVG: Connected triangular milestone network from Work-Experience-Preview.html.
 * Traced copper spokes + staggered lifting icon nodes + central lit checkmark badge.
 */
export function KeyImpactArtwork({ reducedMotion }: MotionFlag) {
  const uid = useId().replace(/:/g, "");
  const litId = `${uid}-lit-0`;

  const nodes: { x: number; y: number; path: string; delay: number }[] = [
    { x: 180, y: 58, path: ART_ICON_PATHS.grid, delay: 0 },
    { x: 79, y: 206, path: ART_ICON_PATHS.chat, delay: 0.12 },
    { x: 281, y: 206, path: ART_ICON_PATHS.card, delay: 0.24 },
  ];

  return (
    <svg
      viewBox="0 0 360 290"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[370px] h-auto block relative overflow-visible select-none"
    >
      <defs>
        <linearGradient id={litId} x1="0" y1="0" x2="0.6" y2="1">
          <stop stopColor="#ffc189" />
          <stop offset="1" stopColor="#f57434" />
        </linearGradient>
      </defs>

      <ArtReticle />

      {/* Dashed triangle guide + central ring */}
      <g stroke="var(--exp-muted)" fill="var(--exp-base)" opacity="0.8">
        <path d="M180 58 79 206H281Z" fill="none" strokeDasharray="3 6" />
        <circle cx="180" cy="152" r="45" />
      </g>

      {/* Traced connecting spokes */}
      <motion.path
        d="M180 58V152L79 206 180 152 281 206"
        pathLength={1}
        stroke="var(--exp-accent)"
        fill="none"
        strokeWidth="2"
        initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{
          duration: reducedMotion ? 0 : 1.2,
          delay: reducedMotion ? 0 : 0.15,
          ease: EASE_OUT,
        }}
      />

      {/* Three staggered lifting icon nodes */}
      {nodes.map((n, i) => (
        <g key={i} transform={`translate(${n.x} ${n.y})`}>
          <motion.g
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.6,
              delay: reducedMotion ? 0 : n.delay,
              ease: EASE_LIFT,
            }}
          >
            <circle r="34" fill="var(--exp-base)" stroke="var(--exp-muted)" />
            <g
              transform="translate(-16 -16) scale(1.333)"
              stroke="var(--exp-accent)"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeWidth="1.5"
            >
              <path d={n.path} />
            </g>
          </motion.g>
        </g>
      ))}

      {/* Central lit copper checkmark badge */}
      <circle cx="180" cy="152" r="25" fill={`url(#${litId})`} />
      <path d="M168 152l9 9 15-18" stroke="#201410" fill="none" strokeWidth="3" />
    </svg>
  );
}

/**
 * Featured work SVG: Layered browser window with traced sparkline & floating lit check badge.
 */
export function FeaturedWorkArtwork({ reducedMotion }: MotionFlag) {
  const uid = useId().replace(/:/g, "");
  const litId = `${uid}-lit-1`;

  return (
    <svg
      viewBox="0 0 360 290"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[370px] h-auto block relative overflow-visible select-none"
    >
      <defs>
        <linearGradient id={litId} x1="0" y1="0" x2="0.6" y2="1">
          <stop stopColor="#ffc189" />
          <stop offset="1" stopColor="#f57434" />
        </linearGradient>
      </defs>

      <ArtReticle />

      {/* Main browser window */}
      <motion.g
        stroke="var(--exp-muted)"
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.6, ease: EASE_LIFT }}
      >
        <rect x="50" y="57" width="257" height="168" rx="12" fill="var(--exp-base)" />
        <path d="M50 86h257M103 86v139M65 107h24M65 128h24M65 149h24" />
        <circle cx="68" cy="72" r="3" fill="var(--exp-accent)" />
        <circle cx="81" cy="72" r="3" />
        <rect x="122" y="107" width="160" height="57" rx="5" fill="var(--exp-face)" />
        <motion.path
          d="M132 150l28-22 28 9 24-17 24 18 34-20"
          pathLength={1}
          stroke="var(--exp-accent)"
          strokeWidth="3"
          fill="none"
          initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: reducedMotion ? 0 : 1.2,
            delay: reducedMotion ? 0 : 0.15,
            ease: EASE_OUT,
          }}
        />
        <path d="M126 182h79m-79 15h58" />
      </motion.g>

      {/* Overlapping shipped checkmark card */}
      <motion.g
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reducedMotion ? 0 : 0.6,
          delay: reducedMotion ? 0 : 0.16,
          ease: EASE_LIFT,
        }}
      >
        <rect
          x="220"
          y="151"
          width="104"
          height="93"
          rx="12"
          fill={`url(#${litId})`}
          stroke="var(--exp-accent)"
        />
        <path
          d="M253 196l14 14 26-27"
          stroke="#241508"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
    </svg>
  );
}

/**
 * Tech stack SVG: Exploded isometric stack of 3 beveled plates from Work-Experience-Preview.html.
 * Lifts into place with 90ms stagger, traces copper front rims, and floats hovered/focused plate -8px.
 */
export function TechStackArtwork({
  reducedMotion,
  activeGroup,
}: MotionFlag & { activeGroup: TechGroupKey | null }) {
  const uid = useId().replace(/:/g, "");
  const litId = `${uid}-lit-2`;

  // Bottom → Top order matches preview (i = 0: data, i = 1: backend copper, i = 2: frontend with </>)
  const plates: { key: TechGroupKey; index: number }[] = [
    { key: "data", index: 0 },
    { key: "backend", index: 1 },
    { key: "frontend", index: 2 },
  ];

  return (
    <svg
      viewBox="0 0 360 290"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[370px] h-auto block relative overflow-visible select-none"
    >
      <defs>
        <linearGradient id={litId} x1="0" y1="0" x2="0.6" y2="1">
          <stop stopColor="#ffc189" />
          <stop offset="1" stopColor="#f57434" />
        </linearGradient>
      </defs>

      <ArtReticle />

      {plates.map(({ key, index: i }) => {
        const isOn = activeGroup === key;
        const isLit = i === 1;
        const baseY = 201 - i * 55;

        return (
          <g key={key} transform={`translate(180 ${baseY})`}>
            <g
              className={`transition-[transform,filter] duration-[260ms] ease-out ${
                isOn ? "-translate-y-[8px]" : "translate-y-0"
              }`}
              style={
                isOn
                  ? { filter: "drop-shadow(0 4px 7px rgba(255, 135, 56, 0.24))" }
                  : undefined
              }
            >
              <motion.g
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.6,
                  delay: reducedMotion ? 0 : i * 0.09,
                  ease: EASE_LIFT,
                }}
              >
                {/* Plate side skirt */}
                <path
                  d="M-112 0v13l112 54 112-54V0"
                  fill={isLit ? "var(--exp-ink)" : "var(--exp-base)"}
                  stroke={isLit ? "var(--exp-accent)" : "var(--exp-muted)"}
                  strokeOpacity="0.65"
                />
                {/* Plate top diamond */}
                <path
                  d="M-112 0 0-54 112 0 0 54Z"
                  fill={isLit ? `url(#${litId})` : "var(--exp-face)"}
                  stroke={isOn || isLit ? "var(--exp-accent)" : "var(--exp-muted)"}
                  strokeWidth={isOn ? 2 : 1}
                />
                {/* Inset bevel outline */}
                <path
                  d="M-94 0 0-45 94 0 0 45Z"
                  fill="none"
                  stroke="var(--exp-muted)"
                  opacity="0.4"
                />
                {/* Traced copper front rim */}
                <motion.path
                  d="M-112 0 0 54 112 0"
                  pathLength={1}
                  stroke="var(--exp-accent)"
                  fill="none"
                  strokeWidth="2"
                  initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: reducedMotion ? 0 : 1.2,
                    delay: reducedMotion ? 0 : 0.15,
                    ease: EASE_OUT,
                  }}
                />
                {/* Front center seam */}
                <path d="M0 54v13" stroke="var(--exp-muted)" />
                {/* Accent indicator notch */}
                <path
                  d="M-87 18l20 10"
                  stroke={isLit ? "var(--exp-base)" : "var(--exp-accent)"}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Skewed isometric </> code mark on top frontend plate */}
                {i === 2 && (
                  <g
                    transform="matrix(1 .48 -1 .48 0 0)"
                    stroke="var(--exp-accent)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  >
                    <path d="M-13-12l-12 12 12 12M13-12 25 0 13 12M5-17-5 17" />
                  </g>
                )}
              </motion.g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
