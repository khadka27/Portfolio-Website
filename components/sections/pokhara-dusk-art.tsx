"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  POKHARA_BIRDS_INNER,
  POKHARA_DAWN_INNER,
  POKHARA_FOREGROUND,
  POKHARA_STARS,
} from "./pokhara-dusk-data";

interface PokharaDuskArtProps {
  /** Whether the section has entered view (triggers one-shot dawn & birds motion). */
  revealed: boolean;
  /** Desktop full-bleed or cropped mobile scenic band. */
  variant?: "desktop" | "mobile";
  /** Light or dark site mode to fade the foreground seamlessly into the page. */
  isLight?: boolean;
  className?: string;
}

function scopeIds(markup: string, prefix: string): string {
  return markup
    .replaceAll("url(#akSky)", `url(#${prefix}-akSky)`)
    .replaceAll("url(#akSun)", `url(#${prefix}-akSun)`)
    .replaceAll("url(#akRidge)", `url(#${prefix}-akRidge)`)
    .replaceAll("url(#akFoot)", `url(#${prefix}-akFoot)`)
    .replaceAll('href="#akPine"', `href="#${prefix}-akPine"`)
    .replaceAll('id="akPine"', `id="${prefix}-akPine"`);
}

/**
 * Inlined, scoped Pokhara-Dusk.svg driven cleanly by Framer Motion (no duplicate CSS keyframes).
 * Preserves all original ridges, lit facets, pines, sun, stars, and birds.
 */
export default function PokharaDuskArt({
  revealed,
  variant = "desktop",
  isLight = false,
  className,
}: PokharaDuskArtProps) {
  const uid = React.useId().replace(/:/g, "");
  const reduce = !!useReducedMotion();

  const dawnMarkup = React.useMemo(() => scopeIds(POKHARA_DAWN_INNER, uid), [uid]);
  const foregroundMarkup = React.useMemo(() => scopeIds(POKHARA_FOREGROUND, uid), [uid]);
  const starsMarkup = React.useMemo(() => POKHARA_STARS, []);
  const birdsMarkup = React.useMemo(() => POKHARA_BIRDS_INNER, []);

  const viewBox = variant === "mobile" ? "110 85 600 375" : "0 0 1440 460";
  const preserveAspect = variant === "mobile" ? "xMidYMax slice" : "xMidYMax slice";
  const footTop = isLight ? "#242224" : "#111316";
  const footBottom = isLight ? "#0f1012" : "#0c0d0f";
  const skyStop = isLight ? "#ff9248" : "#ff8038";
  const ridgeBottom = isLight ? "#2d2321" : "#231c1b";
  const starOpacity = isLight ? 0.25 : 1;

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={preserveAspect}
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <radialGradient id={`${uid}-akSky`}>
          <stop stopColor={skyStop} stopOpacity={isLight ? 0.48 : 0.57} />
          <stop offset=".46" stopColor="#e86626" stopOpacity={isLight ? 0.16 : 0.19} />
          <stop offset="1" stopColor="#de5b10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-akSun`} x2="0" y2="1">
          <stop stopColor="#ffe3a1" />
          <stop offset=".35" stopColor="#ffa34f" />
          <stop offset=".84" stopColor="#fb602d" />
          <stop offset="1" stopColor="#eb3f11" />
        </linearGradient>
        <linearGradient id={`${uid}-akRidge`} x2="0" y2="1">
          <stop stopColor="#743b26" />
          <stop offset=".9" stopColor={ridgeBottom} />
        </linearGradient>
        <linearGradient id={`${uid}-akFoot`} x2="0" y2="1">
          <stop stopColor={footTop} />
          <stop offset="1" stopColor={footBottom} />
        </linearGradient>
      </defs>

      {/* Sun + warm sky halo rise once behind the ridge */}
      <motion.g
        initial={reduce ? false : { y: 80, opacity: 0.25 }}
        animate={revealed || reduce ? { y: 0, opacity: 1 } : { y: 80, opacity: 0.25 }}
        transition={
          reduce
            ? { duration: 0 }
            : { duration: 1.65, ease: [0.2, 0.7, 0.17, 1] }
        }
        dangerouslySetInnerHTML={{ __html: dawnMarkup }}
      />

      {/* Dusk stars */}
      <g
        style={{ opacity: starOpacity }}
        dangerouslySetInnerHTML={{ __html: starsMarkup }}
      />

      {/* Three birds glide right and up, then settle */}
      <motion.g
        fill="none"
        stroke={isLight ? "#d97736" : "#ffbc86"}
        strokeWidth="1.3"
        strokeLinecap="round"
        initial={reduce ? false : { x: -60, y: 21, opacity: 0 }}
        animate={revealed || reduce ? { x: 0, y: 0, opacity: 1 } : { x: -60, y: 21, opacity: 0 }}
        transition={
          reduce
            ? { duration: 0 }
            : { duration: 3.5, ease: "easeOut" }
        }
        dangerouslySetInnerHTML={{ __html: birdsMarkup }}
      />

      {/* Layered Himalayan ridges, orange-lit facets, and pine silhouettes */}
      <g dangerouslySetInnerHTML={{ __html: foregroundMarkup }} />
    </svg>
  );
}
