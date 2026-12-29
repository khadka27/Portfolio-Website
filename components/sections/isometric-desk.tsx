"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useTheme } from "next-themes";
import { Coffee, Lightbulb, Search, Gamepad2 } from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import DeskScene, { type DeskObjectId } from "@/components/workspace/desk-scene";

const MAX_COFFEES = 3;

export default function IsometricDesk() {
  const { setTheme, resolvedTheme } = useTheme();
  const reducedMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickRef = useRef<number>(0);

  const [mounted, setMounted] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [inView, setInView] = useState(false);
  const [entered, setEntered] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const [coffeeCount, setCoffeeCount] = useState(0);
  const [coffeeStatus, setCoffeeStatus] = useState("Three cups unlocks the Caffeine Addict badge.");
  const [activeObject, setActiveObject] = useState<DeskObjectId | null>(null);

  const [lampPressCount, setLampPressCount] = useState(0);
  const [coffeeDrinkCount, setCoffeeDrinkCount] = useState(0);
  const [keyboardPressCount, setKeyboardPressCount] = useState(0);
  const [consolePressCount, setConsolePressCount] = useState(0);

  // Sync lamp state with global site theme (including navbar changes)
  const isDarkTheme = mounted ? resolvedTheme === "dark" : true;
  const isLampOn = isDarkTheme;

  useEffect(() => {
    setMounted(true);
    setIsMac(
      typeof navigator !== "undefined" &&
        /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
    );
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsCompact(mq.matches);
    update();
    mq.addEventListener("change", update);

    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      mq.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVis);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  // Track section visibility to pause ambient steam & trigger clean first entrance
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setEntered(true);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Native scroll parallax ONLY on wall glow and distant mountain wallpaper (max 10px)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const wallGlowY = useTransform(scrollYProgress, [0, 1], [-10, 10]);
  const wallpaperY = useTransform(scrollYProgress, [0, 1], [-8, 8]);

  const playDeskSound = useCallback((freq: number, type: OscillatorType, dur: number) => {
    if (reducedMotion) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, [reducedMotion]);

  // Shared single-dispatch action map so button & SVG object always trigger once
  const activate = useCallback(
    (id: DeskObjectId) => {
      // Tiny guard against accidental double-tap burst firing duplicate actions
      const now = Date.now();
      if (now - lastClickRef.current < 80 && id !== "coffee") return;
      lastClickRef.current = now;

      if (id === "lamp") {
        setLampPressCount((c) => c + 1);
        setTheme(isDarkTheme ? "light" : "dark");
        playDeskSound(440, "sine", 0.05);
        return;
      }

      if (id === "keyboard") {
        setKeyboardPressCount((c) => c + 1);
        playDeskSound(880, "sine", 0.04);
        window.dispatchEvent(new CustomEvent("open-command-menu"));
        return;
      }

      if (id === "console") {
        setConsolePressCount((c) => c + 1);
        playDeskSound(1040, "sine", 0.09);
        window.dispatchEvent(new CustomEvent("open-retro-arcade"));
        return;
      }

      if (id === "coffee") {
        playDeskSound(640, "triangle", 0.07);
        setCoffeeDrinkCount((c) => c + 1);

        if (resetTimerRef.current) {
          clearTimeout(resetTimerRef.current);
          resetTimerRef.current = null;
        }

        setCoffeeCount((prev) => {
          const next = prev >= MAX_COFFEES ? 1 : prev + 1;
          if (next === MAX_COFFEES) {
            setCoffeeStatus("3/3 · Caffeine Addict badge unlocked.");
            window.dispatchEvent(
              new CustomEvent("achievement-unlock", { detail: { id: "caffeine-addict" } })
            );
            resetTimerRef.current = setTimeout(() => {
              setCoffeeCount(0);
              setCoffeeStatus("Refilled and ready for the next round.");
            }, 1500);
          } else {
            const left = MAX_COFFEES - next;
            setCoffeeStatus(`${next}/3 · ${left} more cup${left === 1 ? "" : "s"} for the badge.`);
          }
          return next;
        });
      }
    },
    [isDarkTheme, playDeskSound, setTheme]
  );

  const actions: {
    id: DeskObjectId;
    label: string;
    icon: typeof Coffee;
    hint?: string;
  }[] = [
    { id: "coffee", label: "Drink coffee", icon: Coffee },
    { id: "lamp", label: "Switch theme", icon: Lightbulb },
    { id: "keyboard", label: "Open search", icon: Search, hint: isMac ? "⌘K" : "Ctrl K" },
    { id: "console", label: "Play Snake", icon: Gamepad2 },
  ];

  const animateAmbient = inView && tabVisible && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      id="workspace"
      className="relative w-full section-line overflow-x-clip"
    >
      <style>{`
        @keyframes desk-steam-curl-a {
          0% { transform: translateY(4px) translateX(0px); opacity: 0; }
          25% { opacity: 0.9; }
          75% { opacity: 0.45; }
          100% { transform: translateY(-16px) translateX(-4px); opacity: 0; }
        }
        @keyframes desk-steam-curl-b {
          0% { transform: translateY(5px) translateX(0px); opacity: 0; }
          30% { opacity: 0.78; }
          80% { opacity: 0.35; }
          100% { transform: translateY(-18px) translateX(4px); opacity: 0; }
        }
        .desk-steam-1 {
          animation: desk-steam-curl-a 4.8s ease-in-out infinite;
          transform-box: fill-box;
          transform-origin: center bottom;
        }
        .desk-steam-2 {
          animation: desk-steam-curl-b 5.6s ease-in-out 1.4s infinite;
          transform-box: fill-box;
          transform-origin: center bottom;
        }
        @media (prefers-reduced-motion: reduce) {
          .desk-steam-1,
          .desk-steam-2 {
            animation: none !important;
          }
        }
      `}</style>

      <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-14 py-14 sm:py-18 lg:py-24">
        {/*
          Desktop (lg+): ~34% copy left, ~66% illustration right, vertically centered.
          Mobile (< lg): heading/intro → full-width desk → 2×2 buttons → coffee meter.
        */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,34%)_1fr] items-center gap-6 sm:gap-8 lg:gap-12">
          {/* Heading & invitation */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0.01, y: 12 }}
            animate={entered || reducedMotion ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="order-1 lg:col-start-1 lg:row-start-1 lg:self-end space-y-4 lg:space-y-5"
          >
            <p className="inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <span className="inline-block h-[2px] w-6 rounded-full bg-primary" aria-hidden="true" />
              <span>Interactive Workspace</span>
            </p>

            <h2 className="font-bold tracking-[-0.045em] leading-[1.0] text-foreground text-[clamp(2.15rem,9vw,2.75rem)] lg:text-[clamp(2.9rem,4.3vw,4.15rem)]">
              <span className="block">Explore my</span>
              <span className="block text-[var(--accent-text)] whitespace-nowrap">virtual desk.</span>
            </h2>

            <p className="max-w-[36ch] text-[15.5px] sm:text-[16.5px] leading-[1.58] text-muted-foreground">
              Switch on the lamp, grab a coffee, or take a break with a game of Snake.
            </p>
          </motion.div>

          {/* Interactive inline SVG scene (66% width on desktop) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0.01, y: 18 }}
            animate={entered || reducedMotion ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            className="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 w-full"
          >
            <DeskScene
              isLampOn={isLampOn}
              isDarkTheme={isDarkTheme}
              activeObject={activeObject}
              onActiveChange={setActiveObject}
              onActivate={activate}
              lampPressCount={lampPressCount}
              coffeeDrinkCount={coffeeDrinkCount}
              keyboardPressCount={keyboardPressCount}
              consolePressCount={consolePressCount}
              wallGlowY={wallGlowY}
              wallpaperY={wallpaperY}
              animateAmbient={animateAmbient}
              reducedMotion={reducedMotion}
              isCompact={isCompact}
              entered={entered}
              isMac={isMac}
            />
          </motion.div>

          {/* Compact 2×2 action buttons + 3-segment coffee meter */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0.01, y: 10 }}
            animate={entered || reducedMotion ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="order-3 lg:col-start-1 lg:row-start-2 lg:self-start space-y-5 pt-1"
          >
            {/* 2×2 action group with subtle hairline dividers */}
            <div className="grid grid-cols-2 rounded-xl border border-border overflow-hidden divide-border">
              {actions.map((action, idx) => {
                const Icon = action.icon;
                const isActive = activeObject === action.id;
                const borderClasses =
                  idx === 0
                    ? "border-r border-b border-border"
                    : idx === 1
                    ? "border-b border-border"
                    : idx === 2
                    ? "border-r border-border"
                    : "";

                return (
                  <button
                    key={action.id}
                    id={`desk-action-${action.id}`}
                    type="button"
                    onClick={() => activate(action.id)}
                    onMouseEnter={() => setActiveObject(action.id)}
                    onMouseLeave={() => setActiveObject(null)}
                    onFocus={() => setActiveObject(action.id)}
                    onBlur={() => setActiveObject(null)}
                    className={`group flex min-h-[52px] items-center justify-between gap-2 px-3.5 sm:px-4 py-3 text-left text-[13.5px] font-medium transition-colors duration-150 cursor-pointer ${borderClasses} ${
                      isActive
                        ? "bg-muted text-foreground"
                        : "bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
                          isActive
                            ? "text-[var(--accent-text)]"
                            : "text-muted-foreground group-hover:text-[var(--accent-text)]"
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">{action.label}</span>
                    </span>
                    {action.hint && (
                      <kbd className="hidden sm:inline-flex lg:hidden xl:inline-flex shrink-0 items-center rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                        {action.hint}
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact 3-segment coffee meter */}
            <div className="space-y-2" aria-live="polite" aria-atomic="true">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-mono font-medium text-foreground">
                  Coffee · {coffeeCount}/{MAX_COFFEES}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {coffeeCount === MAX_COFFEES ? "Badge unlocked" : isLampOn ? "Lamp on" : "Daylight"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5" role="progressbar" aria-label="Coffee progress" aria-valuenow={coffeeCount} aria-valuemin={0} aria-valuemax={MAX_COFFEES}>
                {[1, 2, 3].map((step) => {
                  const filled = coffeeCount >= step;
                  return (
                    <span
                      key={step}
                      className={`h-1.5 rounded-full transition-colors duration-300 ${
                        filled ? "bg-primary" : "bg-muted border border-border"
                      }`}
                    />
                  );
                })}
              </div>

              <p className="text-[12.5px] text-muted-foreground leading-snug">
                {coffeeStatus}
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
