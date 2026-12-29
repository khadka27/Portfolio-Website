"use client";

import { useId } from "react";
import { motion, type MotionValue } from "framer-motion";

export type CredentialArtworkKey =
  | "aws-cloud-practitioner"
  | "meta-frontend-developer"
  | "javascript-algorithms-ds"
  | "nodejs-application-development"
  | "mongodb-developer-path"
  | "docker-certified-associate"
  | "default";

interface CredentialArtworkProps {
  artworkKey: CredentialArtworkKey;
  reducedMotion: boolean;
  isFirstSelection?: boolean;
  topoY?: MotionValue<number>;
  heroY?: MotionValue<number>;
}

/**
 * Original layered SVG editorial illustrations mapped by stable credential ID.
 * Shared viewBox (640×300), consistent upper-left key lighting, beveled graphite plates,
 * restrained warm copper signal path, and faint Pokhara topographic contour lines.
 * Purely decorative — never imitates an official seal, signature, or credential ID.
 */
export default function CredentialArtwork({
  artworkKey,
  reducedMotion,
  isFirstSelection = false,
  topoY,
  heroY,
}: CredentialArtworkProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `${uid}-${name}`;

  const traceProps = reducedMotion
    ? { initial: { pathLength: 1 }, animate: { pathLength: 1 } }
    : {
        initial: { pathLength: isFirstSelection ? 0 : 0 },
        animate: { pathLength: 1 },
        transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
      };

  const plateSettleProps = reducedMotion
    ? {}
    : {
        initial: { y: 4 },
        animate: { y: 0 },
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <svg
      viewBox="0 0 640 300"
      fill="none"
      aria-hidden="true"
      className="w-full h-full block select-none"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        {/* Soft upper-left cool studio glow + restrained warm lower-right reflection */}
        <radialGradient id={id("stage-cool")} cx="28%" cy="18%" r="65%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("stage-warm")} cx="72%" cy="84%" r="48%">
          <stop offset="0%" stopColor="var(--primary, #FF823E)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--primary, #FF823E)" stopOpacity="0" />
        </radialGradient>

        {/* Beveled graphite plate surfaces */}
        <linearGradient id={id("plate-top")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#353A44" />
          <stop offset="55%" stopColor="#23262E" />
          <stop offset="100%" stopColor="#191C22" />
        </linearGradient>
        <linearGradient id={id("plate-side")} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1B1E25" />
          <stop offset="100%" stopColor="#111318" />
        </linearGradient>
        <linearGradient id={id("frosted")} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#E6ECF5" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#8D9AB0" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#252B36" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={id("copper")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFB07F" />
          <stop offset="50%" stopColor="var(--primary, #FF823E)" />
          <stop offset="100%" stopColor="#C9581E" />
        </linearGradient>
        <linearGradient id={id("cylinder-side")} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1B1E25" />
          <stop offset="30%" stopColor="#3A404D" />
          <stop offset="68%" stopColor="#22262E" />
          <stop offset="100%" stopColor="#14161B" />
        </linearGradient>
        <filter id={id("shadow")} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>

      {/* Subtle ambient washes */}
      <rect width="640" height="300" fill={`url(#${id("stage-cool")})`} />
      <rect width="640" height="300" fill={`url(#${id("stage-warm")})`} />

      {/* Distant Pokhara topographic contour lines (subtle scroll parallax) */}
      <motion.g
        style={!reducedMotion && topoY ? { y: topoY } : undefined}
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="1"
        fill="none"
      >
        <path d="M -20 218 C 60 198, 128 158, 198 142 C 254 128, 304 162, 368 134 C 424 108, 466 80, 526 98 C 578 114, 616 146, 660 140" />
        <path d="M -20 242 C 74 224, 146 184, 214 168 C 272 154, 326 186, 390 158 C 446 134, 492 114, 548 130 C 594 142, 628 168, 660 164" />
        <path d="M -20 266 C 88 250, 162 214, 232 198 C 288 184, 344 212, 412 186 C 468 164, 514 148, 570 162 C 608 172, 636 190, 660 188" />
      </motion.g>

      {/* Main subject wrapper (subtle opposite scroll depth) */}
      <motion.g style={!reducedMotion && heroY ? { y: heroY } : undefined}>

      {/* ━━ AWS: Frosted cloud hovering over three offset graphite plates with copper port line ━━ */}
      {artworkKey === "aws-cloud-practitioner" && (
        <g>
          {/* Ground shadow */}
          <ellipse cx="320" cy="242" rx="196" ry="20" fill="#000000" opacity="0.34" filter={`url(#${id("shadow")})`} />

          {/* Three offset beveled graphite plates */}
          {[
            { x: 162, y: 178 },
            { x: 266, y: 192 },
            { x: 370, y: 172 },
          ].map((p, i) => (
            <motion.g key={i} {...plateSettleProps}>
              <polygon
                points={`${p.x},${p.y} ${p.x + 112},${p.y - 16} ${p.x + 146},${p.y + 18} ${p.x + 34},${p.y + 34}`}
                fill={`url(#${id("plate-top")})`}
                stroke="#4D5463"
                strokeWidth="1.2"
              />
              <polygon
                points={`${p.x},${p.y} ${p.x + 34},${p.y + 34} ${p.x + 34},${p.y + 44} ${p.x},${p.y + 10}`}
                fill={`url(#${id("plate-side")})`}
                stroke="#2F3440"
                strokeWidth="0.9"
              />
              <polygon
                points={`${p.x + 34},${p.y + 34} ${p.x + 146},${p.y + 18} ${p.x + 146},${p.y + 28} ${p.x + 34},${p.y + 44}`}
                fill="#14171D"
                stroke="#2F3440"
                strokeWidth="0.9"
              />
              {/* Port sockets */}
              <circle cx={p.x + 70} cy={p.y + 9} r="4" fill="#121419" stroke="var(--primary, #FF823E)" strokeWidth="1.3" />
              <line x1={p.x + 14} y1={p.y + 4} x2={p.x + 98} y2={p.y - 8} stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
            </motion.g>
          ))}

          {/* Copper line connecting the three plate ports up into the cloud */}
          <motion.path
            d="M 232 187 L 232 152 L 320 152 L 320 128 M 336 201 L 336 164 L 440 164 L 440 181 M 320 152 L 336 152 L 336 201"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...traceProps}
          />

          {/* Frosted hovering cloud */}
          <motion.g {...plateSettleProps}>
            <path
              d="M 250 132 H 390 C 414 132 430 116 430 96 C 430 78 416 63 398 61 C 392 40 372 26 349 26 C 329 26 312 37 304 54 C 299 52 293 51 286 51 C 266 51 249 66 246 86 C 228 89 216 102 216 116 C 216 126 230 132 250 132 Z"
              fill={`url(#${id("frosted")})`}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.4"
            />
            <path
              d="M 264 68 C 280 56 300 58 310 62 C 320 42 342 34 362 39"
              stroke="#FFFFFF"
              strokeOpacity="0.32"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="320" cy="126" r="4.5" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
          </motion.g>
        </g>
      )}

      {/* ━━ Meta Front-End: Browser window with offset UI panes ━━ */}
      {artworkKey === "meta-frontend-developer" && (
        <g>
          <ellipse cx="320" cy="246" rx="190" ry="18" fill="#000000" opacity="0.34" filter={`url(#${id("shadow")})`} />

          {/* Main graphite browser frame */}
          <rect x="148" y="64" width="320" height="174" rx="14" fill={`url(#${id("plate-top")})`} stroke="#4D5566" strokeWidth="1.4" />
          <line x1="148" y1="94" x2="468" y2="94" stroke="#3B4252" strokeWidth="1" />
          <circle cx="170" cy="79" r="3.5" fill="var(--primary, #FF823E)" opacity="0.9" />
          <circle cx="184" cy="79" r="3.5" fill="#646D80" opacity="0.7" />
          <circle cx="198" cy="79" r="3.5" fill="#646D80" opacity="0.7" />
          <rect x="220" y="72" width="160" height="14" rx="7" fill="#161920" stroke="#343B49" strokeWidth="0.9" />

          {/* Content wireframe inside browser */}
          <rect x="168" y="112" width="84" height="106" rx="8" fill="#171A21" stroke="#313847" strokeWidth="1" />
          <rect x="268" y="112" width="178" height="44" rx="8" fill="#1A1E27" stroke="#363D4E" strokeWidth="1" />
          <rect x="268" y="170" width="84" height="48" rx="8" fill="#1A1E27" stroke="#363D4E" strokeWidth="1" />

          {/* Offset floating frosted UI component pane */}
          <motion.g {...plateSettleProps}>
            <rect x="356" y="126" width="144" height="96" rx="12" fill={`url(#${id("frosted")})`} stroke="rgba(255,255,255,0.3)" strokeWidth="1.3" />
            <rect x="374" y="146" width="66" height="8" rx="4" fill="#FAF8F4" fillOpacity="0.65" />
            <rect x="374" y="164" width="106" height="6" rx="3" fill="#B8BBC2" fillOpacity="0.35" />
            <rect x="374" y="178" width="86" height="6" rx="3" fill="#B8BBC2" fillOpacity="0.25" />
            <rect x="374" y="196" width="46" height="12" rx="6" fill="var(--primary, #FF823E)" fillOpacity="0.9" />
          </motion.g>

          {/* Copper design-token trace line */}
          <motion.path
            d="M 210 144 H 286 V 192 H 374"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...traceProps}
          />
          <circle cx="210" cy="144" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
          <circle cx="374" cy="192" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
        </g>
      )}

      {/* ━━ JavaScript Algorithms & DS: Connected graph nodes ━━ */}
      {artworkKey === "javascript-algorithms-ds" && (
        <g>
          <ellipse cx="320" cy="246" rx="185" ry="18" fill="#000000" opacity="0.3" filter={`url(#${id("shadow")})`} />

          {/* Secondary muted edges */}
          <g stroke="#50586A" strokeWidth="1.4" strokeLinecap="round" opacity="0.72">
            <line x1="184" y1="186" x2="274" y2="112" />
            <line x1="184" y1="186" x2="296" y2="212" />
            <line x1="274" y1="112" x2="366" y2="82" />
            <line x1="366" y1="82" x2="462" y2="136" />
            <line x1="296" y1="212" x2="404" y2="206" />
            <line x1="404" y1="206" x2="462" y2="136" />
            <line x1="274" y1="112" x2="404" y2="206" />
          </g>

          {/* Highlighted copper shortest-path trace */}
          <motion.path
            d="M 184 186 L 274 112 L 366 82 L 462 136"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...traceProps}
          />

          {/* Beveled node disks */}
          <motion.g {...plateSettleProps}>
            {[
              { x: 184, y: 186, r: 22, active: true },
              { x: 274, y: 112, r: 24, active: true },
              { x: 366, y: 82, r: 20, active: true },
              { x: 462, y: 136, r: 24, active: true },
              { x: 296, y: 212, r: 18, active: false },
              { x: 404, y: 206, r: 19, active: false },
            ].map((n, i) => (
              <g key={i}>
                <ellipse cx={n.x} cy={n.y + 7} rx={n.r} ry={n.r * 0.42} fill="#121419" />
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r}
                  fill={`url(#${id("plate-top")})`}
                  stroke={n.active ? "var(--primary, #FF823E)" : "#4C5566"}
                  strokeWidth={n.active ? 1.6 : 1.2}
                />
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r * 0.34}
                  fill={n.active ? "var(--primary, #FF823E)" : "#6A7385"}
                  fillOpacity={n.active ? 0.92 : 0.6}
                />
                <path
                  d={`M ${n.x - n.r * 0.6} ${n.y - n.r * 0.45} A ${n.r} ${n.r} 0 0 1 ${n.x + n.r * 0.5} ${n.y - n.r * 0.55}`}
                  stroke="#FFFFFF"
                  strokeOpacity="0.22"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </motion.g>
        </g>
      )}

      {/* ━━ Node.js: Layered server rack stack ━━ */}
      {artworkKey === "nodejs-application-development" && (
        <g>
          <ellipse cx="320" cy="248" rx="176" ry="18" fill="#000000" opacity="0.36" filter={`url(#${id("shadow")})`} />

          {/* Stacked server blades */}
          {[0, 1, 2].map((idx) => {
            const y = 76 + idx * 54;
            return (
              <motion.g key={idx} {...plateSettleProps}>
                <rect
                  x="176"
                  y={y}
                  width="288"
                  height="42"
                  rx="10"
                  fill={`url(#${id("plate-top")})`}
                  stroke={idx === 1 ? "#636B7E" : "#454D5E"}
                  strokeWidth="1.3"
                />
                <line x1="190" y1={y + 1.5} x2="450" y2={y + 1.5} stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
                {/* Vent slots */}
                {[0, 1, 2, 3, 4, 5].map((s) => (
                  <rect key={s} x={198 + s * 14} y={y + 15} width="5" height="12" rx="2" fill="#12151B" />
                ))}
                {/* Status LEDs */}
                <circle cx="422" cy={y + 21} r="3.5" fill={idx === 1 ? "var(--primary, #FF823E)" : "#5F8A72"} />
                <circle cx="438" cy={y + 21} r="3.5" fill="#464E60" />
                {/* Right port jack */}
                <rect x="404" y={y + 17} width="8" height="8" rx="2" fill="#14171D" stroke="#687185" strokeWidth="0.9" />
              </motion.g>
            );
          })}

          {/* Copper bus line connecting blades */}
          <motion.path
            d="M 464 97 H 492 V 205 H 464 M 464 151 H 492"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...traceProps}
          />
          <circle cx="492" cy="151" r="4.5" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
        </g>
      )}

      {/* ━━ MongoDB: Stacked database cylinders ━━ */}
      {artworkKey === "mongodb-developer-path" && (
        <g>
          <ellipse cx="320" cy="248" rx="146" ry="20" fill="#000000" opacity="0.38" filter={`url(#${id("shadow")})`} />

          {[2, 1, 0].map((idx) => {
            const topY = 82 + idx * 48;
            return (
              <motion.g key={idx} {...plateSettleProps}>
                <path
                  d={`M 208 ${topY} V ${topY + 38} A 112 24 0 0 0 432 ${topY + 38} V ${topY} Z`}
                  fill={`url(#${id("cylinder-side")})`}
                  stroke="#454D5E"
                  strokeWidth="1.2"
                />
                <ellipse
                  cx="320"
                  cy={topY}
                  rx="112"
                  ry="24"
                  fill={`url(#${id("plate-top")})`}
                  stroke={idx === 0 ? "#667085" : "#4A5263"}
                  strokeWidth="1.3"
                />
                {idx === 0 && (
                  <ellipse
                    cx="320"
                    cy={topY}
                    rx="74"
                    ry="14"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.14"
                    strokeWidth="1"
                  />
                )}
                {/* Indicator bar on front rim */}
                <rect x="296" y={topY + 26} width="48" height="4" rx="2" fill={idx === 1 ? "var(--primary, #FF823E)" : "#4D5668"} opacity="0.88" />
              </motion.g>
            );
          })}

          {/* Copper replication arc */}
          <motion.path
            d="M 432 100 C 482 100, 482 196, 432 196"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
            {...traceProps}
          />
          <circle cx="432" cy="100" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
          <circle cx="432" cy="196" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
        </g>
      )}

      {/* ━━ Docker: Interlocking container blocks ━━ */}
      {artworkKey === "docker-certified-associate" && (
        <g>
          <ellipse cx="320" cy="248" rx="188" ry="20" fill="#000000" opacity="0.36" filter={`url(#${id("shadow")})`} />

          {[
            { x: 186, y: 158 },
            { x: 274, y: 158 },
            { x: 362, y: 158 },
            { x: 230, y: 98 },
            { x: 318, y: 98 },
          ].map((b, i) => (
            <motion.g key={i} {...plateSettleProps}>
              <rect
                x={b.x}
                y={b.y}
                width="78"
                height="50"
                rx="8"
                fill={i === 4 ? `url(#${id("frosted")})` : `url(#${id("plate-top")})`}
                stroke={i === 4 ? "rgba(255,255,255,0.34)" : "#4E5768"}
                strokeWidth="1.3"
              />
              {/* Container corrugation ribs */}
              <line x1={b.x + 20} y1={b.y + 10} x2={b.x + 20} y2={b.y + 40} stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="2" strokeLinecap="round" />
              <line x1={b.x + 39} y1={b.y + 10} x2={b.x + 39} y2={b.y + 40} stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="2" strokeLinecap="round" />
              <line x1={b.x + 58} y1={b.y + 10} x2={b.x + 58} y2={b.y + 40} stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="2" strokeLinecap="round" />
            </motion.g>
          ))}

          {/* Copper network bridge across container ports */}
          <motion.path
            d="M 225 208 V 226 H 401 V 208 M 313 158 V 148"
            stroke={`url(#${id("copper")})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            {...traceProps}
          />
          <circle cx="225" cy="208" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
          <circle cx="401" cy="208" r="4" fill="#181B22" stroke="var(--primary, #FF823E)" strokeWidth="1.8" />
        </g>
      )}

      {/* ━━ Neutral fallback ━━ */}
      {artworkKey === "default" && (
        <g>
          <ellipse cx="320" cy="242" rx="150" ry="18" fill="#000000" opacity="0.32" filter={`url(#${id("shadow")})`} />
          <motion.g {...plateSettleProps}>
            <rect x="200" y="92" width="240" height="124" rx="16" fill={`url(#${id("plate-top")})`} stroke="#4E5768" strokeWidth="1.4" />
            <motion.path
              d="M 238 154 H 402"
              stroke={`url(#${id("copper")})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              {...traceProps}
            />
          </motion.g>
        </g>
      )}
      </motion.g>
    </svg>
  );
}
