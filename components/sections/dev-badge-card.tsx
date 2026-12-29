"use client";

import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Blocks,
  Check,
  ChevronDown,
  Cloud,
  Cpu,
  Layers,
  RotateCw,
  Sparkles,
  User,
} from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface DevBadgeCardProps {
  avatarUrl?: string | null;
  location?: string;
}

const DEV_CLASS_OPTIONS = [
  { label: "Frontend Wizard", hint: "UI & Motion", icon: Sparkles },
  { label: "Fullstack Architect", hint: "APIs & Systems", icon: Layers },
  { label: "System Daemon", hint: "Low-level & CLI", icon: Cpu },
  { label: "DevOps Specialist", hint: "Cloud & Infra", icon: Cloud },
  { label: "Web3 Hacker", hint: "Contracts & dApps", icon: Blocks },
] as const;

const TOTAL_BADGES = 5;
const MAX_PULL_DEG = 20;
const MAX_PULL_DOWN_PX = 18;
const MAX_TILT_DEG = 4;

/**
 * Image-led interactive conference badge suspended by a polished steel swivel hook
 * visibly threaded through a real punched circular opening (via CSS radial mask).
 * Uses a lightweight damped pendulum RAF solver seeded with actual drag release velocity,
 * zero React state updates per frame, and strict reduced-motion / keyboard support.
 */
