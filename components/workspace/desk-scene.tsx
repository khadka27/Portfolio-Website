"use client";

import type React from "react";
import { useId, useMemo, useRef } from "react";
import { motion, type MotionValue } from "framer-motion";

export type DeskObjectId = "coffee" | "lamp" | "keyboard" | "console";

interface DeskSceneProps {
  isLampOn: boolean;
  isDarkTheme: boolean;
  activeObject: DeskObjectId | null;
  onActiveChange: (id: DeskObjectId | null) => void;
  onActivate: (id: DeskObjectId) => void;
  lampPressCount: number;
  coffeeDrinkCount: number;
  keyboardPressCount: number;
  consolePressCount: number;
  wallGlowY: MotionValue<number>;
  wallpaperY: MotionValue<number>;
  animateAmbient: boolean;
  reducedMotion: boolean;
  isCompact: boolean;
  entered: boolean;
  isMac: boolean;
}

/**
 * Perspective projector mapping normalized tabletop coords (u: left→right, v: back→front)
 * onto the elevated 3/4 walnut desk surface:
 *   back edge:  (180, 395) → (1020, 395)
 *   front edge: ( 40, 705) → (1160, 705)
 */
const DESK_TOP = {
  backLeftX: 180,
  backRightX: 1020,
  frontLeftX: 40,
  frontRightX: 1160,
  backY: 395,
  frontY: 705,
};

function proj(u: number, v: number): [number, number] {
  const lx = DESK_TOP.backLeftX + (DESK_TOP.frontLeftX - DESK_TOP.backLeftX) * v;
  const rx = DESK_TOP.backRightX + (DESK_TOP.frontRightX - DESK_TOP.backRightX) * v;
  const y = DESK_TOP.backY + (DESK_TOP.frontY - DESK_TOP.backY) * v;
  return [+(lx + (rx - lx) * u).toFixed(1), +y.toFixed(1)];
}

function quadPath(
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  insetY = 0
): string {
  const [x1, y1] = proj(u0, v0);
  const [x2, y2] = proj(u1, v0);
  const [x3, y3] = proj(u1, v1);
  const [x4, y4] = proj(u0, v1);
  return `M ${x1} ${y1 + insetY} L ${x2} ${y2 + insetY} L ${x3} ${y3 + insetY} L ${x4} ${y4 + insetY} Z`;
}

