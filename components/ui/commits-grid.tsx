"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

export interface CommitsGridProps {
  /** Text rendered across the commit grid (A–Z, Ñ, 0–9, spaces). */
  text: string;
  /** Optional 3-color highlight ramp (brightest to darkest). Defaults to GitHub greens. */
  colors?: readonly string[];
  /** Optional container classes. */
  className?: string;
  /** Optional replay counter to re-trigger the highlight & flash animation. */
  replayKey?: number;
  /** Optional callback fired when a highlighted or background cell is hovered. */
  onCellHover?: (info: { index: number; row: number; col: number; highlighted: boolean; level: number } | null) => void;
  /** Optional callback fired when a highlighted cell is clicked. */
  onCellClick?: (info: { index: number; row: number; col: number; level: number }) => void;
}

const DEFAULT_COLORS: readonly string[] = ["#48d55d", "#016d32", "#0d4429"];

/** Deterministic 0..1 hash so SSR and client hydration always match with zero warnings. */
function seededRand(index: number, seed: number): number {
  let n = Math.imul(index + 1, 374761393) + Math.imul(seed + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function hashText(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * CommitsGrid by @gonzalochale · https://21st.dev/@gonzalochale/components/commits-grid
 * Enhanced with deterministic SSR-safe delays/colors, viewport-triggered entrance,
 * reduced-motion respect, custom color ramp, and optional hover/click hooks.
 */
export const CommitsGrid = ({
  text,
  colors = DEFAULT_COLORS,
  className,
  replayKey = 0,
  onCellHover,
  onCellClick,
}: CommitsGridProps) => {
  const containerRef = React.useRef<HTMLElement>(null);
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setActive(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const { cells: highlightedSet, width: gridWidth, height: gridHeight, seed } = React.useMemo(() => {
    const allowedChars = Object.keys(letterPatterns);
    const cleanedText = text
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split("")
      .filter((char) => allowedChars.includes(char))
      .join("");

    const width = Math.max(cleanedText.length * 6, 6) + 1;
    let currentPosition = 1;
    const highlighted: number[] = [];

    cleanedText.split("").forEach((char) => {
      const glyph = letterPatterns[char];
      if (glyph) {
        for (const pos of glyph) {
          const row = Math.floor(pos / 50);
          const col = pos % 50;
          highlighted.push((row + 1) * width + col + currentPosition);
        }
      }
      currentPosition += 6;
    });

    return {
      cells: new Set(highlighted),
      width,
      height: 9,
      seed: hashText(cleanedText) + replayKey * 97,
    };
  }, [text, replayKey]);

  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;

  return (
    <section
      ref={containerRef}
      key={replayKey}
      aria-label={`Commit contribution grid spelling ${text}`}
      className={cn(
        "w-full bg-card border border-border/70 grid p-1.5 sm:p-2.5 gap-[2px] sm:gap-[3px] rounded-[12px] sm:rounded-[15px]",
        className
      )}
      style={{
        gridTemplateColumns: `repeat(${gridWidth}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${gridHeight}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: gridWidth * gridHeight }).map((_, index) => {
        const isHighlighted = highlightedSet.has(index);
        const shouldFlash = !isHighlighted && seededRand(index, seed + 3) < 0.3;
        const colorIdx = Math.floor(seededRand(index, seed + 1) * palette.length);
        const highlightColor = palette[colorIdx];
        const delay = `${(seededRand(index, seed + 2) * 0.6).toFixed(2)}s`;
        const row = Math.floor(index / gridWidth);
        const col = index % gridWidth;
        const level = isHighlighted ? palette.length - colorIdx : 0;

        return (
          <div
            key={index}
            onMouseEnter={
              onCellHover
                ? () => onCellHover({ index, row, col, highlighted: isHighlighted, level })
                : undefined
            }
            onMouseLeave={onCellHover ? () => onCellHover(null) : undefined}
            onClick={
              isHighlighted && onCellClick
                ? () => onCellClick({ index, row, col, level })
                : undefined
            }
            className={cn(
              "border border-border/35 h-full w-full aspect-square rounded-[2px] sm:rounded-[3px] transition-transform duration-150",
              active && isHighlighted ? "animate-highlight" : "",
              active && shouldFlash ? "animate-flash" : "",
              (!isHighlighted && !shouldFlash) || !active ? "bg-card" : "",
              isHighlighted && onCellClick ? "cursor-pointer hover:scale-125 hover:z-10" : ""
            )}
            style={
              {
                animationDelay: active ? delay : undefined,
                "--highlight": highlightColor,
              } as CSSProperties
            }
          />
        );
      })}
    </section>
  );
};

const letterPatterns: { [key: string]: number[] } = {
  A: [
    1, 2, 3, 50, 100, 150, 200, 250, 300, 54, 104, 154, 204, 254, 304, 151, 152,
    153,
  ],
  B: [
    0, 1, 2, 3, 4, 50, 100, 150, 151, 200, 250, 300, 301, 302, 303, 304, 54,
    104, 152, 153, 204, 254, 303,
  ],
  C: [0, 1, 2, 3, 4, 50, 100, 150, 200, 250, 300, 301, 302, 303, 304],
  D: [
    0, 1, 2, 3, 50, 100, 150, 200, 250, 300, 301, 302, 54, 104, 154, 204, 254,
    303,
  ],
  E: [0, 1, 2, 3, 4, 50, 100, 150, 200, 250, 300, 301, 302, 303, 304, 151, 152],
  F: [0, 1, 2, 3, 4, 50, 100, 150, 200, 250, 300, 151, 152, 153],
  G: [
    0, 1, 2, 3, 4, 50, 100, 150, 200, 250, 300, 301, 302, 303, 153, 204, 154,
    304, 254,
  ],
  H: [
    0, 50, 100, 150, 200, 250, 300, 151, 152, 153, 4, 54, 104, 154, 204, 254,
    304,
  ],
  I: [0, 1, 2, 3, 4, 52, 102, 152, 202, 252, 300, 301, 302, 303, 304],
  J: [0, 1, 2, 3, 4, 52, 102, 152, 202, 250, 252, 302, 300, 301],
  K: [0, 4, 50, 100, 150, 200, 250, 300, 151, 152, 103, 54, 203, 254, 304],
  L: [0, 50, 100, 150, 200, 250, 300, 301, 302, 303, 304],
  M: [
    0, 50, 100, 150, 200, 250, 300, 51, 102, 53, 4, 54, 104, 154, 204, 254, 304,
  ],
  N: [
    0, 50, 100, 150, 200, 250, 300, 51, 102, 153, 204, 4, 54, 104, 154, 204,
    254, 304,
  ],
  Ñ: [
    0, 50, 100, 150, 200, 250, 300, 51, 102, 153, 204, 4, 54, 104, 154, 204,
    254, 304,
  ],
  O: [1, 2, 3, 50, 100, 150, 200, 250, 301, 302, 303, 54, 104, 154, 204, 254],
  P: [0, 50, 100, 150, 200, 250, 300, 1, 2, 3, 54, 104, 151, 152, 153],
  Q: [
    1, 2, 3, 50, 100, 150, 200, 250, 301, 302, 54, 104, 154, 204, 202, 253, 304,
  ],
  R: [
    0, 50, 100, 150, 200, 250, 300, 1, 2, 3, 54, 104, 151, 152, 153, 204, 254,
    304,
  ],
  S: [1, 2, 3, 4, 50, 100, 151, 152, 153, 204, 254, 300, 301, 302, 303],
  T: [0, 1, 2, 3, 4, 52, 102, 152, 202, 252, 302],
  U: [0, 50, 100, 150, 200, 250, 301, 302, 303, 4, 54, 104, 154, 204, 254],
  V: [0, 50, 100, 150, 200, 251, 302, 4, 54, 104, 154, 204, 253],
  W: [
    0, 50, 100, 150, 200, 250, 301, 152, 202, 252, 4, 54, 104, 154, 204, 254,
    303,
  ],
  X: [0, 50, 203, 254, 304, 4, 54, 152, 101, 103, 201, 250, 300],
  Y: [0, 50, 101, 152, 202, 252, 302, 4, 54, 103],
  Z: [0, 1, 2, 3, 4, 54, 103, 152, 201, 250, 300, 301, 302, 303, 304],
  "0": [1, 2, 3, 50, 100, 150, 200, 250, 301, 302, 303, 54, 104, 154, 204, 254],
  "1": [1, 52, 102, 152, 202, 252, 302, 0, 2, 300, 301, 302, 303, 304],
  "2": [0, 1, 2, 3, 54, 104, 152, 153, 201, 250, 300, 301, 302, 303, 304],
  "3": [0, 1, 2, 3, 54, 104, 152, 153, 204, 254, 300, 301, 302, 303],
  "4": [0, 50, 100, 150, 4, 54, 104, 151, 152, 153, 154, 204, 254, 304],
  "5": [0, 1, 2, 3, 4, 50, 100, 151, 152, 153, 204, 254, 300, 301, 302, 303],
  "6": [
    1, 2, 3, 50, 100, 150, 151, 152, 153, 200, 250, 301, 302, 204, 254, 303,
  ],
  "7": [0, 1, 2, 3, 4, 54, 103, 152, 201, 250, 300],
  "8": [
    1, 2, 3, 50, 100, 151, 152, 153, 200, 250, 301, 302, 303, 54, 104, 204, 254,
  ],
  "9": [1, 2, 3, 50, 100, 151, 152, 153, 154, 204, 254, 304, 54, 104],
  " ": [],
};
