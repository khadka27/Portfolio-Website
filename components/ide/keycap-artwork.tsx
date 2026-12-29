"use client";

import { useEffect, useId, useRef } from "react";
import { motion, useAnimationControls, useInView } from "framer-motion";

interface KeycapArtworkProps {
  /** Increment to trigger a physical press-and-return stroke on the orange keycap. */
  pressTrigger: number;
  reducedMotion: boolean;
  className?: string;
}

export function KeycapArtwork({ pressTrigger, reducedMotion, className = "" }: KeycapArtworkProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(wrapperRef, { once: true, amount: 0.35 });
  const capControls = useAnimationControls();
  const prevTriggerRef = useRef(pressTrigger);
  const hasSeatedRef = useRef(false);

  // Initial seating spring with one small rebound (plays once)
  useEffect(() => {
    if (!isInView || hasSeatedRef.current) return;
    hasSeatedRef.current = true;

    if (reducedMotion) {
      capControls.set({ y: 0, opacity: 1 });
      return;
    }

    capControls.start({
      y: [-10, 2.5, 0],
      opacity: 1,
      transition: { duration: 0.65, times: [0, 0.62, 1], ease: [0.22, 1, 0.36, 1] },
    });
  }, [isInView, reducedMotion, capControls]);

  // Mechanical key press when Run demo activates
  useEffect(() => {
    if (pressTrigger === prevTriggerRef.current) return;
    prevTriggerRef.current = pressTrigger;
    if (reducedMotion) return;

    capControls.stop();
    capControls.start({
      y: [0, 13, -1, 0],
      transition: {
        duration: 0.45,
        times: [0, 0.32, 0.78, 1],
        ease: [0.22, 1, 0.36, 1],
      },
    });
  }, [pressTrigger, reducedMotion, capControls]);

  const traceTransition = (delay: number) =>
    reducedMotion
      ? { duration: 0 }
      : { duration: 1.2, delay, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div ref={wrapperRef} className={`select-none pointer-events-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 360 210"
        className="w-full h-auto block overflow-visible"
        role="presentation"
        aria-hidden="true"
      >
        <defs>
          {/* Warm copper ambient halo behind switch */}
          <radialGradient id={`${uid}-halo`} cx="50%" cy="54%" r="46%">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.22" />
            <stop offset="55%" stopColor="var(--primary)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </radialGradient>

          {/* Ground contact shadow */}
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.42" />
            <stop offset="68%" stopColor="#000000" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Dark switch housing side gradients */}
          <linearGradient id={`${uid}-base-left`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2A2D34" />
            <stop offset="100%" stopColor="#16181C" />
          </linearGradient>
          <linearGradient id={`${uid}-base-right`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1F2228" />
            <stop offset="100%" stopColor="#111316" />
          </linearGradient>

          {/* Beveled orange keycap gradients */}
          <linearGradient id={`${uid}-cap-left`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E66929" />
            <stop offset="100%" stopColor="#B84412" />
          </linearGradient>
          <linearGradient id={`${uid}-cap-right`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C9501A" />
            <stop offset="100%" stopColor="#8F2E08" />
          </linearGradient>
          <linearGradient id={`${uid}-cap-top`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFA268" />
            <stop offset="48%" stopColor="#FF823E" />
            <stop offset="100%" stopColor="#E66322" />
          </linearGradient>
          <linearGradient id={`${uid}-cap-dish`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#E96928" />
            <stop offset="100%" stopColor="#FF975C" />
          </linearGradient>

          {/* Copper trace gradient */}
          <linearGradient id={`${uid}-trace`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--ridge-stroke)" stopOpacity="0.15" />
            <stop offset="50%" stopColor="var(--ridge-stroke)" stopOpacity="0.82" />
            <stop offset="100%" stopColor="var(--ridge-stroke)" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Soft halo pool */}
        <ellipse cx="182" cy="118" rx="146" ry="74" fill={`url(#${uid}-halo)`} />

        {/* Fine copper PCB circuit traces */}
        <g fill="none" stroke={`url(#${uid}-trace)`} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <motion.path
            d="M 18 148 L 62 148 L 86 134 L 108 134"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.1)}
          />
          <motion.path
            d="M 38 172 L 96 172 L 118 158 L 132 158"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.22)}
          />
          <motion.path
            d="M 342 126 L 298 126 L 274 140 L 252 140"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.16)}
          />
          <motion.path
            d="M 318 164 L 266 164 L 244 152 L 230 152"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.28)}
          />
          <motion.path
            d="M 180 184 L 180 198 L 214 198"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.32)}
          />
          <motion.path
            d="M 74 88 L 108 88 L 128 100"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={isInView ? { pathLength: 1 } : undefined}
            transition={traceTransition(0.2)}
          />
        </g>

        {/* PCB via pads */}
        <g fill="var(--bg)" stroke="var(--ridge-stroke)" strokeWidth="1.25">
          <circle cx="18" cy="148" r="3" />
          <circle cx="38" cy="172" r="2.6" />
          <circle cx="342" cy="126" r="3" />
          <circle cx="318" cy="164" r="2.6" />
          <circle cx="214" cy="198" r="2.4" />
          <circle cx="74" cy="88" r="2.4" />
        </g>

        {/* Ground contact shadow beneath switch base */}
        <ellipse cx="182" cy="160" rx="92" ry="30" fill={`url(#${uid}-shadow)`} />

        {/* Stationary dark mechanical switch housing / socket */}
        <g>
          {/* Base plate outer rim */}
          <polygon
            points="180,96 266,136 180,178 94,136"
            fill="#1D2026"
            stroke="rgba(250,248,244,0.14)"
            strokeWidth="1"
          />
          {/* Left base skirt */}
          <polygon
            points="94,136 180,178 180,190 94,148"
            fill={`url(#${uid}-base-left)`}
            stroke="rgba(250,248,244,0.08)"
            strokeWidth="0.75"
          />
          {/* Right base skirt */}
          <polygon
            points="266,136 180,178 180,190 266,148"
            fill={`url(#${uid}-base-right)`}
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="0.75"
          />
          {/* Inner dark well */}
          <polygon
            points="180,104 250,136 180,168 110,136"
            fill="#0D0F13"
            stroke="rgba(250,248,244,0.08)"
            strokeWidth="0.8"
          />
          {/* Subtle copper switch contact accent */}
          <line
            x1="120"
            y1="142"
            x2="174"
            y2="167"
            stroke="var(--primary)"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Exposed dark switch stem housing / collar */}
          <polygon points="180,118 206,130 180,142 154,130" fill="#23262E" />
          <polygon points="154,130 180,142 180,152 154,140" fill="#171A20" />
          <polygon points="206,130 180,142 180,152 206,140" fill="#121419" />
          {/* Tiny orange tactile cross stem hint */}
          <path
            d="M 172 130 L 188 130 M 180 125 L 180 135"
            stroke="#FF823E"
            strokeOpacity="0.75"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>

        {/* Moving beveled orange keycap (leaves housing & shadow stationary) */}
        <motion.g
          initial={reducedMotion ? { y: 0, opacity: 1 } : { y: -10, opacity: 0.92 }}
          animate={capControls}
          style={{ willChange: "transform" }}
        >
          {/* Ambient shadow cast directly onto inner well by floating cap */}
          <polygon
            points="180,94 236,120 180,146 124,120"
            fill="#000000"
            opacity="0.28"
          />

          {/* Sculpted left bevel wall */}
          <path
            d="M 110 79 L 180 112 L 180 138 L 116 108 C 111 105 109 101 109 96 Z"
            fill={`url(#${uid}-cap-left)`}
            stroke="rgba(255,220,196,0.22)"
            strokeWidth="0.75"
          />
          {/* Sculpted right bevel wall */}
          <path
            d="M 250 79 L 180 112 L 180 138 L 244 108 C 249 105 251 101 251 96 Z"
            fill={`url(#${uid}-cap-right)`}
            stroke="rgba(70,18,0,0.38)"
            strokeWidth="0.75"
          />

          {/* Top keycap surface */}
          <path
            d="M 172 47 C 177 44.5 183 44.5 188 47 L 247 74 C 252 76.5 252 81.5 247 84 L 188 111 C 183 113.5 177 113.5 172 111 L 113 84 C 108 81.5 108 76.5 113 74 Z"
            fill={`url(#${uid}-cap-top)`}
            stroke="rgba(255,244,234,0.48)"
            strokeWidth="0.9"
          />

          {/* Subtle scooped inner dish */}
          <path
            d="M 174 54 C 178 52 182 52 186 54 L 235 76 C 239 78 239 81 235 83 L 186 105 C 182 107 178 107 174 105 L 125 83 C 121 81 121 78 125 76 Z"
            fill={`url(#${uid}-cap-dish)`}
            stroke="rgba(160,52,10,0.2)"
            strokeWidth="0.8"
          />

          {/* Front specular rim highlight */}
          <path
            d="M 116 83 L 175 110 C 178 111.5 182 111.5 185 110 L 244 83"
            fill="none"
            stroke="rgba(255,245,235,0.55)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />

          {/* Engraved code mark </> aligned to isometric top plane */}
          <g transform="translate(180 79.5) scale(1 0.52) rotate(45)">
            <g
              fill="none"
              stroke="#1A110B"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.86"
            >
              <path d="M -14 -8 L -24 0 L -14 8" />
              <path d="M 14 -8 L 24 0 L 14 8" />
              <path d="M 5 -13 L -5 13" />
            </g>
            {/* Inner subtle deboss highlight */}
            <g
              transform="translate(0 1.2)"
              fill="none"
              stroke="rgba(255,232,214,0.34)"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M -14 -8 L -24 0 L -14 8" />
              <path d="M 14 -8 L 24 0 L 14 8" />
              <path d="M 5 -13 L -5 13" />
            </g>
          </g>
        </motion.g>
      </svg>
    </div>
  );
}
