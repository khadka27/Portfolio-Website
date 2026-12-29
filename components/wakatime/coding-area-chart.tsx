"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type React from "react";
import { motion } from "framer-motion";
import {
  formatClockSeconds,
  formatIsoDate,
  type WakaDailyPoint,
} from "./wakatime-types";

interface CodingAreaChartProps {
  daily: WakaDailyPoint[];
  range: "7d" | "30d";
  inView: boolean;
  reducedMotion: boolean;
  onActiveChange?: (label: string) => void;
}

interface CoordPoint {
  index: number;
  date: string;
  seconds: number;
  x: number;
  y: number;
}

/**
 * Fritsch–Carlson monotone cubic spline segment builder.
 * Never overshoots data extrema and never invents peaks.
 */
function buildMonotoneSegment(pts: CoordPoint[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  const n = pts.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x || 1);
    dy.push(pts[i + 1].y - pts[i].y);
    m.push(dy[i] / dx[i]);
  }

  const t: number[] = new Array(n).fill(0);
  t[0] = m[0];
  t[n - 1] = m[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      t[i] = 0;
    } else {
      t[i] = (m[i - 1] + m[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
    } else {
      const a = t[i] / m[i];
      const b = t[i + 1] / m[i];
      const s = a * a + b * b;
      if (s > 9) {
        const tau = 3 / Math.sqrt(s);
        t[i] = tau * a * m[i];
        t[i + 1] = tau * b * m[i];
      }
    }
  }

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const cp1x = pts[i].x + h / 3;
    const cp1y = pts[i].y + (t[i] * h) / 3;
    const cp2x = pts[i + 1].x - h / 3;
    const cp2y = pts[i + 1].y - (t[i + 1] * h) / 3;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${pts[i + 1].x.toFixed(2)} ${pts[i + 1].y.toFixed(2)}`;
  }
  return d;
}

export function CodingAreaChart({
  daily,
  range,
  inView,
  reducedMotion,
}: CodingAreaChartProps) {
  const uid = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showTip, setShowTip] = useState(false);

  // Track responsive plot box cleanly with ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          Math.round(prev.w) === Math.round(rect.width) &&
          Math.round(prev.h) === Math.round(rect.height)
            ? prev
            : { w: rect.width, h: rect.height }
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const validPoints = useMemo(
    () =>
      daily
        .map((d, index) => ({ ...d, index }))
        .filter((d): d is { date: string; total_seconds: number; index: number } => d.total_seconds !== null),
    [daily]
  );

  // Default peak index among recorded values
  const peakIndex = useMemo(() => {
    if (validPoints.length === 0) return -1;
    let best = validPoints[0];
    for (const p of validPoints) {
      if (p.total_seconds > best.total_seconds) best = p;
    }
    return best.index;
  }, [validPoints]);

  useEffect(() => {
    setActiveIndex(peakIndex >= 0 ? peakIndex : null);
    setShowTip(false);
  }, [peakIndex, daily]);

  // Adaptive scale based on actual values
  const scaleMaxHours = useMemo(() => {
    const maxSec = validPoints.reduce((m, p) => Math.max(m, p.total_seconds), 0);
    const maxH = maxSec / 3600;
    if (maxH <= 0) return 4;
    if (maxH <= 3) return 4;
    if (maxH <= 6) return 6;
    if (maxH <= 8) return 9;
    if (maxH <= 11) return 12;
    return Math.ceil(maxH / 3) * 3;
  }, [validPoints]);

  const leftPad = 34;
  const rightPad = 14;
  const topPad = 24;
  const bottomPad = 28;
  const w = size.w;
  const h = size.h;
  const plotW = Math.max(10, w - leftPad - rightPad);
  const base = Math.max(topPad + 20, h - bottomPad);
  const plotH = Math.max(20, base - topPad);
  const count = Math.max(1, daily.length);

  const getX = useCallback(
    (index: number) =>
      count <= 1 ? leftPad + plotW / 2 : leftPad + (plotW * index) / (count - 1),
    [count, leftPad, plotW]
  );

  const getY = useCallback(
    (seconds: number) =>
      base - (plotH * Math.max(0, seconds)) / (scaleMaxHours * 3600),
    [base, plotH, scaleMaxHours]
  );

  // Split into contiguous non-missing segments so we NEVER draw lines across missing days
  const { segments, allCoords } = useMemo(() => {
    if (w <= 0 || h <= 0) return { segments: [] as CoordPoint[][], allCoords: [] as CoordPoint[] };
    const segs: CoordPoint[][] = [];
    const flat: CoordPoint[] = [];
    let current: CoordPoint[] = [];

    daily.forEach((d, index) => {
      if (d.total_seconds === null) {
        if (current.length > 0) {
          segs.push(current);
          current = [];
        }
      } else {
        const pt: CoordPoint = {
          index,
          date: d.date,
          seconds: d.total_seconds,
          x: getX(index),
          y: getY(d.total_seconds),
        };
        current.push(pt);
        flat.push(pt);
      }
    });
    if (current.length > 0) segs.push(current);
    return { segments: segs, allCoords: flat };
  }, [daily, w, h, getX, getY]);

  const activeCoord = useMemo(() => {
    if (activeIndex === null) return null;
    return allCoords.find((c) => c.index === activeIndex) || null;
  }, [activeIndex, allCoords]);

  const gridTicks = useMemo(() => {
    const step = scaleMaxHours <= 4 ? 1 : scaleMaxHours <= 6 ? 2 : 3;
    const ticks: number[] = [];
    for (let v = 0; v <= scaleMaxHours; v += step) ticks.push(v);
    return ticks;
  }, [scaleMaxHours]);

  const xLabelIndexes = useMemo(() => {
    if (daily.length <= 1) return [0];
    if (range === "7d" && daily.length <= 7) {
      return daily.map((_, i) => i);
    }
    if (w < 420) {
      const last = daily.length - 1;
      return Array.from(new Set([0, Math.round(last / 3), Math.round((last * 2) / 3), last]));
    }
    const last = daily.length - 1;
    const step = Math.max(1, Math.round(last / 5));
    const idxs: number[] = [];
    for (let i = 0; i < last; i += step) idxs.push(i);
    if (idxs[idxs.length - 1] !== last) idxs.push(last);
    return idxs;
  }, [daily, range, w]);

  const pickClosest = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el || allCoords.length === 0) return;
      const rect = el.getBoundingClientRect();
      const relX = clientX - rect.left;
      let closest = allCoords[0];
      let bestDist = Math.abs(closest.x - relX);
      for (const c of allCoords) {
        const d = Math.abs(c.x - relX);
        if (d < bestDist) {
          bestDist = d;
          closest = c;
        }
      }
      setActiveIndex(closest.index);
      setShowTip(true);
    },
    [allCoords]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (allCoords.length === 0) return;
    const curPos = allCoords.findIndex((c) => c.index === activeIndex);
    let nextPos: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp")
      nextPos = Math.min(allCoords.length - 1, (curPos >= 0 ? curPos : 0) + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown")
      nextPos = Math.max(0, (curPos >= 0 ? curPos : 0) - 1);
    else if (e.key === "Home") nextPos = 0;
    else if (e.key === "End") nextPos = allCoords.length - 1;
    else if (e.key === "Escape") {
      setShowTip(false);
      return;
    }

    if (nextPos !== null) {
      e.preventDefault();
      setActiveIndex(allCoords[nextPos].index);
      setShowTip(true);
    }
  };

  // Clamped tooltip position inside plot edges
  const tipWidth = 148;
  const tipLeft = activeCoord
    ? Math.max(4, Math.min(Math.max(4, w - tipWidth - 4), activeCoord.x - tipWidth / 2))
    : 0;
  const tipTop = activeCoord ? Math.max(0, activeCoord.y - 44) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={allCoords.length > 0 ? 0 : undefined}
      role="slider"
      aria-label="Daily coding time, use left and right arrow keys to inspect"
      aria-valuemin={1}
      aria-valuemax={Math.max(1, allCoords.length)}
      aria-valuenow={
        activeCoord ? allCoords.findIndex((c) => c.index === activeCoord.index) + 1 : 1
      }
      aria-valuetext={
        activeCoord
          ? `${formatIsoDate(activeCoord.date)} — ${formatClockSeconds(activeCoord.seconds)}`
          : "No daily data"
      }
      onPointerMove={(e) => pickClosest(e.clientX)}
      onPointerDown={(e) => pickClosest(e.clientX)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          setActiveIndex(peakIndex >= 0 ? peakIndex : null);
          setShowTip(false);
        }
      }}
      onFocus={() => {
        if (activeCoord) setShowTip(true);
      }}
      onBlur={() => {
        setActiveIndex(peakIndex >= 0 ? peakIndex : null);
        setShowTip(false);
      }}
      onKeyDown={handleKeyDown}
      className="relative flex-1 min-h-[213px] sm:min-h-[245px] lg:min-h-[264px] w-full min-w-0 cursor-crosshair touch-pan-y rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {w > 0 && h > 0 && (
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full overflow-visible select-none"
        >
          <defs>
            <linearGradient id={`${uid}-wash`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--wk-orange)" stopOpacity="0.31" />
              <stop offset="100%" stopColor="var(--wk-orange)" stopOpacity="0.016" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed gridlines & zero baseline */}
          {gridTicks.map((tick) => {
            const ty = getY(tick * 3600);
            return (
              <g key={tick}>
                <text
                  x={0}
                  y={ty + 4}
                  className="font-mono text-[11px] sm:text-[12px] fill-[var(--wk-sub)]"
                >
                  {tick}h
                </text>
                <line
                  x1={leftPad}
                  x2={w - rightPad}
                  y1={ty}
                  y2={ty}
                  stroke="var(--wk-grid)"
                  strokeDasharray={tick === 0 ? "none" : "3 5"}
                />
              </g>
            );
          })}

          {/* X-axis local dates */}
          {xLabelIndexes.map((idx) => {
            const item = daily[idx];
            if (!item) return null;
            const anchor =
              idx === 0 ? "start" : idx === daily.length - 1 ? "end" : "middle";
            const label =
              range === "7d"
                ? formatIsoDate(item.date, { weekday: w < 300 ? "narrow" : "short" })
                : formatIsoDate(item.date);
            return (
              <text
                key={item.date}
                x={getX(idx)}
                y={h - 4}
                textAnchor={anchor}
                className="font-mono text-[11px] sm:text-[12px] fill-[var(--wk-sub)]"
              >
                {label}
              </text>
            );
          })}

          {/* Contiguous monotone segments (skips missing days honestly) */}
          {segments.map((seg, sIdx) => {
            const linePath = buildMonotoneSegment(seg);
            const first = seg[0];
            const last = seg[seg.length - 1];
            const areaPath =
              seg.length >= 2
                ? `${linePath} L ${last.x.toFixed(2)} ${base.toFixed(2)} L ${first.x.toFixed(2)} ${base.toFixed(2)} Z`
                : "";

            return (
              <g key={sIdx}>
                {areaPath && (
                  <motion.path
                    d={areaPath}
                    fill={`url(#${uid}-wash)`}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={inView ? { opacity: 1 } : undefined}
                    transition={{
                      duration: reducedMotion ? 0 : 0.5,
                      delay: reducedMotion ? 0 : 0.25,
                    }}
                  />
                )}
                {seg.length >= 2 && (
                  <motion.path
                    d={linePath}
                    pathLength={1}
                    fill="none"
                    stroke="var(--wk-orange)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                    animate={inView ? { pathLength: 1 } : undefined}
                    transition={{
                      duration: reducedMotion ? 0 : 0.95,
                      ease: [0.3, 0.6, 0.2, 1],
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* Day dots for 7-day view */}
          {range === "7d" &&
            allCoords.map((pt) => (
              <circle
                key={pt.date}
                cx={pt.x}
                cy={pt.y}
                r={4.2}
                fill="var(--wk-panel)"
                stroke="var(--wk-orange)"
                strokeWidth="2.4"
              />
            ))}

          {/* Active vertical guide & highlighted point */}
          {activeCoord && (
            <g>
              {showTip && (
                <path
                  d={`M ${activeCoord.x} ${activeCoord.y} V ${base}`}
                  stroke="var(--wk-orange)"
                  strokeDasharray="3 4"
                />
              )}
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={showTip ? 11 : 8}
                fill="var(--wk-orange)"
                opacity={showTip ? 0.2 : 0.16}
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={5.6}
                fill="var(--wk-orange)"
                stroke="var(--wk-panel)"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
      )}

      {/* Clamped tooltip */}
      {showTip && activeCoord && (
        <span
          style={{
            left: `${tipLeft}px`,
            top: `${tipTop}px`,
            maxWidth: `${Math.max(120, w - 8)}px`,
          }}
          className="absolute pointer-events-none whitespace-nowrap rounded-lg bg-[var(--fg)] text-[var(--bg)] font-mono text-[11px] sm:text-[12px] font-semibold px-2.5 py-1.5 shadow-md transition-[left,top] duration-100"
        >
          {formatIsoDate(activeCoord.date)} · {formatClockSeconds(activeCoord.seconds)}
        </span>
      )}
    </div>
  );
}
