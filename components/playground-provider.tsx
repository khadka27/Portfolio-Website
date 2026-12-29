"use client";

import * as React from "react";
import {
  DEFAULT_PLAYGROUND_SETTINGS,
  PLAYGROUND_OPEN_EVENT,
  PLAYGROUND_TOGGLE_EVENT,
  type PlaygroundSettings,
  applyPlaygroundSettingsToRoot,
  clearPlaygroundSettings,
  normalizePlaygroundSettings,
  readPlaygroundSettings,
  writePlaygroundSettings,
} from "@/lib/playground-settings";

type PlaygroundContextValue = {
  settings: PlaygroundSettings;
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  /** Batches root CSS variable writes to at most one update per animation frame without persisting every drag tick. */
  previewSettings: (partial: Partial<PlaygroundSettings>) => void;
  /** Commits settings to React state, root CSS variables, and sessionStorage. */
  commitSettings: (next: PlaygroundSettings | ((prev: PlaygroundSettings) => PlaygroundSettings)) => void;
  resetSettings: () => void;
};

const PlaygroundContext = React.createContext<PlaygroundContextValue | null>(null);

export function PlaygroundProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = React.useState<PlaygroundSettings>(DEFAULT_PLAYGROUND_SETTINGS);
  const [isOpen, setIsOpen] = React.useState(false);

  const settingsRef = React.useRef<PlaygroundSettings>(DEFAULT_PLAYGROUND_SETTINGS);
  const pendingRef = React.useRef<PlaygroundSettings | null>(null);
  const rafRef = React.useRef<number | null>(null);

  // Sync from sessionStorage once on mount without overwriting stored prefs with defaults.
  React.useEffect(() => {
    const stored = readPlaygroundSettings();
    settingsRef.current = stored;
    setSettings(stored);
    applyPlaygroundSettingsToRoot(stored);
  }, []);

  // Listen to global launcher events (header trigger, command palette, mobile menu)
  React.useEffect(() => {
    const onOpen = () => setIsOpen(true);
    const onToggle = () => setIsOpen((v) => !v);
    window.addEventListener(PLAYGROUND_OPEN_EVENT, onOpen);
    window.addEventListener(PLAYGROUND_TOGGLE_EVENT, onToggle);
    return () => {
      window.removeEventListener(PLAYGROUND_OPEN_EVENT, onOpen);
      window.removeEventListener(PLAYGROUND_TOGGLE_EVENT, onToggle);
    };
  }, []);

  // Sync root attribute so toolbar triggers can reflect active state without subscribing to slider updates.
  React.useEffect(() => {
    document.documentElement.dataset.playgroundOpen = isOpen ? "true" : "false";
    window.dispatchEvent(new CustomEvent("playground-open-change", { detail: { open: isOpen } }));
  }, [isOpen]);

  // Flush any pending rAF root write on unmount or pagehide
  React.useEffect(() => {
    const flush = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (pendingRef.current) {
        applyPlaygroundSettingsToRoot(pendingRef.current);
        writePlaygroundSettings(pendingRef.current);
        pendingRef.current = null;
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const previewSettings = React.useCallback((partial: Partial<PlaygroundSettings>) => {
    const merged = normalizePlaygroundSettings({ ...settingsRef.current, ...partial });
    settingsRef.current = merged;
    pendingRef.current = merged;
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (pendingRef.current) {
          applyPlaygroundSettingsToRoot(pendingRef.current);
          pendingRef.current = null;
        }
      });
    }
  }, []);

  const commitSettings = React.useCallback(
    (next: PlaygroundSettings | ((prev: PlaygroundSettings) => PlaygroundSettings)) => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      pendingRef.current = null;
      const resolved = normalizePlaygroundSettings(
        typeof next === "function" ? next(settingsRef.current) : next
      );
      settingsRef.current = resolved;
      setSettings(resolved);
      applyPlaygroundSettingsToRoot(resolved);
      writePlaygroundSettings(resolved);
    },
    []
  );

  const resetSettings = React.useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pendingRef.current = null;
    const def = { ...DEFAULT_PLAYGROUND_SETTINGS };
    settingsRef.current = def;
    setSettings(def);
    applyPlaygroundSettingsToRoot(def);
    clearPlaygroundSettings();
  }, []);

  const openDrawer = React.useCallback(() => setIsOpen(true), []);
  const closeDrawer = React.useCallback(() => setIsOpen(false), []);
  const toggleDrawer = React.useCallback(() => setIsOpen((v) => !v), []);

  const value = React.useMemo<PlaygroundContextValue>(
    () => ({
      settings,
      isOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      previewSettings,
      commitSettings,
      resetSettings,
    }),
    [settings, isOpen, openDrawer, closeDrawer, toggleDrawer, previewSettings, commitSettings, resetSettings]
  );

  return (
    <PlaygroundContext.Provider value={value}>
      {/* Single global 32px blueprint overlay mounted once above opaque sections and below overlays */}
      <div aria-hidden="true" className="pg-blueprint-overlay" />
      {children}
    </PlaygroundContext.Provider>
  );
}

export function usePlayground() {
  const ctx = React.useContext(PlaygroundContext);
  if (!ctx) {
    throw new Error("usePlayground must be used inside <PlaygroundProvider />");
  }
  return ctx;
}