function roundedMatPath(u0: number, v0: number, u1: number, v1: number, r = 14): string {
  const p0 = proj(u0, v0);
  const p1 = proj(u1, v0);
  const p2 = proj(u1, v1);
  const p3 = proj(u0, v1);
  // Subtle rounded corners along each edge
  const lerp = (a: [number, number], b: [number, number], t: number): [number, number] => [
    +(a[0] + (b[0] - a[0]) * t).toFixed(1),
    +(a[1] + (b[1] - a[1]) * t).toFixed(1),
  ];
  const d01 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const d12 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const tH = Math.min(0.08, r / d01);
  const tV = Math.min(0.12, r / d12);

  const a = lerp(p0, p1, tH);
  const b = lerp(p1, p0, tH);
  const c = lerp(p1, p2, tV);
  const d = lerp(p2, p1, tV);
  const e = lerp(p2, p3, tH);
  const f = lerp(p3, p2, tH);
  const g = lerp(p3, p0, tV);
  const h = lerp(p0, p3, tV);

  return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} Q ${p1[0]} ${p1[1]} ${c[0]} ${c[1]} L ${d[0]} ${d[1]} Q ${p2[0]} ${p2[1]} ${e[0]} ${e[1]} L ${f[0]} ${f[1]} Q ${p3[0]} ${p3[1]} ${g[0]} ${g[1]} L ${h[0]} ${h[1]} Q ${p0[0]} ${p0[1]} ${a[0]} ${a[1]} Z`;
}

interface KeyDef {
  w: number;
  label?: string;
  accent?: boolean;
  seq?: number; // depress sequence index (0, 1, 2)
}

const KEY_ROWS: KeyDef[][] = [
  [
    { w: 1, label: "ESC", accent: true, seq: 0 },
    { w: 1, label: "1" },
    { w: 1, label: "2" },
    { w: 1, label: "3" },
    { w: 1, label: "4" },
    { w: 1, label: "5" },
    { w: 1, label: "6" },
    { w: 1, label: "7" },
    { w: 1, label: "8" },
    { w: 1, label: "9" },
    { w: 1, label: "0" },
    { w: 1, label: "-" },
    { w: 1, label: "=" },
    { w: 1.75, label: "⌫" },
  ],
  [
    { w: 1.45, label: "TAB" },
    { w: 1, label: "Q" },
    { w: 1, label: "W" },
    { w: 1, label: "E" },
    { w: 1, label: "R" },
    { w: 1, label: "T" },
    { w: 1, label: "Y" },
    { w: 1, label: "U" },
    { w: 1, label: "I" },
    { w: 1, label: "O" },
    { w: 1, label: "P" },
    { w: 1, label: "[" },
    { w: 1, label: "]" },
    { w: 1.3, label: "\\" },
  ],
  [
    { w: 1.75, label: "CAPS" },
    { w: 1, label: "A" },
    { w: 1, label: "S" },
    { w: 1, label: "D" },
    { w: 1, label: "F" },
    { w: 1, label: "G" },
    { w: 1, label: "H" },
    { w: 1, label: "J" },
    { w: 1, label: "K", seq: 2 },
    { w: 1, label: "L" },
    { w: 1, label: ";" },
    { w: 1, label: "'" },
    { w: 2.0, label: "↵" },
  ],
  [
    { w: 2.15, label: "SHIFT" },
    { w: 1, label: "Z" },
    { w: 1, label: "X" },
    { w: 1, label: "C" },
    { w: 1, label: "V" },
    { w: 1, label: "B" },
    { w: 1, label: "N" },
    { w: 1, label: "M" },
    { w: 1, label: "," },
    { w: 1, label: "." },
    { w: 1, label: "/" },
    { w: 2.6, label: "SHIFT" },
  ],
  [
    { w: 1.3, label: "CTRL" },
    { w: 1.15, label: "⌥" },
    { w: 1.35, label: "⌘", seq: 1 },
    { w: 6.1, label: "" },
    { w: 1.2, label: "⌘" },
    { w: 1.15, label: "FN" },
    { w: 0.83, label: "◀" },
    { w: 0.84, label: "▼" },
    { w: 0.83, label: "▶" },
  ],
];

const ACTION_LABELS: Record<DeskObjectId, (mac: boolean) => string> = {
  lamp: () => "Switch theme",
  keyboard: (mac) => (mac ? "Open search · ⌘K" : "Open search · Ctrl K"),
  coffee: () => "Drink coffee",
  console: () => "Play Snake",
};

// Accessible native button overlay coordinates in exact percentage of 1200×820 viewBox
const HIT_ZONES: {
  id: DeskObjectId;
  left: string;
  top: string;
  width: string;
  height: string;
  label: string;
}[] = [
  {
    id: "lamp",
    left: "9.5%",
    top: "14%",
    width: "17.5%",
    height: "47.5%",
    label: "Switch theme using desk lamp",
  },
  {
    id: "keyboard",
    left: "27.5%",
    top: "62.5%",
    width: "36.5%",
    height: "20%",
    label: "Open command search using keyboard",
  },
  {
    id: "coffee",
    left: "72%",
    top: "49%",
    width: "12.5%",
    height: "20.5%",
    label: "Drink coffee from ceramic mug",
  },
  {
    id: "console",
    left: "74.5%",
    top: "70.5%",
    width: "16%",
    height: "19%",
    label: "Play Snake on handheld console",
  },
];

export default function DeskScene({
  isLampOn,
  isDarkTheme,
  activeObject,
  onActiveChange,
  onActivate,
  lampPressCount,
  coffeeDrinkCount,
  keyboardPressCount,
  consolePressCount,
  wallGlowY,
  wallpaperY,
  animateAmbient,
  reducedMotion,
  isCompact,
  entered,
  isMac,
}: DeskSceneProps) {
  const uid = useId().replace(/:/g, "");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const glintRef = useRef<SVGGElement>(null);

  const id = (name: string) => `${uid}-${name}`;

  // Build projected keycaps once
  const keys = useMemo(() => {
    const uStart = 0.255;
    const uEnd = 0.625;
    const vStart = 0.455;
    const vEnd = 0.775;
    const rowCount = KEY_ROWS.length;
    const rowGap = 0.011;
    const rowH = (vEnd - vStart - rowGap * (rowCount - 1)) / rowCount;
    const result: {
      id: string;
      topPath: string;
      lipPath: string;
      cx: number;
      cy: number;
      label: string;
      accent?: boolean;
      seq?: number;
      uCenter: number;
      widthFactor: number;
    }[] = [];

    KEY_ROWS.forEach((row, rIdx) => {
      const totalUnits = row.reduce((s, k) => s + k.w, 0);
      const v0 = vStart + rIdx * (rowH + rowGap);
      const v1 = v0 + rowH;
      const keyGap = 0.0042;
      const usableW = uEnd - uStart - keyGap * (row.length - 1);
      let cursor = uStart;

      row.forEach((k, kIdx) => {
        const kw = (k.w / totalUnits) * usableW;
        const u0 = cursor;
        const u1 = cursor + kw;
        cursor = u1 + keyGap;

        // Top face lifted by 5px relative to base lip
        const topPath = quadPath(u0, v0, u1, v1, -5);
        const [bx1, by1] = proj(u0, v1);
        const [bx2, by2] = proj(u1, v1);
        const lipPath = `M ${bx1} ${by1 - 5} L ${bx2} ${by2 - 5} L ${bx2} ${by2 + 1.5} L ${bx1} ${by1 + 1.5} Z`;
        const [cx, cy] = proj((u0 + u1) / 2, (v0 + v1) / 2);

        result.push({
          id: `${rIdx}-${kIdx}`,
          topPath,
          lipPath,
          cx,
          cy: cy - 5,
          label: k.label || "",
          accent: k.accent,
          seq: k.seq,
          uCenter: (u0 + u1) / 2,
          widthFactor: k.w,
        });
      });
    });

    return result;
  }, []);

  // Fine-pointer subtle monitor glass reflection shift (no React re-render per mousemove)
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse" || !glintRef.current) return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
    glintRef.current.style.transform = `translate3d(${(nx * 26).toFixed(1)}px, 0, 0)`;
  };

  const onPointerLeave = () => {
    if (glintRef.current) {
      glintRef.current.style.transform = "translate3d(0px, 0, 0)";
    }
  };

  const deskMatOuter = useMemo(() => roundedMatPath(0.115, 0.25, 0.725, 0.875, 18), []);
  const deskMatStitch = useMemo(() => roundedMatPath(0.125, 0.268, 0.715, 0.858, 14), []);
  const kbTrayTop = useMemo(() => roundedMatPath(0.242, 0.432, 0.638, 0.798, 10), []);
  const kbTrayOuter = useMemo(() => {
    const p0 = proj(0.242, 0.798);
    const p1 = proj(0.638, 0.798);
    return `M ${p0[0]} ${p0[1] - 2} L ${p1[0]} ${p1[1] - 2} L ${p1[0]} ${p1[1] + 9} Q ${p1[0] - 4} ${p1[1] + 12} ${p1[0] - 12} ${p1[1] + 12} L ${p0[0] + 12} ${p0[1] + 12} Q ${p0[0] + 4} ${p0[1] + 12} ${p0[0]} ${p0[1] + 9} Z`;
  }, []);

  // Mouse center position on desk mat right of keyboard
  const [mouseX, mouseY] = proj(0.682, 0.63);
  const activeHint = activeObject ? ACTION_LABELS[activeObject](isMac) : null;

  return (
    <div
      ref={wrapperRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative w-full aspect-[1200/820] select-none"
    >
      {/* Subtle hover/focus action label kept clear of every interactive object */}
      <div
        aria-hidden="true"
        className={`pointer-events-none hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-card/92 px-3 py-1.5 font-mono text-[11px] font-medium text-foreground transition-opacity duration-150 absolute top-2 right-3 z-20 ${
          activeHint ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        <span>{activeHint || " "}</span>
      </div>

      {/* Main layered inline SVG */}
      <svg
        viewBox="0 0 1200 820"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        className="block w-full h-full overflow-visible"
      >
        <defs>
          {/* Ambient wall glow behind monitor */}
          <radialGradient id={id("wall-glow")} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor={isDarkTheme ? "#3A5F9E" : "#C4D6F0"} stopOpacity={isDarkTheme ? "0.28" : "0.42"} />
            <stop offset="52%" stopColor={isDarkTheme ? "#1D2A44" : "#E5ECF6"} stopOpacity={isDarkTheme ? "0.14" : "0.22"} />
            <stop offset="100%" stopColor={isDarkTheme ? "#101113" : "#FAF8F4"} stopOpacity="0" />
          </radialGradient>

          {/* Ground shadow beneath desk */}
          <radialGradient id={id("floor-shadow")} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity={isDarkTheme ? "0.62" : "0.22"} />
            <stop offset="65%" stopColor="#000000" stopOpacity={isDarkTheme ? "0.28" : "0.08"} />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Walnut tabletop gradient */}
          <linearGradient id={id("walnut-top")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDarkTheme ? "#3B281E" : "#5D3E2D"} />
            <stop offset="48%" stopColor={isDarkTheme ? "#2B1D16" : "#4A3124"} />
            <stop offset="100%" stopColor={isDarkTheme ? "#1F1410" : "#3A261B"} />
          </linearGradient>

          {/* Walnut front edge end-grain */}
          <linearGradient id={id("walnut-front")} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDarkTheme ? "#261912" : "#3C271B"} />
            <stop offset="30%" stopColor={isDarkTheme ? "#1A110C" : "#2D1D14"} />
            <stop offset="100%" stopColor={isDarkTheme ? "#120B08" : "#20140E"} />
          </linearGradient>

          {/* Desk mat */}
          <linearGradient id={id("mat-grad")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDarkTheme ? "#252932" : "#2E333D"} />
            <stop offset="100%" stopColor={isDarkTheme ? "#171A21" : "#21252D"} />
          </linearGradient>

          {/* Satin graphite metal */}
          <linearGradient id={id("graphite-bezel")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4A505C" />
            <stop offset="45%" stopColor="#262A32" />
            <stop offset="100%" stopColor="#181A20" />
          </linearGradient>

          <linearGradient id={id("metal-stand")} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#232730" />
            <stop offset="45%" stopColor="#454B57" />
            <stop offset="100%" stopColor="#1D2027" />
          </linearGradient>

          {/* Blue-hour Pokhara sky wallpaper */}
          <linearGradient id={id("sky-grad")} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0E1728" />
            <stop offset="52%" stopColor="#1A2C4A" />
            <stop offset="82%" stopColor="#2B4061" />
            <stop offset="100%" stopColor="#4D546B" />
          </linearGradient>

          {/* Warm horizon rim behind Machapuchare */}
          <radialGradient id={id("horizon-warm")} cx="64%" cy="88%" r="48%">
            <stop offset="0%" stopColor="#FF9657" stopOpacity="0.48" />
            <stop offset="50%" stopColor="#A85334" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1A2C4A" stopOpacity="0" />
          </radialGradient>

          {/* Monitor diagonal glass streak */}
          <linearGradient id={id("glass-sheen")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.09" />
            <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.025" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* Cool display reflection cast onto desk & keyboard */}
          <radialGradient id={id("screen-spill")} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#8DB8FF" stopOpacity={isDarkTheme ? "0.18" : "0.08"} />
            <stop offset="65%" stopColor="#5D84CC" stopOpacity={isDarkTheme ? "0.06" : "0.02"} />
            <stop offset="100%" stopColor="#5D84CC" stopOpacity="0" />
          </radialGradient>

          {/* Warm task-lamp soft pool mask & gradients */}
          <linearGradient id={id("lamp-beam-grad")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD29B" stopOpacity="0.42" />
            <stop offset="38%" stopColor="#FF9E5A" stopOpacity="0.18" />
            <stop offset="82%" stopColor="#FF823E" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#FF823E" stopOpacity="0" />
          </linearGradient>

          <radialGradient id={id("lamp-patch")} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD4A3" stopOpacity={isLampOn ? "0.42" : "0"} />
            <stop offset="52%" stopColor="#FF9952" stopOpacity={isLampOn ? "0.16" : "0"} />
            <stop offset="100%" stopColor="#FF823E" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={id("lamp-shade")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4F5563" />
            <stop offset="50%" stopColor="#2A2E38" />
            <stop offset="100%" stopColor="#181B22" />
          </linearGradient>

          <radialGradient id={id("lamp-bulb")} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF6E0" />
            <stop offset="60%" stopColor="#FFB86B" />
            <stop offset="100%" stopColor="#FF823E" />
          </radialGradient>

          {/* Glazed warm ivory ceramic mug */}
          <linearGradient id={id("mug-body")} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E7DDD0" />
            <stop offset="28%" stopColor="#FAF4EC" />
            <stop offset="68%" stopColor="#DDD0BE" />
            <stop offset="100%" stopColor="#B8A996" />
          </linearGradient>

          <linearGradient id={id("mug-inside")} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9E9080" />
            <stop offset="100%" stopColor="#E6DCCE" />
          </linearGradient>

          <radialGradient id={id("coffee-surface")} cx="42%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#4B2814" />
            <stop offset="60%" stopColor="#241106" />
            <stop offset="100%" stopColor="#140803" />
          </radialGradient>

          {/* Cork coaster */}
          <linearGradient id={id("cork")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9C724A" />
            <stop offset="100%" stopColor="#65462C" />
          </linearGradient>

          {/* Console shell */}
          <linearGradient id={id("console-shell")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B414E" />
            <stop offset="55%" stopColor="#252933" />
            <stop offset="100%" stopColor="#171A21" />
          </linearGradient>

          <linearGradient id={id("console-screen")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#172A1E" />
            <stop offset="100%" stopColor="#0C1710" />
          </linearGradient>

          {/* Mouse */}
          <linearGradient id={id("mouse-grad")} x1="20%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#454B58" />
            <stop offset="55%" stopColor="#262A33" />
            <stop offset="100%" stopColor="#16191F" />
          </linearGradient>

          {/* Book covers */}
          <linearGradient id={id("book-top")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#334154" />
            <stop offset="100%" stopColor="#1E2733" />
          </linearGradient>
          <linearGradient id={id("book-bottom")} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2C2623" />
            <stop offset="100%" stopColor="#1A1614" />
          </linearGradient>

          {/* Clip paths */}
          <clipPath id={id("desk-top-clip")}>
            <polygon points="180,395 1020,395 1160,705 40,705" />
          </clipPath>
          <clipPath id={id("screen-clip")}>
            <rect x="336" y="116" width="538" height="292" rx="10" />
          </clipPath>

          {/* Soft bounded blurs */}
          <filter id={id("soft-blur")} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <filter id={id("shadow-blur")} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* ━━ LAYER 1: Ambient wall glow (scroll-parallaxed up to 10px) ━━ */}
        <motion.g style={reducedMotion ? undefined : { y: wallGlowY }}>
          <ellipse cx="605" cy="285" rx="465" ry="235" fill={`url(#${id("wall-glow")})`} />
        </motion.g>

        {/* ━━ LAYER 2: Ground shadow & Walnut desk structure ━━ */}
        <ellipse cx="600" cy="765" rx="545" ry="44" fill={`url(#${id("floor-shadow")})`} />

        {/* Short dark recessed desk legs fading into floor shadow */}
        <path d="M 142 738 L 196 738 L 192 802 L 154 802 Z" fill={isDarkTheme ? "#121316" : "#221D1A"} opacity="0.92" />
        <path d="M 1004 738 L 1058 738 L 1046 802 L 1008 802 Z" fill={isDarkTheme ? "#121316" : "#221D1A"} opacity="0.92" />
        {/* Shadowed underside rail */}
        <polygon points="90,739 1110,739 1094,756 106,756" fill={isDarkTheme ? "#0C0D0F" : "#1A1411"} opacity="0.88" />

        {/* Walnut tabletop */}
        <polygon points="180,395 1020,395 1160,705 40,705" fill={`url(#${id("walnut-top")})`} />
        {/* Subtle curved walnut wood grain clipped to top plane */}
        <g clipPath={`url(#${id("desk-top-clip")})`} opacity={isCompact ? 0.22 : 0.42}>
          <path d="M 110 432 Q 480 412, 1080 438" stroke="#180F0A" strokeWidth="1.6" fill="none" />
          <path d="M 90 468 Q 520 486, 1110 462" stroke="#140C08" strokeWidth="1.2" fill="none" />
          <path d="M 70 518 Q 410 494, 720 526 T 1140 508" stroke="#5E402E" strokeWidth="1" opacity="0.55" fill="none" />
          <path d="M 55 572 Q 470 598, 1150 564" stroke="#160D09" strokeWidth="1.4" fill="none" />
          <path d="M 45 628 Q 560 606, 1155 636" stroke="#160D09" strokeWidth="1.1" fill="none" />
          <path d="M 42 674 Q 440 692, 1158 668" stroke="#5B3D2B" strokeWidth="0.9" opacity="0.5" fill="none" />
          {/* Rear edge micro bevel highlight */}
          <line x1="180" y1="396" x2="1020" y2="396" stroke="#B78A6C" strokeOpacity="0.24" strokeWidth="1.5" />
          {/* Cool display reflection spill across tabletop */}
          <ellipse cx="605" cy="520" rx="340" ry="118" fill={`url(#${id("screen-spill")})`} />
        </g>

        {/* Front walnut edge (34px thick) + bevel catching light */}
        <polygon points="40,705 1160,705 1160,739 40,739" fill={`url(#${id("walnut-front")})`} />
        <line x1="40" y1="705.5" x2="1160" y2="705.5" stroke="#C79E80" strokeOpacity="0.28" strokeWidth="1.6" />
        {/* End-grain lines */}
        <line x1="65" y1="718" x2="480" y2="720" stroke="#0C0705" strokeOpacity="0.45" strokeWidth="1" />
        <line x1="620" y1="726" x2="1120" y2="724" stroke="#0C0705" strokeOpacity="0.4" strokeWidth="1" />

        {/* Charcoal stitched desk mat */}
        <path d={deskMatOuter} fill="#08090C" opacity="0.34" transform="translate(3, 5)" />
        <path d={deskMatOuter} fill={`url(#${id("mat-grad")})`} stroke="#3B404C" strokeWidth="1" />
        <path
          d={deskMatStitch}
          fill="none"
          stroke="#6A7080"
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="5 5"
        />

        {/* Warm task lamp elliptical patch cast on left half of mat */}
        <ellipse
          cx="355"
          cy="558"
          rx="235"
          ry="118"
          fill={`url(#${id("lamp-patch")})`}
          style={{
            transition: reducedMotion ? "none" : "opacity 400ms cubic-bezier(0.22, 1, 0.36, 1)",
            opacity: isLampOn ? 1 : 0,
          }}
          className="pointer-events-none"
        />

        {/* ━━ LAYER 3: Single cable + Offset books (back right) ━━ */}
        <path
          d="M 595 402 C 590 426, 635 426, 668 395"
          fill="none"
          stroke="#15171D"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M 595 402 C 590 426, 635 426, 668 395"
          fill="none"
          stroke="#353944"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Offset hardcover books behind mug */}
        <g>
          {/* Contact shadow */}
          <polygon points="835,442 982,422 1020,478 864,498" fill="#000000" opacity="0.4" filter={`url(#${id("shadow-blur")})`} />
          {/* Bottom book */}
          <polygon points="830,432 978,414 1012,470 860,488" fill={`url(#${id("book-bottom")})`} stroke="#403733" strokeWidth="0.9" />
          <polygon points="860,488 1012,470 1012,482 860,500" fill="#DCD4C7" />
          <line x1="864" y1="493" x2="1008" y2="475" stroke="#B7AEA0" strokeWidth="0.8" />
          <polygon points="830,432 860,488 860,500 830,444" fill="#171311" />
          {/* Top slightly rotated book */}
          <polygon points="846,412 968,396 998,448 874,466" fill={`url(#${id("book-top")})`} stroke="#4A5A70" strokeWidth="0.9" />
          <polygon points="874,466 998,448 998,458 874,476" fill="#E6DFD2" />
          <line x1="878" y1="471" x2="994" y2="453" stroke="#BEB5A7" strokeWidth="0.8" />
          <polygon points="846,412 874,466 874,476 846,422" fill="#161D26" />
          {/* Slim orange bookmark ribbon */}
          <path d="M 936 462 L 946 460 L 952 486 L 944 480 L 939 487 Z" fill="#FF823E" />
          {/* Cover foil accent line */}
          <line x1="874" y1="428" x2="942" y2="419" stroke="#7A8BA3" strokeOpacity="0.45" strokeWidth="1.2" />
          <line x1="878" y1="436" x2="922" y2="430" stroke="#7A8BA3" strokeOpacity="0.28" strokeWidth="1" />
        </g>

        {/* ━━ LAYER 4: Wide satin graphite monitor (decorative, crisp) ━━ */}
        <g>
          {/* Base contact shadow */}
          <ellipse cx="610" cy="482" rx="108" ry="18" fill="#000000" opacity="0.46" filter={`url(#${id("shadow-blur")})`} />
          {/* Weighted beveled stand base */}
          <path
            d="M 526 472 L 684 472 L 700 486 Q 702 490 695 490 L 515 490 Q 508 490 510 486 Z"
            fill="#191C22"
            stroke="#444A57"
            strokeWidth="0.9"
          />
          <polygon points="526,472 684,472 695,484 515,484" fill={`url(#${id("metal-stand")})`} />
          {/* Neck column */}
          <path d="M 580 416 L 630 416 L 634 476 L 576 476 Z" fill={`url(#${id("metal-stand")})`} />
          <rect x="596" y="422" width="18" height="44" rx="3" fill="#17191F" opacity="0.45" />

          {/* Outer monitor body + thin metal rim */}
          <rect x="320" y="100" width="570" height="335" rx="18" fill="#181B21" stroke="#4D5463" strokeWidth="1.5" />
          <rect x="323" y="103" width="564" height="329" rx="16" fill={`url(#${id("graphite-bezel")})`} />
          {/* Subtle top metal rim glint */}
          <line x1="348" y1="101" x2="862" y2="101" stroke="#B7C0D0" strokeOpacity="0.42" strokeWidth="1.2" />
          {/* Bottom chin + subtle power LED */}
          <rect x="336" y="410" width="538" height="19" rx="4" fill="#191C22" />
          <circle cx="854" cy="419.5" r="2.2" fill="#82E3A0" opacity={isDarkTheme ? "0.85" : "0.7"} />
          <rect x="585" y="417" width="40" height="5" rx="2.5" fill="#2A2F39" />

          {/* Inset glass display clipped */}
          <g
            clipPath={`url(#${id("screen-clip")})`}
            style={{
              transition: reducedMotion ? "none" : "opacity 450ms cubic-bezier(0.22, 1, 0.36, 1) 120ms",
              opacity: entered || reducedMotion ? 1 : 0.25,
            }}
          >
            {/* Sky & Pokhara blue-hour Machapuchare wallpaper (parallaxed up to 10px) */}
            <rect x="336" y="116" width="538" height="292" fill={`url(#${id("sky-grad")})`} />
            <motion.g style={reducedMotion ? undefined : { y: wallpaperY }}>
              <rect x="336" y="116" width="538" height="300" fill={`url(#${id("horizon-warm")})`} />
              {/* Subtle distant stars */}
              {!isCompact && (
                <g fill="#E2EEFF" opacity="0.48">
                  <circle cx="388" cy="148" r="1" />
                  <circle cx="468" cy="134" r="0.9" />
                  <circle cx="764" cy="142" r="1.1" />
                  <circle cx="826" cy="164" r="0.9" />
                  <circle cx="722" cy="128" r="0.8" />
                </g>
              )}
              {/* Faint Annapurna range behind */}
              <path
                d="M 330 288 L 408 232 L 468 258 L 542 206 L 616 244 L 716 196 L 792 238 L 880 202 L 880 418 L 330 418 Z"
                fill="#1D2E4A"
                opacity="0.78"
              />
              {/* Iconic twin-peaked Machapuchare silhouette clearly visible around editor */}
              <path
                d="M 330 418 L 415 316 L 515 294 L 620 226 L 664 176 L 686 206 L 722 146 L 762 206 L 818 252 L 880 284 L 880 418 Z"
                fill="#0F1829"
              />
              {/* Subtle sunlit copper snow ridge edge */}
              <path
                d="M 664 176 L 686 206 L 722 146 L 762 206 L 818 252"
                fill="none"
                stroke="#FF9E64"
                strokeOpacity="0.62"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Snow face facet highlight */}
              <path
                d="M 722 146 L 762 206 L 732 224 L 714 190 Z"
                fill="#FFE0C2"
                opacity="0.1"
              />
            </motion.g>

            {/* Compact floating Code Editor window revealing Pokhara Machapuchare wallpaper */}
            <g>
              <rect x="358" y="196" width="424" height="192" rx="8" fill="#10141C" fillOpacity="0.93" stroke="#313B4E" strokeWidth="1" />
              {/* Title / Tab bar */}
              <rect x="358" y="196" width="424" height="22" rx="8" fill="#171C26" />
              <rect x="358" y="210" width="424" height="8" fill="#171C26" />
              <circle cx="372" cy="207" r="2.8" fill="#FF6B5A" opacity="0.82" />
              <circle cx="382" cy="207" r="2.8" fill="#F2BE54" opacity="0.82" />
              <circle cx="392" cy="207" r="2.8" fill="#5CCB7F" opacity="0.82" />
              {/* Active tab */}
              <rect x="412" y="199" width="108" height="19" rx="4" fill="#10141C" />
              <line x1="412" y1="199" x2="520" y2="199" stroke="#FF823E" strokeWidth="1.5" />
              {!isCompact && (
                <>
                  <text x="424" y="211.5" fill="#DCE2EE" fontSize="8.2" fontFamily="monospace">hero-showcase.tsx</text>
                  <text x="532" y="211.5" fill="#778298" fontSize="8.2" fontFamily="monospace">desk.tsx</text>
                </>
              )}

              {/* File rail */}
              <rect x="358" y="218" width="46" height="144" fill="#141821" />
              <line x1="404" y1="218" x2="404" y2="362" stroke="#252C3A" strokeWidth="1" />
              <g fill="#515A6E" opacity="0.78">
                <rect x="367" y="229" width="26" height="3.5" rx="1.75" />
                <rect x="371" y="240" width="23" height="3.5" rx="1.75" fill="#FF823E" opacity="0.85" />
                <rect x="371" y="251" width="20" height="3.5" rx="1.75" />
                <rect x="371" y="262" width="25" height="3.5" rx="1.75" />
                <rect x="367" y="276" width="22" height="3.5" rx="1.75" />
              </g>

              {/* Editor code lines (clean plausible TypeScript from portfolio) */}
              {!isCompact ? (
                <g fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="8.5">
                  <text x="414" y="236" fill="#546075">1</text>
                  <text x="428" y="236" fill="#C792EA">export default</text>
                  <text x="502" y="236" fill="#82AAFF"> function</text>
                  <text x="550" y="236" fill="#FAF8F4"> Home()</text>
                  <text x="590" y="236" fill="#8993A8"> {"{"}</text>

                  <text x="414" y="252" fill="#546075">2</text>
                  <text x="438" y="252" fill="#C792EA">const</text>
                  <text x="468" y="252" fill="#FAF8F4"> city</text>
                  <text x="495" y="252" fill="#8993A8"> =</text>
                  <text x="506" y="252" fill="#C3E88D"> &quot;Pokhara, Nepal&quot;</text>

                  <text x="414" y="268" fill="#546075">3</text>
                  <text x="438" y="268" fill="#C792EA">const</text>
                  <text x="468" y="268" fill="#FAF8F4"> peak</text>
                  <text x="495" y="268" fill="#8993A8"> =</text>
                  <text x="506" y="268" fill="#FF9E64"> &quot;Machapuchare&quot;</text>

                  <text x="414" y="284" fill="#546075">4</text>

                  <text x="414" y="300" fill="#546075">5</text>
                  <text x="438" y="300" fill="#C792EA">return</text>
                  <text x="474" y="300" fill="#8993A8"> (</text>

                  <text x="414" y="316" fill="#546075">6</text>
                  <text x="448" y="316" fill="#8993A8">&lt;</text>
                  <text x="455" y="316" fill="#82AAFF">Workspace</text>
                  <text x="506" y="316" fill="#FFCB6B"> lamp</text>
                  <text x="533" y="316" fill="#8993A8">=</text>
                  <text x="540" y="316" fill="#C3E88D">{isLampOn ? "{true}" : "{false}"}</text>
                  <text x="580" y="316" fill="#8993A8"> /&gt;</text>

                  <text x="414" y="332" fill="#546075">7</text>
                  <text x="438" y="332" fill="#8993A8">)</text>

                  <text x="414" y="348" fill="#546075">8</text>
                  <text x="428" y="348" fill="#8993A8">{"}"}</text>
                </g>
              ) : (
                <g opacity="0.9">
                  <rect x="418" y="232" width="112" height="4.5" rx="2.25" fill="#C792EA" />
                  <rect x="428" y="248" width="142" height="4.5" rx="2.25" fill="#C3E88D" />
                  <rect x="428" y="264" width="118" height="4.5" rx="2.25" fill="#FF9E64" />
                  <rect x="428" y="286" width="160" height="4.5" rx="2.25" fill="#82AAFF" />
                  <rect x="418" y="308" width="44" height="4.5" rx="2.25" fill="#8993A8" />
                </g>
              )}

              {/* Terminal strip */}
              <rect x="358" y="362" width="424" height="26" fill="#0E1219" />
              <line x1="358" y1="362" x2="782" y2="362" stroke="#252C3A" strokeWidth="1" />
              <circle cx="372" cy="375" r="2.3" fill="#64D28A" />
              <rect x="382" y="372.5" width="90" height="4.5" rx="2.25" fill="#4F5A6E" />
              {!isCompact && (
                <text x="676" y="378" fill="#64D28A" fontSize="7.8" fontFamily="monospace">ready · 0 errors</text>
              )}
            </g>

            {/* Restrained diagonal glass reflection (shifts slightly on fine pointers) */}
            <g
              ref={glintRef}
              style={{
                transition: reducedMotion ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <polygon points="336,116 530,116 408,408 336,408" fill={`url(#${id("glass-sheen")})`} />
              <polygon points="562,116 616,116 494,408 440,408" fill={`url(#${id("glass-sheen")})`} opacity="0.55" />
            </g>
          </g>
        </g>

        {/* ━━ LAYER 5: Articulated task lamp (left) — interactive ━━ */}
        <g
          className="pointer-events-none"
          style={{
            filter: activeObject === "lamp" ? "drop-shadow(0 0 12px rgba(255,130,62,0.38))" : "none",
            transition: reducedMotion ? "none" : "filter 200ms ease",
          }}
        >
          {/* Base contact shadow */}
          <ellipse cx="212" cy="497" rx="68" ry="18" fill="#000000" opacity="0.48" filter={`url(#${id("shadow-blur")})`} />
          {/* Heavy oval base */}
          <ellipse cx="205" cy="492" rx="58" ry="16" fill="#171A21" stroke="#3F4552" strokeWidth="1" />
          <ellipse cx="205" cy="488" rx="54" ry="14" fill="#2A2F3A" stroke="#505766" strokeWidth="0.9" />
          <ellipse cx="195" cy="484" rx="18" ry="4" fill="#FFFFFF" opacity="0.08" />

          {/* Power cord from base */}
          <path d="M 156 488 C 122 486, 114 452, 132 426 C 148 402, 170 398, 184 395" fill="none" stroke="#14161B" strokeWidth="3.5" strokeLinecap="round" />

          {/* Lower articulated arm */}
          <line x1="205" y1="484" x2="146" y2="338" stroke="#1B1E25" strokeWidth="10" strokeLinecap="round" />
          <line x1="205" y1="484" x2="146" y2="338" stroke="#4D5463" strokeWidth="2.2" strokeLinecap="round" transform="translate(-1.5,0)" />
          {/* Spring cable hint */}
          <path d="M 212 460 Q 178 402 154 352" fill="none" stroke="#2D323E" strokeWidth="1.8" strokeDasharray="3 3" />

          {/* Upper articulated arm */}
          <line x1="146" y1="338" x2="226" y2="196" stroke="#1E222B" strokeWidth="8.5" strokeLinecap="round" />
          <line x1="146" y1="338" x2="226" y2="196" stroke="#565E70" strokeWidth="1.8" strokeLinecap="round" transform="translate(-1.2,0)" />

          {/* Visible hinge screws */}
          <circle cx="205" cy="484" r="6" fill="#2D323D" stroke="#646C7E" strokeWidth="1" />
          <circle cx="205" cy="484" r="2.2" fill="#9E7654" />
          <circle cx="146" cy="338" r="8" fill="#242933" stroke="#666F82" strokeWidth="1.1" />
          <circle cx="146" cy="338" r="3" fill="#B58962" />

          {/* Pivoting shade head about hinge (226, 196) */}
          <motion.g
            key={`lamp-head-${lampPressCount}`}
            initial={false}
            animate={
              lampPressCount > 0 && !reducedMotion
                ? { rotate: [0, 3, 0] }
                : { rotate: 0 }
            }
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "226px 196px" }}
          >
            {/* Soft masked light beam cone (no hard triangle!) */}
            <path
              d="M 232 232 L 320 202 L 540 538 Q 370 622 190 546 Z"
              fill={`url(#${id("lamp-beam-grad")})`}
              filter={`url(#${id("soft-blur")})`}
              style={{
                transition: reducedMotion ? "none" : "opacity 400ms cubic-bezier(0.22, 1, 0.36, 1)",
                opacity: isLampOn ? 0.72 : 0,
              }}
              className="pointer-events-none"
            />

            {/* Shade cap + neck */}
            <path d="M 218 188 L 246 176 L 260 198 L 230 212 Z" fill="#252933" stroke="#535B6B" strokeWidth="1" />

            {/* Tactile top switch — presses 2px */}
            <motion.rect
              x="224"
              y="174"
              width="14"
              height="9"
              rx="3"
              fill={isLampOn ? "#FF823E" : "#565E6E"}
              initial={false}
              animate={
                lampPressCount > 0 && !reducedMotion
                  ? { y: [0, 2, 0] }
                  : { y: 0 }
              }
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Turned metal lamp shade */}
            <path
              d="M 222 194 Q 252 178 278 192 L 322 224 Q 272 252 224 236 Z"
              fill={`url(#${id("lamp-shade")})`}
              stroke="#5A6375"
              strokeWidth="1"
            />
            {/* Warm inner reflector */}
            <ellipse
              cx="274"
              cy="231"
              rx="49"
              ry="14"
              transform="rotate(-17 274 231)"
              fill={isLampOn ? "#FFE1BA" : "#22252E"}
              style={{
                transition: reducedMotion ? "none" : "fill 380ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
            {/* Bulb core */}
            <ellipse
              cx="270"
              cy="228"
              rx="18"
              ry="8"
              transform="rotate(-17 270 228)"
              fill={isLampOn ? `url(#${id("lamp-bulb")})` : "#454B58"}
              style={{
                transition: reducedMotion ? "none" : "opacity 380ms ease",
                opacity: isLampOn ? 1 : 0.65,
              }}
            />
            {/* Narrow metallic rim highlight */}
            <path
              d="M 226 196 Q 254 182 276 194"
              fill="none"
              stroke="#BCC6D9"
              strokeOpacity="0.4"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </motion.g>
          {/* Hinge screw over shade */}
          <circle cx="226" cy="196" r="6" fill="#2A2F3A" stroke="#6E778B" strokeWidth="1" />
          <circle cx="226" cy="196" r="2.2" fill="#C49266" />
        </g>

        {/* ━━ LAYER 6: Mechanical keyboard & contoured mouse — interactive ━━ */}
        <g
          className="pointer-events-none"
          style={{
            filter: activeObject === "keyboard" ? "drop-shadow(0 0 12px rgba(255,130,62,0.34))" : "none",
            transition: reducedMotion ? "none" : "filter 200ms ease",
          }}
        >
          {/* Keyboard contact shadow */}
          <path d={kbTrayTop} fill="#000000" opacity="0.52" transform="translate(3, 14)" filter={`url(#${id("shadow-blur")})`} />
          {/* Keyboard beveled tray */}
          <path d={kbTrayOuter} fill="#14161B" stroke="#393E4A" strokeWidth="0.9" />
          <path d={kbTrayTop} fill="#1F232B" stroke="#454B5A" strokeWidth="1.1" />

          {/* Staggered projected keycaps */}
          {keys.map((k) => {
            const isSeq = k.seq !== undefined;
            const warmHit = isLampOn && k.uCenter < 0.44;
            const fill = k.accent
              ? "#FF823E"
              : warmHit
              ? "#3A3634"
              : "#2F3440";
            const lipFill = k.accent ? "#B8531E" : "#181B22";
            const stroke = k.accent
              ? "#FFA878"
              : warmHit
              ? "#7E6755"
              : "#4A5263";
            const labelFill = k.accent ? "#15100C" : "#D4DBE8";

            const keyContent = (
              <g key={k.id}>
                <path d={k.lipPath} fill={lipFill} />
                <path d={k.topPath} fill={fill} stroke={stroke} strokeWidth="0.7" />
                {!isCompact && k.label && (
                  <text
                    x={k.cx}
                    y={k.cy + 2.3}
                    textAnchor="middle"
                    fill={labelFill}
                    fontSize={k.widthFactor > 1.5 ? "5.6" : "6.2"}
                    fontWeight={k.accent ? "700" : "500"}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    opacity={k.accent ? 0.96 : 0.88}
                  >
                    {k.label}
                  </text>
                )}
              </g>
            );

            if (isSeq && !reducedMotion) {
              return (
                <motion.g
                  key={`${k.id}-${keyboardPressCount}`}
                  initial={false}
                  animate={keyboardPressCount > 0 ? { y: [0, 3.5, 0] } : { y: 0 }}
                  transition={{
                    duration: 0.16,
                    delay: (k.seq ?? 0) * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {keyContent}
                </motion.g>
              );
            }
            return keyContent;
          })}

          {/* Contoured wireless mouse right of keyboard */}
          <g transform={`translate(${mouseX}, ${mouseY}) rotate(-6)`}>
            <ellipse cx="4" cy="14" rx="28" ry="38" fill="#000000" opacity="0.45" filter={`url(#${id("shadow-blur")})`} />
            <ellipse cx="0" cy="4" rx="25" ry="38" fill="#171920" />
            <ellipse cx="0" cy="0" rx="24" ry="36" fill={`url(#${id("mouse-grad")})`} stroke="#4C5465" strokeWidth="0.9" />
            {/* Center button seam */}
            <line x1="0" y1="-34" x2="0" y2="-4" stroke="#15171C" strokeWidth="1.2" />
            <path d="M -22 -4 Q 0 -1 22 -4" fill="none" stroke="#181A21" strokeWidth="0.9" />
            {/* Scroll wheel */}
            <rect x="-2.5" y="-22" width="5" height="12" rx="2.5" fill="#14161B" stroke="#5A6375" strokeWidth="0.7" />
            {/* Soft top highlight */}
            <ellipse cx="-8" cy="-12" rx="5" ry="14" fill="#FFFFFF" opacity="0.06" transform="rotate(-10 -8 -12)" />
          </g>
        </g>

        {/* ━━ LAYER 7: Warm ivory ceramic coffee mug on cork coaster — interactive ━━ */}
        <g
          className="pointer-events-none"
          style={{
            filter: activeObject === "coffee" ? "drop-shadow(0 0 12px rgba(255,130,62,0.36))" : "none",
            transition: reducedMotion ? "none" : "filter 200ms ease",
          }}
        >
          {/* Coaster contact shadow */}
          <ellipse cx="940" cy="566" rx="52" ry="18" fill="#000000" opacity="0.44" filter={`url(#${id("shadow-blur")})`} />
          {/* Speckled cork coaster */}
          <ellipse cx="935" cy="562" rx="48" ry="15" fill="#4A321F" />
          <ellipse cx="935" cy="558" rx="48" ry="14.5" fill={`url(#${id("cork")})`} stroke="#B2875C" strokeWidth="0.7" />
          <g fill="#51361F" opacity="0.55">
            <circle cx="904" cy="559" r="1.4" />
            <circle cx="964" cy="556" r="1.2" />
            <circle cx="916" cy="565" r="1.1" />
            <circle cx="952" cy="564" r="1.3" />
          </g>

          {/* Animated mug shadow shifting subtly when lifted */}
          <motion.ellipse
            key={`mug-sh-${coffeeDrinkCount}`}
            cx="937"
            cy="558"
            rx="34"
            ry="11"
            fill="#000000"
            initial={false}
            animate={
              coffeeDrinkCount > 0 && !reducedMotion
                ? { opacity: [0.4, 0.22, 0.4], rx: [34, 29, 34] }
                : { opacity: 0.4, rx: 34 }
            }
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Translucent curling steam behind rim */}
          <g
            style={{
              opacity: animateAmbient && !reducedMotion ? 1 : 0.38,
            }}
          >
            <path
              d="M 922 478 C 912 456, 932 440, 920 416 C 913 402, 924 388, 920 376"
              fill="none"
              stroke={isDarkTheme ? "#FAF8F4" : "#5B606A"}
              strokeOpacity="0.28"
              strokeWidth="2.4"
              strokeLinecap="round"
              className={animateAmbient && !reducedMotion ? "desk-steam-1" : undefined}
            />
            <path
              d="M 946 476 C 956 452, 936 436, 949 412 C 956 398, 944 386, 948 372"
              fill="none"
              stroke={isDarkTheme ? "#FAF8F4" : "#5B606A"}
              strokeOpacity="0.2"
              strokeWidth="2"
              strokeLinecap="round"
              className={animateAmbient && !reducedMotion ? "desk-steam-2" : undefined}
            />
          </g>

          {/* Animated mug body lifting & tilting 5° around its base */}
          <motion.g
            key={`mug-body-${coffeeDrinkCount}`}
            initial={false}
            animate={
              coffeeDrinkCount > 0 && !reducedMotion
                ? { y: [0, -8, 0], rotate: [0, -5, 0] }
                : { y: 0, rotate: 0 }
            }
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "935px 552px" }}
          >
            {/* Thick hollow C-handle */}
            <path
              d="M 966 498 C 998 494, 998 540, 965 538"
              fill="none"
              stroke="#BFAEA0"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 966 498 C 998 494, 998 540, 965 538"
              fill="none"
              stroke="#F3ECE2"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M 968 504 C 986 502, 986 532, 968 532"
              fill="none"
              stroke="#241914"
              strokeOpacity="0.32"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Cylindrical glazed ceramic body */}
            <path
              d="M 902 486 L 902 542 A 33 11 0 0 0 968 542 L 968 486 Z"
              fill={`url(#${id("mug-body")})`}
            />
            {/* Thin warm orange glaze band near rim */}
            <path
              d="M 902 500 A 33 10.5 0 0 0 968 500 L 968 506 A 33 10.5 0 0 1 902 506 Z"
              fill="#FF823E"
              opacity="0.88"
            />
            {/* Broad ceramic highlight on lamp-facing side */}
            <path
              d="M 910 492 L 910 538 A 28 8 0 0 0 924 544 L 924 496 Z"
              fill="#FFFFFF"
              opacity="0.24"
            />

            {/* Double elliptical rim */}
            <ellipse cx="935" cy="486" rx="33" ry="11" fill="#F6EFE6" stroke="#C8BAA8" strokeWidth="0.9" />
            <ellipse cx="935" cy="486.5" rx="28" ry="8.5" fill={`url(#${id("mug-inside")})`} />
            {/* Coffee surface + crescent reflection */}
            <ellipse cx="935" cy="488.5" rx="26.5" ry="7.2" fill={`url(#${id("coffee-surface")})`} />
            <path
              d="M 916 487.5 A 20 5 0 0 1 944 484.5"
              fill="none"
              stroke="#E8C6A2"
              strokeOpacity="0.48"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Expanding ripple ring on click */}
            {coffeeDrinkCount > 0 && !reducedMotion && (
              <motion.ellipse
                key={`ripple-${coffeeDrinkCount}`}
                cx="935"
                cy="488.5"
                fill="none"
                stroke="#FFD7AE"
                strokeWidth="1.2"
                initial={{ rx: 4, ry: 1.5, opacity: 0.7 }}
                animate={{ rx: 24, ry: 6.2, opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </motion.g>
        </g>

        {/* ━━ LAYER 8: Handheld Snake Console (foreground right) — interactive ━━ */}
        <g
          transform="translate(992, 650) rotate(-9)"
          className="pointer-events-none"
          style={{
            filter: activeObject === "console" ? "drop-shadow(0 0 12px rgba(255,130,62,0.4))" : "none",
            transition: reducedMotion ? "none" : "filter 200ms ease",
          }}
        >
          {/* Contact shadow */}
          <rect x="-78" y="-44" width="156" height="96" rx="20" fill="#000000" opacity="0.52" transform="translate(5, 10)" filter={`url(#${id("shadow-blur")})`} />
          {/* Lower bevel edge */}
          <rect x="-76" y="-42" width="152" height="92" rx="18" fill="#13161C" stroke="#363B47" strokeWidth="1" />
          {/* Main graphite handheld shell */}
          <rect x="-76" y="-49" width="152" height="92" rx="18" fill={`url(#${id("console-shell")})`} stroke="#545C6E" strokeWidth="1.1" />
          {/* Top edge light highlight */}
          <line x1="-58" y1="-48" x2="58" y2="-48" stroke="#A6B0C4" strokeOpacity="0.35" strokeWidth="1.2" />

          {/* Recessed screen bezel */}
          <rect x="-36" y="-36" width="72" height="58" rx="7" fill="#101318" stroke="#3A404D" strokeWidth="0.9" />
          <motion.rect
            key={`lcd-${consolePressCount}`}
            x="-31"
            y="-31"
            width="62"
            height="48"
            rx="4"
            fill={`url(#${id("console-screen")})`}
            initial={false}
            animate={
              consolePressCount > 0 && !reducedMotion
                ? { opacity: [1, 0.72, 1] }
                : { opacity: 1 }
            }
            transition={{ duration: 0.28 }}
          />
          {/* Decorative green pixel Snake preview */}
          <g fill="#5FE38C">
            <rect x="-20" y="-12" width="7" height="7" rx="1" />
            <rect x="-12" y="-12" width="7" height="7" rx="1" />
            <rect x="-4" y="-12" width="7" height="7" rx="1" />
            <rect x="-4" y="-4" width="7" height="7" rx="1" />
            <rect x="4" y="-4" width="7" height="7" rx="1" />
            <rect x="12" y="-4" width="7" height="7" rx="1" fill="#8BF5AE" />
          </g>
          {/* Apple pixel */}
          <rect x="18" y="-20" width="6" height="6" rx="1.5" fill="#FF823E" />
          {/* Subtle glass glint */}
          <polygon points="-31,-31 -8,-31 -22,17 -31,17" fill="#FFFFFF" opacity="0.06" />

          {/* Left cross D-pad */}
          <g transform="translate(-54, -4)">
            <rect x="-12" y="-4" width="24" height="8" rx="2" fill="#181B22" stroke="#454C5C" strokeWidth="0.7" />
            <rect x="-4" y="-12" width="8" height="24" rx="2" fill="#181B22" stroke="#454C5C" strokeWidth="0.7" />
            <circle cx="0" cy="0" r="2.2" fill="#0F1116" />
          </g>

          {/* Right orange A/B action buttons */}
          <g transform="translate(54, -4)">
            <circle cx="6" cy="-7" r="6" fill="#A64818" />
            <motion.circle
              key={`btn-a-${consolePressCount}`}
              cx="6"
              cy="-8.5"
              r="5.6"
              fill="#FF823E"
              initial={false}
              animate={
                consolePressCount > 0 && !reducedMotion
                  ? { y: [0, 1.8, 0] }
                  : { y: 0 }
              }
              transition={{ duration: 0.16 }}
            />
            <circle cx="-7" cy="6" r="6" fill="#A64818" />
            <circle cx="-7" cy="4.5" r="5.6" fill="#FF823E" />
          </g>

          {/* Tiny speaker slots */}
          <g fill="#0E1015" opacity="0.85">
            <rect x="44" y="21" width="16" height="2" rx="1" />
            <rect x="44" y="26" width="16" height="2" rx="1" />
            <rect x="44" y="31" width="16" height="2" rx="1" />
          </g>
          {/* Power dot */}
          <circle cx="-54" cy="24" r="2" fill="#5FE38C" opacity="0.85" />
        </g>
      </svg>

      {/* Accessible native button overlay mapped cleanly onto the 4 interactive objects */}
      {HIT_ZONES.map((zone) => (
        <button
          key={zone.id}
          type="button"
          onClick={() => onActivate(zone.id)}
          onMouseEnter={() => onActiveChange(zone.id)}
          onMouseLeave={() => onActiveChange(null)}
          onFocus={() => onActiveChange(zone.id)}
          onBlur={() => onActiveChange(null)}
          aria-label={zone.label}
          style={{
            left: zone.left,
            top: zone.top,
            width: zone.width,
            height: zone.height,
          }}
          className="absolute z-10 min-w-[44px] min-h-[44px] rounded-2xl bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
        />
      ))}
    </div>
  );
}