export default function DevBadgeCard({
  location = "Pokhara, Nepal",
}: DevBadgeCardProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `${uid}-${name}`;

  const reducedMotion = useReducedMotion();

  // DOM refs for direct zero-rerender 60fps transform updates
  const stageRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const loopBendRef = useRef<SVGPathElement>(null);
  const cardTiltRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const frontDepthRef = useRef<HTMLDivElement>(null);
  const logoDepthRef = useRef<HTMLDivElement>(null);
  const roleDepthRef = useRef<HTMLDivElement>(null);
  const footerDepthRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const flipBtnRef = useRef<HTMLButtonElement>(null);

  // Physics state (refs only — zero re-render churn)
  const rafRef = useRef<number | null>(null);
  const inViewRef = useRef(true);
  const angleRef = useRef(0); // degrees around top anchor
  const angVelRef = useRef(0); // deg/sec
  const pullYRef = useRef(0); // px downward stretch
  const pullYVelRef = useRef(0); // px/sec
  const draggingRef = useRef(false);
  const grabStartXRef = useRef(0);
  const grabStartYRef = useRef(0);
  const startAngleRef = useRef(0);
  const startPullYRef = useRef(0);
  const lastSampleRef = useRef<{ x: number; t: number }[]>([]);
  const lastFrameTimeRef = useRef(0);
  const enteredRef = useRef(false);
  const hasFlippedOnceRef = useRef(false);

  const [isFlipped, setIsFlipped] = useState(false);
  const [canHover, setCanHover] = useState(false);
  const [guestName, setGuestName] = useState("Guest Developer");
  const [devClass, setDevClass] = useState<string>("Frontend Wizard");
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [showProgress, setShowProgress] = useState(false);
  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const classDropdownRef = useRef<HTMLDivElement>(null);
  const classTriggerRef = useRef<HTMLButtonElement>(null);

  const activeClassOption =
    DEV_CLASS_OPTIONS.find((opt) => opt.label === devClass) ?? DEV_CLASS_OPTIONS[0];
  const ActiveClassIcon = activeClassOption.icon;

  const initials = (guestName.trim() || "Guest Developer")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "GD";

  useEffect(() => {
    if (!isFlipped) setClassMenuOpen(false);
  }, [isFlipped]);

  useEffect(() => {
    if (!classMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (classDropdownRef.current && !classDropdownRef.current.contains(e.target as Node)) {
        setClassMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setClassMenuOpen(false);
        classTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [classMenuOpen]);

  const cleanLocation = location.replace(/,\s*/g, ", ").trim() || "Pokhara, Nepal";

  // Apply pendulum transform to hanging assembly + subtle loop bend
  const applySwingTransform = (angle: number, pullY: number) => {
    if (swingRef.current) {
      swingRef.current.style.transform = `translate3d(0px, ${pullY.toFixed(2)}px, 0px) rotate(${angle.toFixed(3)}deg)`;
    }
    if (loopBendRef.current) {
      // Subtle bend in upper dark loop proportional to sideways pull
      const bend = Math.max(-10, Math.min(10, -angle * 0.48));
      loopBendRef.current.setAttribute(
        "d",
        `M 60 0 Q ${(60 + bend * 0.6).toFixed(1)} 28, 60 54`
      );
    }
  };

  const stopPhysics = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const startPendulum = () => {
    if (reducedMotion || !inViewRef.current) {
      angleRef.current = 0;
      angVelRef.current = 0;
      pullYRef.current = 0;
      pullYVelRef.current = 0;
      applySwingTransform(0, 0);
      return;
    }
    stopPhysics();
    lastFrameTimeRef.current = performance.now();

    const stiffness = 26; // natural pendulum frequency
    const damping = 3.2; // settles over ~2-3 diminishing swings
    const yStiffness = 120;
    const yDamping = 14;

    const tick = (now: number) => {
      if (draggingRef.current || !inViewRef.current) {
        rafRef.current = null;
        return;
      }
      const dt = Math.min(0.032, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      // Damped harmonic integration for pendulum angle (bounded so it never covers bio)
      const acc = -stiffness * angleRef.current - damping * angVelRef.current;
      angVelRef.current += acc * dt;
      angleRef.current = Math.max(-24, Math.min(24, angleRef.current + angVelRef.current * dt));
      if (Math.abs(angleRef.current) >= 24) {
        angVelRef.current *= -0.45;
      }

      // Elastic return for downward tether stretch
      const yAcc = -yStiffness * pullYRef.current - yDamping * pullYVelRef.current;
      pullYVelRef.current += yAcc * dt;
      pullYRef.current += pullYVelRef.current * dt;

      applySwingTransform(angleRef.current, pullYRef.current);

      const settled =
        Math.abs(angleRef.current) < 0.04 &&
        Math.abs(angVelRef.current) < 0.25 &&
        Math.abs(pullYRef.current) < 0.08 &&
        Math.abs(pullYVelRef.current) < 0.5;

      if (settled) {
        angleRef.current = 0;
        angVelRef.current = 0;
        pullYRef.current = 0;
        pullYVelRef.current = 0;
        applySwingTransform(0, 0);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  // Load persisted visitor pass & achievements
  useEffect(() => {
    try {
      const savedName = localStorage.getItem("visitor-pass-name");
      const savedClass = localStorage.getItem("visitor-pass-class");
      if (savedName) setGuestName(savedName.slice(0, 24));
      if (savedClass && DEV_CLASS_OPTIONS.some((opt) => opt.label === savedClass)) {
        setDevClass(savedClass);
      }
    } catch {}

    const checkBadges = () => {
      try {
        const saved = localStorage.getItem("unlocked-achievements");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setUnlockedCount(parsed.length);
        } else {
          setUnlockedCount(0);
        }
      } catch {}
    };
    checkBadges();
    window.addEventListener("achievement-unlock", checkBadges);
    window.addEventListener("storage", checkBadges);
    return () => {
      window.removeEventListener("achievement-unlock", checkBadges);
      window.removeEventListener("storage", checkBadges);
    };
  }, []);

  // Fine-pointer capability detection
  useEffect(() => {
    if (reducedMotion) {
      setCanHover(false);
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [reducedMotion]);

  // First-entry settle + pause RAF when offscreen
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
        if (!entry.isIntersecting) {
          stopPhysics();
          return;
        }
        if (!enteredRef.current) {
          enteredRef.current = true;
          if (!reducedMotion) {
            // Visible initial drop (26px) + gentle release swing (~900ms)
            angleRef.current = -4.2;
            angVelRef.current = 12;
            pullYRef.current = -22;
            pullYVelRef.current = 40;
            applySwingTransform(angleRef.current, pullYRef.current);
            startPendulum();
          }
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      stopPhysics();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // Focus management after flipping
  useEffect(() => {
    if (!hasFlippedOnceRef.current) return;
    const t = setTimeout(
      () => {
        if (isFlipped) {
          nameInputRef.current?.focus({ preventScroll: true });
        } else {
          flipBtnRef.current?.focus({ preventScroll: true });
        }
      },
      reducedMotion ? 20 : 280
    );
    return () => clearTimeout(t);
  }, [isFlipped, reducedMotion]);

  const resetTilt = () => {
    if (cardTiltRef.current) {
      cardTiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
    if (glareRef.current) {
      glareRef.current.style.transform = "translate3d(0px, 0px, 0px)";
      glareRef.current.style.opacity = "0.28";
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = "translate3d(0px, 16px, 0px)";
    }
    [frontDepthRef, logoDepthRef, roleDepthRef, footerDepthRef].forEach((r) => {
      if (r.current) r.current.style.transform = "translate3d(0px, 0px, 0px)";
    });
  };

  // Drag handlers (horizontal swing + limited downward pull; touch vertical scroll preserved)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFlipped || reducedMotion || e.button !== 0) return;
    stopPhysics();
    resetTilt();
    draggingRef.current = true;
    grabStartXRef.current = e.clientX;
    grabStartYRef.current = e.clientY;
    startAngleRef.current = angleRef.current;
    startPullYRef.current = pullYRef.current;
    lastSampleRef.current = [{ x: e.clientX, t: performance.now() }];
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Active drag — pull badge sideways keeping grab point under pointer within bounds
    if (draggingRef.current && !isFlipped && !reducedMotion) {
      const dx = e.clientX - grabStartXRef.current;
      const dy = e.clientY - grabStartYRef.current;
      // Right drag swings bottom right (negative CSS rotate around top pivot)
      const nextAngle = Math.max(
        -MAX_PULL_DEG,
        Math.min(MAX_PULL_DEG, startAngleRef.current - dx * 0.145)
      );
      const nextPullY = Math.max(
        -4,
        Math.min(MAX_PULL_DOWN_PX, startPullYRef.current + dy * 0.16)
      );
      angleRef.current = nextAngle;
      pullYRef.current = nextPullY;
      applySwingTransform(nextAngle, nextPullY);

      const now = performance.now();
      const samples = lastSampleRef.current;
      samples.push({ x: e.clientX, t: now });
      while (samples.length > 5 && now - samples[0].t > 110) {
        samples.shift();
      }
      return;
    }

    // Fine-pointer hover tilt (up to 4°) + satin glare + 1–3px text depth
    if (!canHover || isFlipped || e.pointerType !== "mouse" || !inViewRef.current) return;
    const rect = cardTiltRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));

    if (cardTiltRef.current) {
      cardTiltRef.current.style.transform = `rotateX(${(-ny * MAX_TILT_DEG * 2).toFixed(2)}deg) rotateY(${(nx * MAX_TILT_DEG * 2).toFixed(2)}deg)`;
    }
    if (glareRef.current) {
      glareRef.current.style.transform = `translate3d(${(nx * 28).toFixed(1)}px, ${(ny * 20).toFixed(1)}px, 0px)`;
      glareRef.current.style.opacity = "0.42";
    }
    if (shadowRef.current) {
      shadowRef.current.style.transform = `translate3d(${(-nx * 18).toFixed(1)}px, ${(16 - ny * 10).toFixed(1)}px, 0px)`;
    }
    if (logoDepthRef.current) {
      logoDepthRef.current.style.transform = `translate3d(${(nx * 2.5).toFixed(1)}px, ${(ny * 2).toFixed(1)}px, 0px)`;
    }
    if (roleDepthRef.current) {
      roleDepthRef.current.style.transform = `translate3d(${(nx * 5.2).toFixed(1)}px, ${(ny * 3.2).toFixed(1)}px, 0px)`;
    }
    if (footerDepthRef.current) {
      footerDepthRef.current.style.transform = `translate3d(${(nx * 3.0).toFixed(1)}px, ${(ny * 2).toFixed(1)}px, 0px)`;
    }
  };

  const releaseDrag = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
    }
    if (reducedMotion) {
      angleRef.current = 0;
      pullYRef.current = 0;
      applySwingTransform(0, 0);
      return;
    }

    // Seed pendulum angular velocity from real flick release speed
    const samples = lastSampleRef.current;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = Math.max(0.016, (last.t - first.t) / 1000);
      const vx = (last.x - first.x) / dt; // px/sec
      // Convert horizontal flick speed into deg/sec, bounded realistically
      angVelRef.current = Math.max(-190, Math.min(190, -vx * 0.145));
    } else {
      angVelRef.current = 0;
    }
    pullYVelRef.current = 0;
    startPendulum();
  };

  const handleToggleFlip = () => {
    hasFlippedOnceRef.current = true;
    stopPhysics();
    resetTilt();
    angleRef.current = 0;
    pullYRef.current = 0;
    applySwingTransform(0, 0);
    setIsFlipped((prev) => !prev);
  };

  const handleNameChange = (value: string) => {
    setGuestName(value);
    try {
      localStorage.setItem("visitor-pass-name", value);
    } catch {}
  };

  const handleClassChange = (value: string) => {
    setDevClass(value);
    try {
      localStorage.setItem("visitor-pass-class", value);
    } catch {}
  };

  const explorationPct = Math.min(100, Math.round((unlockedCount / TOTAL_BADGES) * 100));
  const displayGuestName = guestName.trim() || "Guest Developer";

  return (
    <div className="relative flex flex-col items-center w-full max-w-[400px] mx-auto select-none">
      {/* Borderless stage inheriting About background, with soft pool of light in dark mode */}
      <div
        ref={stageRef}
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          if (!draggingRef.current) resetTilt();
        }}
        className="relative flex flex-col items-center w-full pt-0 pb-4 overflow-visible"
      >
        {/* Subtle dark-mode ambient pool behind silhouette */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden dark:block absolute left-1/2 top-[28%] -translate-x-1/2 h-[380px] w-[380px] rounded-full bg-[#3A5A80]/14 blur-[70px] -z-10"
        />

        {/* Hanging assembly wrapper: top anchor stays fixed; strap + swivel + hook + card swing together */}
        <div
          ref={swingRef}
          style={{
            transformOrigin: "50% 0px",
            transform: "translate3d(0px, 0px, 0px) rotate(0deg)",
          }}
          className="relative flex flex-col items-center w-[min(350px,calc(100vw-40px))] max-w-[390px] will-change-transform"
        >
          {/* ━━ Hardware layer A (BEHIND card): Upper dark loop, steel swivel, lever, rear hook arc ━━ */}
          <div className="relative w-[120px] h-[98px] -mb-[26px] pointer-events-none z-0">
            <svg
              viewBox="0 0 120 124"
              fill="none"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {/* Dark braided cord/loop entering from top */}
                <linearGradient id={id("cord")} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#14161A" />
                  <stop offset="45%" stopColor="#383D47" />
                  <stop offset="100%" stopColor="#0E1013" />
                </linearGradient>

                {/* Polished steel swivel & hook gradients */}
                <linearGradient id={id("steel-v")} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3B414B" />
                  <stop offset="22%" stopColor="#DCE1E8" />
                  <stop offset="48%" stopColor="#6D7480" />
                  <stop offset="72%" stopColor="#F5F7FA" />
                  <stop offset="100%" stopColor="#343942" />
                </linearGradient>
                <linearGradient id={id("steel-h")} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F4F6F9" />
                  <stop offset="42%" stopColor="#89919F" />
                  <stop offset="78%" stopColor="#373C46" />
                  <stop offset="100%" stopColor="#C8CFD8" />
                </linearGradient>
                <linearGradient id={id("steel-dark")} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#5C6370" />
                  <stop offset="100%" stopColor="#1D2026" />
                </linearGradient>
              </defs>

                  {/* Short dark loop extending above artwork edge */}
              <path
                ref={loopBendRef}
                d="M 60 0 Q 60 28, 60 54"
                stroke="#181C22"
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
              />
              {/* Subtle cord sheen */}
              <path
                d="M 57 0 L 57 52"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
                strokeWidth="1.5"
              />

              {/* Steel D-collar / eyelet holding loop */}
              <rect x="46" y="45" width="28" height="12" rx="6" fill={`url(#${id("steel-h")})`} stroke="#2B3038" strokeWidth="0.7" />
              <rect x="51" y="48.5" width="18" height="5" rx="2.5" fill="#181B20" opacity="0.72" />

              {/* Polished cylindrical swivel barrel */}
              <rect x="52" y="55" width="16" height="17" rx="3.5" fill={`url(#${id("steel-v")})`} stroke="#2A2F37" strokeWidth="0.7" />
              <line x1="52.5" y1="62" x2="67.5" y2="62" stroke="#22262D" strokeWidth="0.9" />
              {/* Tiny side release lever */}
              <path
                d="M 67 66 L 76 72 L 73 79 L 65 73 Z"
                fill={`url(#${id("steel-h")})`}
                stroke="#2A2F37"
                strokeWidth="0.7"
                strokeLinejoin="round"
              />

              {/* Rear curved wire hook arc passing BEHIND the card */}
              <path
                d="M 56 71 C 46 80, 44 98, 56 112"
                stroke={`url(#${id("steel-dark")})`}
                strokeWidth="5.2"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          {/* ━━ Card Stage (separate tilt & flip wrappers) ━━ */}
          <div
            onPointerDown={onPointerDown}
            onPointerUp={releaseDrag}
            onPointerCancel={releaseDrag}
            onLostPointerCapture={releaseDrag}
            style={{
              perspective: "1100px",
              touchAction: isFlipped ? "auto" : "pan-y",
            }}
            className={`relative w-full aspect-[2/3] z-10 ${
              !isFlipped ? "cursor-grab active:cursor-grabbing" : "cursor-default"
            }`}
          >
            {/* Soft displaced shadow behind card */}
            <div
              ref={shadowRef}
              aria-hidden="true"
              style={{
                transform: "translate3d(0px, 16px, 0px)",
                transition: reducedMotion ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="pointer-events-none absolute inset-x-3 top-6 -bottom-1 -z-10 rounded-[24px] bg-black/28 dark:bg-black/60 blur-2xl"
            />

            {/* Wrapper 2: Local hover tilt (up to ±4°, zero flattening of flip) */}
            <div
              ref={cardTiltRef}
              style={{
                transformStyle: "preserve-3d",
                transition: reducedMotion ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
              className="relative w-full h-full"
            >
              {/* Wrapper 3: Vertical-axis 180° flip (500ms) */}
              <div
                style={{
                  transformStyle: "preserve-3d",
                  transform: `rotateY(${isFlipped ? 180 : 0}deg)`,
                  transition: reducedMotion
                    ? "none"
                    : "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="relative w-full h-full"
              >
                {/* ━━━━━━━━ FRONT FACE: Image-led Conference Badge ━━━━━━━━ */}
                <div
                  aria-hidden={isFlipped}
                  className={`@container absolute inset-0 rounded-[6%] overflow-hidden border border-white/15 bg-[#0D1626] text-[#FAF8F4] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(0,0,0,0.55)] ${
                    isFlipped ? "pointer-events-none" : ""
                  }`}
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    // Real circular punched hole centered at (50%, 6.5%), diameter ~8% of card width
                    maskImage:
                      "radial-gradient(circle 14px at 50% 6.5%, transparent 0, transparent 13.5px, #000 14.5px)",
                    WebkitMaskImage:
                      "radial-gradient(circle 14px at 50% 6.5%, transparent 0, transparent 13.5px, #000 14.5px)",
                  }}
                >
                  {/* Cool slate-blue photographic background: deep navy crown → steel-blue behind face → dark ink base */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, #0D192D 0%, #24405F 26%, #3B5F84 44%, #1A2B40 66%, #090E17 100%)",
                    }}
                  />

                  {/* Subtle portrait backdrop vignette for studio depth */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse 80% 42% at 50% 34%, rgba(140, 184, 224, 0.24) 0%, transparent 70%)",
                    }}
                  />

                  {/* Full-bleed edge-to-edge real local portrait (eyes ~35–39% down, shoulders across lower half) */}
                  <div className="absolute inset-x-0 top-[9%] bottom-0 pointer-events-none">
                    <Image
                      src="/portrait.png"
                      alt="Portrait of Abishek Khadka, full-stack developer based in Pokhara, Nepal"
                      fill
                      priority
                      sizes="(max-width: 640px) 340px, 390px"
                      className="object-cover object-[50%_18%] grayscale contrast-[1.08] brightness-[0.98] select-none"
                      draggable={false}
                    />
                  </div>

                  {/* Subtle cool slate-blue tonal wash tying portrait shadows to card palette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 mix-blend-color opacity-32"
                    style={{
                      background:
                        "linear-gradient(180deg, #1E3A5F 0%, #5882A8 42%, #0E1826 100%)",
                    }}
                  />

                  {/* Dark ink fade on lower third for crisp footer contrast (no opaque box) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(8,14,24,0.34) 0%, rgba(8,14,24,0.0) 18%, rgba(8,14,24,0.0) 48%, rgba(8,13,22,0.72) 72%, rgba(7,10,16,0.96) 100%)",
                    }}
                  />

                  {/* Satin laminate reflection (shifts with pointer, keeps face clear of glare) */}
                  <div
                    ref={glareRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-12 z-10 opacity-28"
                    style={{
                      background:
                        "linear-gradient(122deg, transparent 22%, rgba(220,238,255,0.14) 34%, transparent 46%, transparent 68%, rgba(255,255,255,0.06) 78%, transparent 88%)",
                      transition: reducedMotion ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
                    }}
                  />

                  {/* Fine translucent inset keyline (~4% inside edge) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[4%] rounded-[4.5%] border border-white/16 z-10"
                  />

                  {/* Pressed plastic rim ring around punched hole */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-[6.5%] -translate-x-1/2 -translate-y-1/2 w-[8.4%] aspect-square rounded-full border border-white/35 shadow-[0_0_0_1px_rgba(0,0,0,0.5)] z-20"
                  />

                  {/* Content layer with subtle micro-depth */}
                  <div ref={frontDepthRef} className="relative z-20 w-full h-full">
                    {/* Upper left (y ~12%): white AK symbol + Developer / Portfolio */}
                    <div
                      ref={logoDepthRef}
                      style={{
                        transition: reducedMotion ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="absolute left-[6%] top-[12.5%] flex items-center gap-2"
                    >
                      <span className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-[7px] border border-white/28 bg-[#101113]/70">
                        <img
                          src="/logo/khadka27-mark.svg"
                          alt=""
                          width={448}
                          height={448}
                          aria-hidden="true"
                          className="h-[18px] w-[18px]"
                        />
                      </span>
                      <div className="text-[12.5px] font-medium leading-[1.12] tracking-[-0.01em] text-white/95">
                        <span className="block">Developer</span>
                        <span className="block text-white/75">Portfolio</span>
                      </div>
                    </div>

                    {/* Upper right: fine registration cross (keeps area near hook open) */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 14 14"
                      className="absolute right-[6.5%] top-[13.5%] w-[13px] h-[13px] text-white/50"
                      fill="none"
                    >
                      <line x1="7" y1="0.5" x2="7" y2="13.5" stroke="currentColor" strokeWidth="1" />
                      <line x1="0.5" y1="7" x2="13.5" y2="7" stroke="currentColor" strokeWidth="1" />
                    </svg>

                    {/* Lower middle (y ~58–67%): Oversized single-line "Developer" */}
                    <div
                      ref={roleDepthRef}
                      style={{
                        transition: reducedMotion ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="absolute left-[5.5%] right-[5.5%] top-[59%]"
                    >
                      <p className="font-medium tracking-[-0.045em] leading-[0.98] text-white whitespace-nowrap text-[14cqw]">
                        Developer
                      </p>
                    </div>

                    {/* Footer row (y ~84–92%): Name left / Role & Location right */}
                    <div
                      ref={footerDepthRef}
                      style={{
                        transition: reducedMotion ? "none" : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="absolute inset-x-[6%] bottom-[7.5%] flex items-end justify-between gap-3"
                    >
                      <div className="text-[15.5px] font-medium leading-[1.2] tracking-[-0.015em] text-white">
                        <span className="block">Abishek</span>
                        <span className="block">Khadka</span>
                      </div>
                      <div className="text-right text-[12px] font-normal leading-[1.3] text-white/80">
                        <span className="block">Full-stack developer</span>
                        <span className="block text-white/65">{cleanLocation}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ━━━━━━━━ REVERSE FACE: Upgraded Visitor Pass Customizer ━━━━━━━━ */}
                <div
                  aria-hidden={!isFlipped}
                  className={`absolute inset-0 flex flex-col justify-between rounded-[6%] overflow-hidden border border-white/15 bg-[radial-gradient(ellipse_at_top,var(--pg-accent-soft,rgba(255,130,62,0.14)),transparent_52%),linear-gradient(180deg,#161E2B_0%,#10151E_58%,#0B0F16_100%)] text-[#FAF8F4] p-[6.5%] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-2px_0_rgba(0,0,0,0.55)] ${
                    !isFlipped ? "pointer-events-none" : ""
                  }`}
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                    maskImage:
                      "radial-gradient(circle 14px at 50% 6.5%, transparent 0, transparent 13.5px, #000 14.5px)",
                    WebkitMaskImage:
                      "radial-gradient(circle 14px at 50% 6.5%, transparent 0, transparent 13.5px, #000 14.5px)",
                  }}
                >
                  {/* Clearance below punched hole */}
                  <div className="pt-[13%] flex-1 flex flex-col min-h-0">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                      <div>
                        <h3 className="text-[15.5px] font-semibold leading-tight tracking-[-0.025em] text-[#FAF8F4]">
                          Make your visitor pass
                        </h3>
                        <p className="mt-0.5 text-[11px] text-white/55">
                          Personalize your guest badge
                        </p>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em]"
                        style={{
                          borderColor: "color-mix(in srgb, var(--primary) 45%, transparent)",
                          backgroundColor: "color-mix(in srgb, var(--primary) 14%, transparent)",
                          color: "var(--primary)",
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: "var(--primary)" }}
                          aria-hidden="true"
                        />
                        Guest
                      </span>
                    </div>

                    {/* Live mini pass preview */}
                    <div className="mt-3 relative overflow-hidden rounded-[var(--pg-radius-md,12px)] border border-white/12 bg-gradient-to-br from-white/[0.07] via-white/[0.03] to-transparent p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                      <div
                        className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-25 blur-xl"
                        style={{ backgroundColor: "var(--primary)" }}
                        aria-hidden="true"
                      />
                      <div className="relative flex items-center gap-3">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--pg-radius-sm,9px)] border border-white/15 font-mono text-[12px] font-bold tracking-tight"
                          style={{
                            backgroundColor: "color-mix(in srgb, var(--primary) 20%, #0E131B)",
                            color: "var(--primary)",
                          }}
                          aria-hidden="true"
                        >
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[16px] font-semibold leading-tight tracking-[-0.02em] text-white">
                            {displayGuestName}
                          </p>
                          <div
                            className="mt-1 flex items-center gap-1.5 font-mono text-[11px]"
                            style={{ color: "var(--primary)" }}
                          >
                            <ActiveClassIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{devClass}</span>
                          </div>
                        </div>
                      </div>
                      <div className="relative mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/45">
                        <span>Pass · khadka27</span>
                        <span>{cleanLocation}</span>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="mt-3.5 space-y-3">
                      {/* Pass holder name (16px to prevent mobile zoom) */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor={id("guest-name")}
                          className="block font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-white/65"
                        >
                          Pass holder name
                        </label>
                        <div className="relative">
                          <User
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
                          />
                          <input
                            ref={nameInputRef}
                            id={id("guest-name")}
                            type="text"
                            maxLength={24}
                            value={guestName}
                            tabIndex={isFlipped ? 0 : -1}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder="Your name"
                            className="w-full min-h-[44px] rounded-[var(--pg-radius-md,11px)] border border-white/14 bg-[#0A0E15]/90 pl-9 pr-3.5 text-[15px] text-white placeholder:text-white/35 transition-colors hover:border-white/25 focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                          />
                        </div>
                      </div>

                      {/* Custom accessible Developer class dropdown */}
                      <div ref={classDropdownRef} className="relative space-y-1.5">
                        <label
                          id={id("guest-class-label")}
                          htmlFor={id("guest-class")}
                          className="block font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-white/65"
                        >
                          Developer class
                        </label>

                        <button
                          ref={classTriggerRef}
                          id={id("guest-class")}
                          type="button"
                          role="combobox"
                          aria-haspopup="listbox"
                          aria-expanded={classMenuOpen}
                          aria-controls={id("guest-class-listbox")}
                          aria-labelledby={`${id("guest-class-label")} ${id("guest-class")}`}
                          tabIndex={isFlipped ? 0 : -1}
                          onClick={(e) => {
                            e.stopPropagation();
                            const idx = DEV_CLASS_OPTIONS.findIndex((o) => o.label === devClass);
                            setHighlightedIdx(idx >= 0 ? idx : 0);
                            setClassMenuOpen((v) => !v);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                              e.preventDefault();
                              if (!classMenuOpen) {
                                const idx = DEV_CLASS_OPTIONS.findIndex((o) => o.label === devClass);
                                setHighlightedIdx(idx >= 0 ? idx : 0);
                                setClassMenuOpen(true);
                              } else {
                                setHighlightedIdx((prev) =>
                                  e.key === "ArrowDown"
                                    ? (prev + 1) % DEV_CLASS_OPTIONS.length
                                    : (prev - 1 + DEV_CLASS_OPTIONS.length) % DEV_CLASS_OPTIONS.length
                                );
                              }
                            } else if (e.key === "Enter" || e.key === " ") {
                              if (classMenuOpen) {
                                e.preventDefault();
                                handleClassChange(DEV_CLASS_OPTIONS[highlightedIdx].label);
                                setClassMenuOpen(false);
                              }
                            } else if (e.key === "Home" && classMenuOpen) {
                              e.preventDefault();
                              setHighlightedIdx(0);
                            } else if (e.key === "End" && classMenuOpen) {
                              e.preventDefault();
                              setHighlightedIdx(DEV_CLASS_OPTIONS.length - 1);
                            }
                          }}
                          className={`flex w-full min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-[var(--pg-radius-md,11px)] border bg-[#0A0E15]/90 px-3 text-left text-[14.5px] text-white transition-all focus:outline-none ${
                            classMenuOpen
                              ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                              : "border-white/14 hover:border-white/25 focus-visible:border-[var(--primary)] focus-visible:ring-2 focus-visible:ring-[var(--primary)]/20"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--pg-radius-sm,6px)]"
                              style={{
                                backgroundColor: "color-mix(in srgb, var(--primary) 16%, transparent)",
                                color: "var(--primary)",
                              }}
                              aria-hidden="true"
                            >
                              <ActiveClassIcon className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate font-medium">{devClass}</span>
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className={`h-4 w-4 shrink-0 text-white/60 transition-transform duration-200 ${
                              classMenuOpen ? "rotate-180 text-[var(--primary)]" : ""
                            }`}
                          />
                        </button>

                        {/* Custom Popover Listbox (opens upward so all 5 options fit cleanly inside the badge) */}
                        <AnimatePresence>
                          {classMenuOpen && (
                            <motion.ul
                              id={id("guest-class-listbox")}
                              role="listbox"
                              aria-labelledby={id("guest-class-label")}
                              initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={reducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.98 }}
                              transition={{ duration: reducedMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
                              className="absolute inset-x-0 bottom-[calc(100%+6px)] z-40 overflow-hidden rounded-[var(--pg-radius-md,12px)] border border-white/16 bg-[#111722]/98 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.04)] backdrop-blur-md"
                            >
                              {DEV_CLASS_OPTIONS.map((opt, idx) => {
                                const Icon = opt.icon;
                                const isSelected = opt.label === devClass;
                                const isHighlighted = idx === highlightedIdx;
                                return (
                                  <li
                                    key={opt.label}
                                    role="option"
                                    aria-selected={isSelected}
                                    onPointerEnter={() => setHighlightedIdx(idx)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleClassChange(opt.label);
                                      setClassMenuOpen(false);
                                      classTriggerRef.current?.focus();
                                    }}
                                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-[var(--pg-radius-sm,8px)] px-2.5 py-2 transition-colors ${
                                      isSelected
                                        ? "bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] text-white"
                                        : isHighlighted
                                          ? "bg-white/[0.08] text-white"
                                          : "text-white/80 hover:bg-white/[0.06]"
                                    }`}
                                  >
                                    <span className="flex min-w-0 items-center gap-2.5">
                                      <Icon
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 shrink-0"
                                        style={{
                                          color: isSelected ? "var(--primary)" : "rgba(255,255,255,0.55)",
                                        }}
                                      />
                                      <span className="min-w-0">
                                        <span className="block truncate text-[13px] font-medium leading-tight">
                                          {opt.label}
                                        </span>
                                        <span className="block truncate font-mono text-[9.5px] text-white/45">
                                          {opt.hint}
                                        </span>
                                      </span>
                                    </span>
                                    {isSelected && (
                                      <Check
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 shrink-0"
                                        style={{ color: "var(--primary)" }}
                                      />
                                    )}
                                  </li>
                                );
                              })}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Saved state & badge footer */}
                  <div className="pt-2.5 mt-3 border-t border-white/10 flex items-center justify-between font-mono text-[10px] text-white/55">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                        aria-hidden="true"
                      />
                      Saved in browser
                    </span>
                    <span className="tabular-nums">
                      Badges <strong className="text-white/85">{unlockedCount}/{TOTAL_BADGES}</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ━━ Hardware layer B (IN FRONT of card): Silver wire hook visibly threaded through the punched hole ━━ */}
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 w-[120px] h-[126px] z-20">
            <svg
              viewBox="0 0 120 124"
              fill="none"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={id("hook-front")} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3B414C" />
                  <stop offset="28%" stopColor="#EEF1F6" />
                  <stop offset="56%" stopColor="#8A92A0" />
                  <stop offset="82%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#3E4450" />
                </linearGradient>
              </defs>

              {/* Contact shadow cast onto the upper edge rim of the hole */}
              <ellipse cx="60" cy="108" rx="9" ry="2.8" fill="#000000" opacity="0.38" />

              {/* Front polished wire hook curling visibly over the top edge into the circular hole */}
              <path
                d="M 60 71 C 74 79, 76 101, 61 113 C 56 117, 52 114, 54 109"
                stroke="#1E2229"
                strokeWidth="7.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 60 71 C 74 79, 76 101, 61 113 C 56 117, 52 114, 54 109"
                stroke={`url(#${id("hook-front")})`}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Razor-sharp white metallic glint */}
              <path
                d="M 62 74 C 72 82, 73 99, 62 110"
                stroke="#FFFFFF"
                strokeOpacity="0.72"
                strokeWidth="1.25"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Stationary immediate controls beneath the suspended badge */}
      <div className="flex flex-col items-center gap-2 w-full max-w-[350px]">
        <button
          ref={flipBtnRef}
          id="about-flip-pass-button"
          type="button"
          onClick={handleToggleFlip}
          aria-pressed={isFlipped}
          aria-label={isFlipped ? "Back to Abishek developer pass" : "Flip pass to customize your visitor badge"}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-card px-5 py-2.5 text-[13.5px] font-medium text-foreground hover:border-[var(--accent-text)] hover:bg-muted transition-colors duration-200 cursor-pointer"
        >
          <RotateCw
            className={`h-4 w-4 text-[var(--accent-text)] transition-transform duration-300 ${
              isFlipped ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
          <span>{isFlipped ? "Back to Abishek" : "Flip to customize"}</span>
        </button>

        {/* Subtle fine-pointer hint */}
        <p className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline-block font-mono text-[11px] text-muted-foreground">
          {isFlipped ? "Press button to return" : "Drag to swing the pass"}
        </p>

        {/* Adjacent compact visitor progress & achievements disclosure */}
        <div className="w-full pt-0.5">
          <button
            type="button"
            onClick={() => setShowProgress((v) => !v)}
            aria-expanded={showProgress}
            aria-controls={id("progress-panel")}
            className="mx-auto flex min-h-[36px] items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <span>Visitor progress · {unlockedCount}/{TOTAL_BADGES}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showProgress ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {showProgress && (
            <div
              id={id("progress-panel")}
              className="mt-2 rounded-xl border border-border bg-card p-3.5 space-y-2.5 text-left"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-muted-foreground">Portfolio exploration</span>
                <span className="font-medium text-foreground">{explorationPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${explorationPct}%` }}
                />
              </div>
              <p className="text-[12px] text-muted-foreground">
                {unlockedCount} of {TOTAL_BADGES} achievements unlocked in this browser.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
