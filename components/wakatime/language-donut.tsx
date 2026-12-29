"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import {
  formatClockSeconds,
  getLanguageColor,
  type WakaLanguage,
} from "./wakatime-types";

interface LanguageDonutProps {
  languages: WakaLanguage[];
  totalSeconds: number;
  inView: boolean;
  reducedMotion: boolean;
  rangeKey: string;
}

const MAX_DEFAULT_SLICES = 6;

export function LanguageDonut({
  languages,
  totalSeconds,
  inView,
  reducedMotion,
  rangeKey,
}: LanguageDonutProps) {
  const [selectedName, setSelectedName] = useState<string>("");
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Normalize & group overflow languages cleanly under "Other"
  const { slices, hasOverflow, totalLangCount } = useMemo(() => {
    const sorted = [...languages]
      .filter((l) => l.percent > 0 || l.total_seconds > 0)
      .sort((a, b) => b.total_seconds - a.total_seconds || b.percent - a.percent);

    if (sorted.length <= MAX_DEFAULT_SLICES || showAll) {
      return {
        slices: sorted.map((l) => ({
          ...l,
          color: getLanguageColor(l.name, l.color),
        })),
        hasOverflow: sorted.length > MAX_DEFAULT_SLICES,
        totalLangCount: sorted.length,
      };
    }

    const head = sorted.slice(0, MAX_DEFAULT_SLICES - 1);
    const tail = sorted.slice(MAX_DEFAULT_SLICES - 1);
    const otherSec = tail.reduce((s, l) => s + l.total_seconds, 0);
    const otherPct = Number(
      tail.reduce((s, l) => s + l.percent, 0).toFixed(1)
    );

    return {
      slices: [
        ...head.map((l) => ({
          ...l,
          color: getLanguageColor(l.name, l.color),
        })),
        {
          name: "Other",
          total_seconds: otherSec,
          percent: otherPct,
          color: getLanguageColor("Other"),
        },
      ],
      hasOverflow: true,
      totalLangCount: sorted.length,
    };
  }, [languages, showAll]);

  // Default / preserve selection across range changes
  useEffect(() => {
    if (slices.length === 0) {
      setSelectedName("");
      return;
    }
    if (!selectedName || !slices.some((s) => s.name === selectedName)) {
      setSelectedName(slices[0].name);
    }
  }, [slices, selectedName, rangeKey]);

  const displayedName = hoveredName || selectedName || slices[0]?.name || "";
  const displayedSlice =
    slices.find((s) => s.name === displayedName) || slices[0] || null;

  // Build SVG arc offsets (gap = 0.75 of pathLength 100, skip gap for single language)
  const arcs = useMemo(() => {
    let offset = 0;
    const sumPct = slices.reduce((s, l) => s + Math.max(0, l.percent), 0) || 100;
    const gap = slices.length > 1 ? 0.75 : 0;

    return slices.map((slice, index) => {
      const normalized = (Math.max(0, slice.percent) / sumPct) * 100;
      const visibleLen = Math.max(0.4, normalized - gap);
      const item = {
        ...slice,
        index,
        offset,
        dashArray: `${visibleLen} ${100 - visibleLen}`,
      };
      offset += normalized;
      return item;
    });
  }, [slices]);

  if (slices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-muted-foreground">
        No language breakdown available for this period.
      </div>
    );
  }

  return (
    <div className="mt-3 sm:mt-4 min-[640px]:max-[840px]:grid min-[640px]:max-[840px]:grid-cols-[2fr_3fr] min-[640px]:max-[840px]:gap-5 min-[640px]:max-[840px]:items-center">
      {/* Donut Ring */}
      <motion.div
        initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0.25, scale: 0.88 }}
        animate={inView ? { opacity: 1, scale: 1 } : undefined}
        transition={{ duration: reducedMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-[174px] sm:w-[184px] min-[640px]:max-[840px]:w-[min(200px,100%)] mx-auto my-3 aspect-square"
      >
        <svg
          viewBox="0 0 200 200"
          aria-hidden="true"
          className="w-full h-full -rotate-90 overflow-visible select-none"
        >
          {arcs.map((arc, i) => {
            const isSelected = arc.name === selectedName;
            const isHovered = arc.name === hoveredName;
            const isFocusedOrActive = isHovered || (hoveredName === null && isSelected);
            const strokeWidth = isFocusedOrActive ? 22 : isSelected ? 18 : 15;
            const opacity = isFocusedOrActive || isSelected ? 1 : 0.76;

            return (
              <motion.circle
                key={`${rangeKey}-${arc.name}`}
                cx={100}
                cy={100}
                r={83}
                fill="none"
                stroke={arc.color}
                pathLength={100}
                strokeDashoffset={-arc.offset}
                initial={
                  reducedMotion
                    ? { strokeDasharray: arc.dashArray }
                    : { strokeDasharray: "0 100" }
                }
                animate={inView ? { strokeDasharray: arc.dashArray } : undefined}
                transition={{
                  duration: reducedMotion ? 0 : 0.5,
                  delay: reducedMotion ? 0 : i * 0.065,
                  ease: [0, 0, 0.2, 1],
                }}
                style={{
                  strokeWidth,
                  opacity,
                  transition: "stroke-width 200ms ease, opacity 200ms ease",
                }}
                className="cursor-pointer"
                onPointerEnter={() => setHoveredName(arc.name)}
                onPointerLeave={() => setHoveredName(null)}
                onClick={() => setSelectedName(arc.name)}
              />
            );
          })}
        </svg>

        {/* Center active readout */}
        {displayedSlice && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <strong className="text-[28px] sm:text-[30px] font-semibold tracking-[-0.05em] leading-[1.2] tabular-nums text-foreground">
              {displayedSlice.percent.toFixed(1)}%
            </strong>
            <span className="text-[13px] text-muted-foreground truncate max-w-full">
              {displayedSlice.name}
            </span>
          </div>
        )}
      </motion.div>

      {/* Compact aligned legend */}
      <div className="space-y-0.5 min-w-0">
        {slices.map((slice) => {
          const isSelected = slice.name === selectedName;
          const isHovered = slice.name === hoveredName;
          const durationSec =
            slice.total_seconds > 0
              ? slice.total_seconds
              : (slice.percent / 100) * totalSeconds;

          return (
            <button
              key={slice.name}
              type="button"
              aria-pressed={isSelected}
              onPointerEnter={() => setHoveredName(slice.name)}
              onPointerLeave={() => setHoveredName(null)}
              onFocus={() => setHoveredName(slice.name)}
              onBlur={() => setHoveredName(null)}
              onClick={() => setSelectedName(slice.name)}
              className={`w-full grid grid-cols-[10px_minmax(0,1fr)_auto_48px] sm:grid-cols-[10px_minmax(0,1fr)_auto_52px] items-center gap-2 sm:gap-2.5 min-h-[44px] sm:min-h-[38px] px-2.5 rounded-lg text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-ring ${
                isSelected
                  ? "bg-[var(--wk-tint)] ring-1 ring-inset ring-[var(--wk-orange)]/40"
                  : isHovered
                  ? "bg-muted/70"
                  : "hover:bg-muted/50"
              }`}
            >
              <span
                aria-hidden="true"
                className="w-[9px] h-[9px] rounded-[3px] shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-[13.5px] sm:text-[14px] font-medium text-foreground truncate">
                {slice.name}
              </span>
              <span className="font-mono text-[12px] sm:text-[12.5px] text-muted-foreground tabular-nums">
                {formatClockSeconds(durationSec)}
              </span>
              <span className="font-mono text-[12.5px] sm:text-[13px] font-semibold text-foreground text-right tabular-nums">
                {slice.percent.toFixed(1)}%
              </span>
            </button>
          );
        })}

        {hasOverflow && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            className="mt-1 inline-flex min-h-[36px] items-center gap-1 px-2.5 font-mono text-[11.5px] text-[var(--wk-accent)] hover:underline underline-offset-4 cursor-pointer"
          >
            <span>{showAll ? "Show top languages" : `Show all (${totalLangCount})`}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>
    </div>
  );
}
