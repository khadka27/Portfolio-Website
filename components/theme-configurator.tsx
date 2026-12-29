"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Grid3x3,
  RotateCcw,
  SlidersHorizontal,
  Type,
  X,
} from "lucide-react";
import {
  PLAYGROUND_HUE_SWATCHES,
  PLAYGROUND_RADIUS_PRESETS,
  computePlaygroundTokens,
} from "@/lib/playground-settings";
import { usePlayground } from "@/components/playground-provider";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import "./playground-panel.css";

function useIsMobileViewport() {
  const [isMobile, setIsMobile] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return isMobile;
}

function CornerDiagram({ value }: { value: number }) {
  const path =
    value === 0
      ? "M5 17V5H17"
      : value === 12
        ? "M5 17V10Q5 5 10 5H17"
        : "M5 17V13C5 8.58 8.58 5 13 5H17";
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d={path}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IsometricPreviewPlates({ radius }: { radius: number }) {
  const corner = Math.max(2, Math.min(12, Math.round(radius * 0.45)));
  return (
    <svg
      viewBox="0 0 156 96"
      fill="none"
      aria-hidden="true"
      className="h-[74px] w-[124px] shrink-0"
    >
      {/* Bottom neutral plate */}
      <g className="pg-plate-bottom">
        <path
          d={`M78 46 L130 66 Q134 67.5 130 69 L82 88 Q78 89.5 74 88 L26 69 Q22 67.5 26 66 Z`}
          fill="var(--pg-surface)"
          stroke="var(--pg-border-strong)"
          strokeWidth="1.2"
        />
        <path
          d="M26 69 L74 88 Q78 89.5 82 88 L130 69 V74 L82 93 Q78 94.5 74 93 L26 74 Z"
          fill="var(--pg-border)"
        />
      </g>

      {/* Middle tinted plate */}
      <g>
        <path
          d="M78 30 L128 49 Q132 50.5 128 52 L82 70 Q78 71.5 74 70 L28 52 Q24 50.5 28 49 Z"
          fill="var(--pg-accent-soft, rgba(255, 130, 62, 0.14))"
          stroke="var(--primary)"
          strokeWidth="1.3"
        />
      </g>

      {/* Top accent plate with </> mark */}
      <g className="pg-plate-top">
        <rect
          x="44"
          y="10"
          width="68"
          height="42"
          rx={corner}
          transform="skewX(-8) rotate(-4 78 31)"
          fill="var(--primary)"
          stroke="var(--pg-surface)"
          strokeWidth="1.5"
        />
        <g
          transform="skewX(-8) rotate(-4 78 31)"
          stroke="var(--primary-fg)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M68 24 L60 31 L68 38" />
          <path d="M88 24 L96 31 L88 38" />
          <path d="M81 22 L75 40" />
        </g>
      </g>
    </svg>
  );
}

type ToggleRowProps = {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
};

function ToggleRow({
  id,
  icon,
  title,
  description,
  checked,
  onToggle,
}: ToggleRowProps) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-[58px] cursor-pointer items-center justify-between gap-3 rounded-[var(--pg-radius-md,10px)] px-2 py-2 transition-colors hover:bg-[var(--pg-surface-soft)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--pg-radius-sm,8px)] border border-[var(--pg-border)] bg-[var(--pg-surface-soft)] text-[var(--accent-text)]"
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold leading-tight text-[var(--pg-ink)]">
            {title}
          </div>
          <div className="mt-0.5 text-[12.5px] leading-snug text-[var(--pg-muted)]">
            {description}
          </div>
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          e.preventDefault();
          onToggle();
        }}
        className="relative inline-flex h-[44px] w-[52px] shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        <span
          className="relative inline-flex h-[26px] w-[46px] items-center rounded-full border transition-colors duration-200"
          style={{
            backgroundColor: checked ? "var(--primary)" : "var(--pg-surface-soft)",
            borderColor: checked ? "var(--primary)" : "var(--pg-border-strong)",
          }}
        >
          <span
            className="inline-block h-[18px] w-[18px] rounded-full shadow-xs transition-transform duration-200 ease-out"
            style={{
              backgroundColor: checked ? "var(--primary-fg)" : "var(--pg-ink)",
              transform: checked ? "translateX(23px)" : "translateX(3px)",
            }}
          />
        </span>
      </button>
    </label>
  );
}

export default function ThemeConfigurator() {
  const {
    settings,
    isOpen,
    closeDrawer,
    previewSettings,
    commitSettings,
    resetSettings,
  } = usePlayground();
  const isMobile = useIsMobileViewport();
  const reducedMotion = useReducedMotion();

  const [draftHue, setDraftHue] = React.useState(settings.hue);
  const [draftRadius, setDraftRadius] = React.useState(settings.radius);
  const [announcement, setAnnouncement] = React.useState("");
  const [resetSpin, setResetSpin] = React.useState(false);

  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);
  const lastFocusedRef = React.useRef<HTMLElement | null>(null);
  const draggingHueRef = React.useRef(false);
  const draggingRadiusRef = React.useRef(false);

  // Sync local slider drafts when committed settings change (e.g. session hydrate or Reset)
  React.useEffect(() => {
    if (!draggingHueRef.current) setDraftHue(settings.hue);
  }, [settings.hue]);
  React.useEffect(() => {
    if (!draggingRadiusRef.current) setDraftRadius(settings.radius);
  }, [settings.radius]);

  // Focus management, Escape handling, and mobile scroll lock
  React.useEffect(() => {
    if (!isOpen) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
      }
      if (isMobile && e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    if (isMobile) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
      }
      const prev = lastFocusedRef.current;
      if (prev && typeof prev.focus === "function" && document.contains(prev)) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [isOpen, isMobile, closeDrawer]);

  const commitHue = (nextHue: number) => {
    draggingHueRef.current = false;
    setDraftHue(nextHue);
    commitSettings((prev) => ({ ...prev, hue: nextHue }));
    const match = PLAYGROUND_HUE_SWATCHES.find((s) => s.hue === nextHue);
    setAnnouncement(
      match
        ? `Accent color set to ${match.name}, ${nextHue} degrees.`
        : `Accent color set to ${nextHue} degrees.`
    );
  };

  const commitRadius = (nextRadius: number) => {
    draggingRadiusRef.current = false;
    setDraftRadius(nextRadius);
    commitSettings((prev) => ({ ...prev, radius: nextRadius }));
    setAnnouncement(`Corner radius set to ${nextRadius} pixels.`);
  };

  const handleToggleBlueprint = () => {
    const next = !settings.blueprint;
    commitSettings((prev) => ({ ...prev, blueprint: next }));
    setAnnouncement(`Blueprint grid ${next ? "enabled" : "disabled"}.`);
  };

  const handleToggleFont = () => {
    const next = !settings.developerFont;
    commitSettings((prev) => ({ ...prev, developerFont: next }));
    setAnnouncement(`Developer font ${next ? "enabled" : "disabled"}.`);
  };

  const handleReset = () => {
    draggingHueRef.current = false;
    draggingRadiusRef.current = false;
    resetSettings();
    setDraftHue(21);
    setDraftRadius(12);
    setResetSpin(true);
    setAnnouncement("Defaults restored.");
    window.setTimeout(() => setResetSpin(false), 450);
  };

  const radiusFillPct = `${(draftRadius / 24) * 100}%`;
  const activeSwatch = PLAYGROUND_HUE_SWATCHES.find((s) => s.hue === draftHue);
  const swatchInk = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58 ? "#15100C" : "#FFFFFF";
  };

  const stagger = (index: number) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.24,
            delay: 0.04 + index * 0.04,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <div className="pg-panel-root">
      {/* Screen-reader live region for committed changes & reset */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile-only soft scrim (desktop remains non-modal & interactive!) */}
            {isMobile && (
              <motion.div
                key="pg-scrim"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                onClick={closeDrawer}
                className="fixed inset-0 z-[99998] bg-black/45"
                aria-hidden="true"
              />
            )}

            <motion.div
              key="pg-drawer"
              ref={panelRef}
              id="dev-playground-panel"
              role="dialog"
              aria-modal={isMobile ? "true" : "false"}
              aria-labelledby="dev-playground-title"
              initial={
                reducedMotion
                  ? false
                  : isMobile
                    ? { opacity: 0, y: "100%" }
                    : { opacity: 0, x: 28 }
              }
              animate={isMobile ? { opacity: 1, y: 0 } : { opacity: 1, x: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : isMobile
                    ? { opacity: 0, y: "100%" }
                    : { opacity: 0, x: 28 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={
                isMobile
                  ? "pg-panel fixed inset-x-0 bottom-0 z-[99999] flex max-h-[88dvh] flex-col rounded-b-none rounded-t-[24px] pb-[max(1rem,env(safe-area-inset-bottom))]"
                  : "pg-panel fixed right-5 top-5 z-[99999] flex max-h-[calc(100vh-40px)] w-[400px] max-w-[calc(100vw-40px)] flex-col"
              }
            >
              {/* Mobile drag handle indicator */}
              {isMobile && (
                <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                  <span className="h-1 w-10 rounded-full bg-[var(--pg-border-strong)]" />
                </div>
              )}

              {/* Header */}
              <motion.div
                {...stagger(0)}
                className="flex shrink-0 items-center justify-between gap-3 px-6 pt-5 pb-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--pg-radius-sm,10px)] border border-[var(--pg-border)]"
                    style={{
                      backgroundColor: "var(--pg-accent-soft, rgba(255,130,62,0.12))",
                      color: "var(--accent-text)",
                    }}
                    aria-hidden="true"
                  >
                    <SlidersHorizontal className="h-[18px] w-[18px]" />
                  </span>
                  <h2
                    id="dev-playground-title"
                    className="text-[22px] font-semibold tracking-[-0.03em] text-[var(--pg-ink)]"
                  >
                    Dev Playground
                  </h2>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close Dev Playground"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--pg-muted)] transition-colors hover:bg-[var(--pg-surface-soft)] hover:text-[var(--pg-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </motion.div>

              {/* Scrollable controls */}
              <div className="flex-1 space-y-5 overflow-y-auto px-6 pb-5">
                {/* Live sample preview card */}
                <motion.div {...stagger(1)} className="pg-preview-stage flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div
                      className="text-[36px] font-bold leading-none tracking-[-0.05em] text-[var(--pg-ink)]"
                      aria-hidden="true"
                    >
                      Aa
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] font-medium tracking-[0.04em] text-[var(--pg-muted)]">
                      Live preview
                    </div>
                  </div>
                  <IsometricPreviewPlates radius={draftRadius} />
                </motion.div>

                {/* Accent color */}
                <motion.div {...stagger(2)} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="pg-hue-range"
                      className="text-[14px] font-semibold text-[var(--pg-ink)]"
                    >
                      Accent color
                    </label>
                    <span className="font-mono text-[13.5px] font-medium tabular-nums text-[var(--accent-text)]">
                      {activeSwatch ? `${activeSwatch.name} · ` : ""}
                      {draftHue}°
                    </span>
                  </div>

                  <input
                    id="pg-hue-range"
                    type="range"
                    min={0}
                    max={359}
                    step={1}
                    value={draftHue}
                    aria-valuetext={`${draftHue} degrees${activeSwatch ? `, ${activeSwatch.name}` : ""}`}
                    className="pg-hue-slider"
                    onPointerDown={() => {
                      draggingHueRef.current = true;
                    }}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setDraftHue(next);
                      previewSettings({ hue: next });
                    }}
                    onPointerUp={(e) => {
                      commitHue(Number((e.target as HTMLInputElement).value));
                    }}
                    onKeyUp={(e) => {
                      commitHue(Number((e.target as HTMLInputElement).value));
                    }}
                    onBlur={(e) => {
                      if (draggingHueRef.current) {
                        commitHue(Number((e.target as HTMLInputElement).value));
                      }
                    }}
                  />

                  {/* Seven hue swatches */}
                  <div
                    role="group"
                    aria-label="Accent color presets"
                    className="flex items-center justify-between gap-1.5 pt-0.5"
                  >
                    {PLAYGROUND_HUE_SWATCHES.map((swatch) => {
                      const selected = draftHue === swatch.hue;
                      const previewColor = computePlaygroundTokens({
                        ...settings,
                        hue: swatch.hue,
                      }).primary;
                      return (
                        <button
                          key={swatch.hue}
                          type="button"
                          aria-label={`${swatch.name} (${swatch.hue} degrees)`}
                          aria-pressed={selected}
                          onClick={() => commitHue(swatch.hue)}
                          className="group relative inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                        >
                          <span
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105"
                            style={{
                              backgroundColor: previewColor,
                              boxShadow: selected
                                ? `0 0 0 2px var(--pg-surface), 0 0 0 4px ${previewColor}`
                                : "inset 0 0 0 1px rgba(0,0,0,0.12)",
                              color: swatchInk(previewColor),
                            }}
                          >
                            {selected && (
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" aria-hidden="true" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Corner radius */}
                <motion.div {...stagger(3)} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="pg-radius-range"
                      className="text-[14px] font-semibold text-[var(--pg-ink)]"
                    >
                      Corner radius
                    </label>
                    <span className="font-mono text-[13.5px] font-medium tabular-nums text-[var(--accent-text)]">
                      {draftRadius}px
                    </span>
                  </div>

                  <input
                    id="pg-radius-range"
                    type="range"
                    min={0}
                    max={24}
                    step={1}
                    value={draftRadius}
                    aria-valuetext={`${draftRadius} pixels`}
                    className="pg-radius-slider"
                    style={{ "--pg-fill": radiusFillPct } as React.CSSProperties}
                    onPointerDown={() => {
                      draggingRadiusRef.current = true;
                    }}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setDraftRadius(next);
                      previewSettings({ radius: next });
                    }}
                    onPointerUp={(e) => {
                      commitRadius(Number((e.target as HTMLInputElement).value));
                    }}
                    onKeyUp={(e) => {
                      commitRadius(Number((e.target as HTMLInputElement).value));
                    }}
                    onBlur={(e) => {
                      if (draggingRadiusRef.current) {
                        commitRadius(Number((e.target as HTMLInputElement).value));
                      }
                    }}
                  />

                  <div
                    role="group"
                    aria-label="Corner radius presets"
                    className="grid grid-cols-3 gap-2"
                  >
                    {PLAYGROUND_RADIUS_PRESETS.map((preset) => {
                      const selected = draftRadius === preset.value;
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => commitRadius(preset.value)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[var(--pg-radius-sm,9px)] border px-2 text-[12.5px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                          style={{
                            borderColor: selected ? "var(--primary)" : "var(--pg-border)",
                            backgroundColor: selected
                              ? "var(--pg-accent-soft, rgba(255,130,62,0.12))"
                              : "var(--pg-surface-soft)",
                            color: selected ? "var(--accent-text)" : "var(--pg-ink)",
                          }}
                        >
                          <CornerDiagram value={preset.value} />
                          <span>{preset.label}</span>
                          <span className="font-mono text-[11px] tabular-nums opacity-75">
                            {preset.value}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                <div className="border-t border-[var(--pg-border)]" aria-hidden="true" />

                {/* Toggles */}
                <motion.div {...stagger(4)} className="space-y-1">
                  <ToggleRow
                    id="pg-toggle-blueprint"
                    icon={<Grid3x3 className="h-[17px] w-[17px]" />}
                    title="Blueprint grid"
                    description="Overlay a guide on every page"
                    checked={settings.blueprint}
                    onToggle={handleToggleBlueprint}
                  />
                  <ToggleRow
                    id="pg-toggle-devfont"
                    icon={<Type className="h-[17px] w-[17px]" />}
                    title="Developer font"
                    description="Use monospace across the site"
                    checked={settings.developerFont}
                    onToggle={handleToggleFont}
                  />
                </motion.div>
              </div>

              {/* Footer */}
              <motion.div
                {...stagger(5)}
                className="shrink-0 space-y-3 border-t border-[var(--pg-border)] px-6 pt-4 pb-5"
              >
                <p className="text-center text-[12px] text-[var(--pg-muted)]">
                  Changes apply site-wide in this tab
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--pg-radius-md,12px)] border border-[var(--pg-border-strong)] bg-transparent px-4 text-[14px] font-medium text-[var(--pg-ink)] transition-colors hover:border-[var(--primary)] hover:bg-[var(--pg-surface-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  <RotateCcw
                    className={`h-4 w-4 ${resetSpin ? "pg-reset-spinning" : ""}`}
                    aria-hidden="true"
                  />
                  <span>Reset to defaults</span>
                </button>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
