"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type React from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FileJson,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import {
  ACHIEVEMENTS_STORAGE_KEY,
  IDE_ACHIEVEMENT_ID,
  IDE_COMPLETED_STORAGE_KEY,
  IDE_FILES,
  IDE_FILE_MAP,
  type IDEFileId,
  type IDEOutputLine,
} from "@/components/ide/ide-data";
import { renderCodeLine } from "@/components/ide/syntax-tokens";
import { KeycapArtwork } from "@/components/ide/keycap-artwork";

type RunStatus = "ready" | "running" | "complete";
type CopyState = "idle" | "copied" | "fallback";

function FileTypeIcon({ id, className = "h-3.5 w-3.5" }: { id: IDEFileId; className?: string }) {
  switch (id) {
    case "README.md":
      return <FileText className={`${className} text-sky-600 dark:text-sky-400`} aria-hidden="true" />;
    case "skills.json":
      return <FileJson className={`${className} text-amber-600 dark:text-amber-400`} aria-hidden="true" />;
    case "experience.ts":
      return <FileCode2 className={`${className} text-blue-600 dark:text-blue-400`} aria-hidden="true" />;
    case "compile.sh":
      return <Terminal className={`${className} text-emerald-600 dark:text-emerald-400`} aria-hidden="true" />;
  }
}

export default function IDEPlayground() {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const reducedMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const windowWrapRef = useRef<HTMLDivElement>(null);
  const terminalLogRef = useRef<HTMLDivElement>(null);
  const focusTriggerRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const timersRef = useRef<number[]>([]);
  const copyTimerRef = useRef<number | null>(null);
  const savedScrollYRef = useRef<number>(0);
  const hasDispatchedUnlockRef = useRef<boolean>(false);
  const activeRunIdRef = useRef<number>(0);

  const headerInView = useInView(headerRef, { once: true, amount: 0.25 });

  const [activeFileId, setActiveFileId] = useState<IDEFileId>("README.md");
  const [completedFiles, setCompletedFiles] = useState<IDEFileId[]>([]);
  const [status, setStatus] = useState<RunStatus>("ready");
  const [logs, setLogs] = useState<IDEOutputLine[]>([]);
  const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [focusPlaceholderHeight, setFocusPlaceholderHeight] = useState<number>(0);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const shouldRestoreFocusRef = useRef<boolean>(false);
  const [pressTrigger, setPressTrigger] = useState<number>(0);
  const [shortcutLabel, setShortcutLabel] = useState<string>("Ctrl+↵");
  const [shortcutText, setShortcutText] = useState<string>("Ctrl+Enter");
  const [hasSettledTilt, setHasSettledTilt] = useState<boolean>(false);
  const [isWideViewport, setIsWideViewport] = useState<boolean>(false);
  const [showUnlockedBanner, setShowUnlockedBanner] = useState<boolean>(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  const activeFile = IDE_FILE_MAP[activeFileId];
  const codeLines = activeFile.code.split("\n");
  const totalFiles = IDE_FILES.length;
  const completedCount = completedFiles.length;
  const isAllUnlocked = completedCount >= totalFiles;

  // Scroll-linked perspective settle for the editor window (element-relative)
  const { scrollYProgress } = useScroll({
    target: windowWrapRef,
    offset: ["start 0.92", "start 0.45"],
  });

  const scrollRotateX = useTransform(scrollYProgress, [0, 1], [4.5, 0]);
  const scrollScale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);
  const scrollTranslateY = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const glintX = useTransform(scrollYProgress, [0, 1], ["-110%", "145%"]);
  const glintOpacity = useTransform(scrollYProgress, [0, 0.45, 0.85, 1], [0, 0.85, 0.55, 0]);

  const useScrollTilt = isWideViewport && !reducedMotion && !hasSettledTilt && !isFocusMode;

  // Hydrate client preferences, platform shortcut label & persisted progress
  useEffect(() => {
    // Platform-appropriate shortcut hint
    const platform =
      (typeof navigator !== "undefined" &&
        ((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
          navigator.platform ||
          navigator.userAgent)) ||
      "";
    const isApple = /mac|iphone|ipad|ipod/i.test(platform);
    setShortcutLabel(isApple ? "⌘↵" : "Ctrl+↵");
    setShortcutText(isApple ? "Cmd+Enter" : "Ctrl+Enter");

    // Viewport check for skipping perspective tilt on phones
    const mq = window.matchMedia("(min-width: 680px)");
    const updateViewport = () => setIsWideViewport(mq.matches);
    updateViewport();
    mq.addEventListener("change", updateViewport);

    // Hydrate saved completed files
    try {
      const saved = window.localStorage.getItem(IDE_COMPLETED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const validIds = parsed.filter(
            (id): id is IDEFileId => typeof id === "string" && id in IDE_FILE_MAP
          );
          const unique = Array.from(new Set(validIds));
          setCompletedFiles(unique);
          if (unique.length >= IDE_FILES.length) {
            setShowUnlockedBanner(true);
          }
        }
      }

      const achRaw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
      if (achRaw) {
        const achParsed = JSON.parse(achRaw);
        if (Array.isArray(achParsed) && achParsed.includes(IDE_ACHIEVEMENT_ID)) {
          hasDispatchedUnlockRef.current = true;
        }
      }
    } catch {
      // Ignore storage failures cleanly
    }

    return () => {
      mq.removeEventListener("change", updateViewport);
    };
  }, []);

  // Automatically settle tilt once scroll progress reaches near 1
  useEffect(() => {
    if (hasSettledTilt || !isWideViewport || reducedMotion) return;
    return scrollYProgress.on("change", (latest) => {
      if (latest >= 0.98) {
        setHasSettledTilt(true);
      }
    });
  }, [scrollYProgress, hasSettledTilt, isWideViewport, reducedMotion]);

  // Clear all pending simulated output timers
  const cancelPendingTimers = useCallback(() => {
    activeRunIdRef.current += 1;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      cancelPendingTimers();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [cancelPendingTimers]);

  // Keep terminal scrolled to the newest line inside the log container only
  useEffect(() => {
    if (terminalLogRef.current && isTerminalOpen && logs.length > 0) {
      terminalLogRef.current.scrollTop = terminalLogRef.current.scrollHeight;
    }
  }, [logs, isTerminalOpen]);

  // Focus mode Escape handling & body scroll lock
  const exitFocusMode = useCallback(() => {
    shouldRestoreFocusRef.current = true;
    setIsFocusMode(false);
    const scrollY = savedScrollYRef.current;
    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
    });
  }, []);

  const enterFocusMode = useCallback(() => {
    savedScrollYRef.current = window.scrollY;
    if (windowWrapRef.current) {
      setFocusPlaceholderHeight(windowWrapRef.current.getBoundingClientRect().height);
    }
    setHasSettledTilt(true);
    setIsFocusMode(true);
  }, []);

  useEffect(() => {
    if (isFocusMode) {
      requestAnimationFrame(() => {
        focusTriggerRef.current?.focus();
      });
    } else if (shouldRestoreFocusRef.current) {
      shouldRestoreFocusRef.current = false;
      requestAnimationFrame(() => {
        focusTriggerRef.current?.focus();
      });
    }
  }, [isFocusMode]);

  useEffect(() => {
    if (!isFocusMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        exitFocusMode();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isFocusMode, exitFocusMode]);

  // Mark a file completed once, persist, and unlock achievement on 4/4
  const markFileCompleted = useCallback((fileId: IDEFileId) => {
    setCompletedFiles((prev) => {
      if (prev.includes(fileId)) return prev;
      const next = [...prev, fileId];
      try {
        window.localStorage.setItem(IDE_COMPLETED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }

      if (next.length >= IDE_FILES.length) {
        setShowUnlockedBanner(true);
        if (!hasDispatchedUnlockRef.current) {
          hasDispatchedUnlockRef.current = true;
          setLiveAnnouncement("IDE Explorer unlocked. All 4 files completed.");
          window.dispatchEvent(
            new CustomEvent("achievement-unlock", { detail: { id: IDE_ACHIEVEMENT_ID } })
          );
        }
      } else {
        setLiveAnnouncement(`Completed ${fileId}. ${next.length} of ${IDE_FILES.length} files run.`);
      }
      return next;
    });
  }, []);

  // File switch cancels pending timers so outputs never bleed across files
  const handleSelectFile = useCallback(
    (fileId: IDEFileId) => {
      if (fileId === activeFileId) return;
      cancelPendingTimers();
      setActiveFileId(fileId);
      setStatus("ready");
      setLogs([]);
      setIsTerminalOpen(false);
      setCopyState("idle");
      setHasSettledTilt(true);
    },
    [activeFileId, cancelPendingTimers]
  );

  // Run simulated demo for the active file
  const handleRunDemo = useCallback(() => {
    if (status === "running") return;

    cancelPendingTimers();
    setHasSettledTilt(true);
    setPressTrigger((c) => c + 1);
    setStatus("running");
    setLogs([]);
    setIsTerminalOpen(true);

    const file = IDE_FILE_MAP[activeFileId];
    const runId = activeRunIdRef.current;
    const stepMs = reducedMotion ? 0 : 190;

    if (reducedMotion) {
      setLogs(file.output);
      setStatus("complete");
      markFileCompleted(file.id);
      return;
    }

    file.output.forEach((line, index) => {
      const tid = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        setLogs((prev) => [...prev, line]);

        if (index === file.output.length - 1) {
          const finishId = window.setTimeout(() => {
            if (activeRunIdRef.current !== runId) return;
            setStatus("complete");
            markFileCompleted(file.id);
          }, 140);
          timersRef.current.push(finishId);
        }
      }, index * stepMs);
      timersRef.current.push(tid);
    });
  }, [activeFileId, status, reducedMotion, cancelPendingTimers, markFileCompleted]);

  // Clear terminal output (preserves earned progress!)
  const handleClearTerminal = useCallback(() => {
    cancelPendingTimers();
    setLogs([]);
    setStatus("ready");
    setIsTerminalOpen(false);
  }, [cancelPendingTimers]);

  // Copy raw code without line numbers or markup
  const handleCopyCode = useCallback(async () => {
    const raw = activeFile.code;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(raw);
        setCopyState("copied");
        setLiveAnnouncement(`Copied ${activeFile.name} to clipboard.`);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      // Fallback: keep code selectable and inform concisely
      setCopyState("fallback");
      setLiveAnnouncement("Clipboard unavailable. Select the code text to copy.");
    }

    copyTimerRef.current = window.setTimeout(() => {
      setCopyState("idle");
    }, 2400);
  }, [activeFile]);

  // Keyboard shortcut Ctrl/Cmd + Enter scoped strictly inside the section / focus mode
  const handleSectionKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        handleRunDemo();
      }
    },
    [handleRunDemo]
  );

  // Keyboard nav across tabs (Left / Right / Home / End)
  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % IDE_FILES.length;
      else if (e.key === "ArrowLeft")
        nextIndex = (currentIndex - 1 + IDE_FILES.length) % IDE_FILES.length;
      else if (e.key === "Home") nextIndex = 0;
      else if (e.key === "End") nextIndex = IDE_FILES.length - 1;

      if (nextIndex !== null) {
        e.preventDefault();
        const nextFile = IDE_FILES[nextIndex];
        handleSelectFile(nextFile.id);
        tabRefs.current[nextFile.id]?.focus();
      }
    },
    [handleSelectFile]
  );

  const statusLabel =
    status === "running" ? "Running" : status === "complete" ? "Complete" : "Ready";

  const editorWindowContent = (
    <div
      className={`flex flex-col overflow-hidden rounded-[18px] border border-[#D8D2C6] dark:border-[rgba(250,248,244,0.12)] bg-[#FFFFFF] dark:bg-[#15171B] shadow-[0_20px_50px_-28px_rgba(20,18,15,0.28)] dark:shadow-[0_28px_68px_-28px_rgba(0,0,0,0.68)] relative ${
        isFocusMode ? "w-full h-full max-w-[1220px] max-h-[860px] mx-auto" : "w-full"
      }`}
      onPointerDown={() => setHasSettledTilt(true)}
      onFocusCapture={() => setHasSettledTilt(true)}
    >
      {/* Subtle copper scroll glint along top rim */}
      {useScrollTilt && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] z-20 overflow-hidden"
          style={{ opacity: glintOpacity }}
        >
          <motion.div
            className="h-full w-1/2 bg-gradient-to-r from-transparent via-[var(--primary)] to-transparent"
            style={{ x: glintX }}
          />
        </motion.div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-2 bg-[#F6F3ED] dark:bg-[#111317] border-b border-[#DDD8CE] dark:border-[rgba(250,248,244,0.09)]">
        {/* Left: non-interactive window dots + workspace path */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D8D1C5] dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#D8D1C5] dark:bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#D8D1C5] dark:bg-white/15" />
          </div>
          <span className="font-mono text-[12px] text-muted-foreground truncate">
            abishek-workspace
          </span>
        </div>

        {/* Right: focus mode + Run demo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            ref={focusTriggerRef}
            type="button"
            onClick={() => (isFocusMode ? exitFocusMode() : enterFocusMode())}
            aria-pressed={isFocusMode}
            aria-label={isFocusMode ? "Exit focus mode" : "Enter focus mode"}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 rounded-lg border border-border bg-card/80 dark:bg-white/[0.04] text-foreground/85 hover:text-foreground hover:bg-muted/80 dark:hover:bg-white/[0.08] text-[12px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isFocusMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Exit focus</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Focus</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRunDemo}
            disabled={status === "running"}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[34px] px-3.5 rounded-lg bg-primary text-primary-foreground hover:bg-[var(--primary-hover)] disabled:opacity-75 disabled:cursor-not-allowed text-[12.5px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {status === "running" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Running…</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Run demo</span>
                <kbd className="hidden md:inline-flex items-center rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10.5px] font-medium leading-none">
                  {shortcutLabel}
                </kbd>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split: Explorer + Editor */}
      <div className={`flex flex-1 min-h-0 ${isFocusMode ? "overflow-hidden" : ""}`}>
        {/* Left Explorer (>= 850px) */}
        <aside
          aria-label="Workspace files"
          className="hidden min-[850px]:flex flex-col w-[216px] shrink-0 bg-[#F6F3ED]/70 dark:bg-[#111317] border-r border-[#DDD8CE] dark:border-[rgba(250,248,244,0.09)] select-none"
        >
          <div className="px-4 pt-3.5 pb-2 text-[10.5px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Explorer
          </div>

          <ul className="flex-1 px-2 space-y-0.5" role="list">
            {IDE_FILES.map((file) => {
              const isSelected = file.id === activeFileId;
              const isDone = completedFiles.includes(file.id);

              return (
                <li key={file.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectFile(file.id)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-mono transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "bg-primary/14 dark:bg-primary/15 text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileTypeIcon id={file.id} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{file.name}</span>
                    </span>
                    {isDone && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-label="Completed"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* IDE Explorer 4-segment progress */}
          <div
            className={`px-4 py-3.5 border-t border-[#DDD8CE] dark:border-[rgba(250,248,244,0.08)] transition-colors ${
              showUnlockedBanner ? "bg-primary/[0.08]" : ""
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono mb-2">
              <span className="text-foreground/85 font-medium flex items-center gap-1.5">
                {isAllUnlocked && (
                  <Sparkles className="h-3 w-3 text-accent-text shrink-0" aria-hidden="true" />
                )}
                <span>IDE Explorer</span>
              </span>
              <span className="tabular-nums text-muted-foreground">
                {completedCount}/{totalFiles}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
              {IDE_FILES.map((file, idx) => {
                const filled = idx < completedCount;
                return (
                  <div
                    key={file.id}
                    className="h-1.5 rounded-full bg-[#DDD8CE] dark:bg-white/10 overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        filled ? "w-full bg-primary" : "w-0 bg-primary"
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {showUnlockedBanner && (
              <p className="mt-2 text-[11px] font-medium text-accent-text">
                IDE Explorer unlocked
              </p>
            )}
          </div>
        </aside>

        {/* Right Code Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Tabs row (>= 680px) + Copy button */}
          <div className="hidden min-[680px]:flex items-center justify-between gap-2 bg-[#F6F3ED] dark:bg-[#111317] border-b border-[#DDD8CE] dark:border-[rgba(250,248,244,0.09)] pr-2.5">
            <div
              role="tablist"
              aria-label="Open files"
              className="flex items-stretch min-w-0"
            >
              {IDE_FILES.map((file, index) => {
                const isSelected = file.id === activeFileId;
                const isDone = completedFiles.includes(file.id);

                return (
                  <button
                    key={file.id}
                    ref={(el) => {
                      tabRefs.current[file.id] = el;
                    }}
                    id={`${uid}-tab-${file.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`${uid}-panel`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => handleSelectFile(file.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-[12.5px] font-mono border-r border-[#DDD8CE]/70 dark:border-[rgba(250,248,244,0.07)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring whitespace-nowrap ${
                      isSelected
                        ? "bg-[#FFFFFF] dark:bg-[#15171B] text-foreground font-medium"
                        : "text-muted-foreground hover:text-foreground hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <FileTypeIcon id={file.id} className="h-3.5 w-3.5 shrink-0" />
                    <span>{file.name}</span>
                    {isDone && (
                      <Check
                        className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-label="Completed"
                      />
                    )}
                    {isSelected && (
                      <motion.span
                        layoutId={`${uid}-active-tab`}
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                        }
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-md text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Copy ${activeFile.name}`}
            >
              {copyState === "copied" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                </>
              ) : copyState === "fallback" ? (
                <span className="text-accent-text">Select to copy</span>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Mobile file picker (< 680px) + Copy button */}
          <div className="flex min-[680px]:hidden items-center gap-2 px-3 py-2 bg-[#F6F3ED] dark:bg-[#111317] border-b border-[#DDD8CE] dark:border-[rgba(250,248,244,0.09)]">
            <label htmlFor={`${uid}-file-select`} className="sr-only">
              Active file
            </label>
            <select
              id={`${uid}-file-select`}
              value={activeFileId}
              onChange={(e) => handleSelectFile(e.target.value as IDEFileId)}
              className="flex-1 min-w-0 min-h-[44px] px-3 rounded-lg border border-border bg-card text-foreground font-mono text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {IDE_FILES.map((file) => {
                const done = completedFiles.includes(file.id);
                return (
                  <option key={file.id} value={file.id}>
                    {file.name}
                    {done ? " ✓" : ""}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-lg border border-border bg-card text-foreground/85 text-[12.5px] font-medium shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`Copy ${activeFile.name}`}
            >
              {copyState === "copied" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : copyState === "fallback" ? (
                <span className="text-accent-text text-[11.5px]">Select text</span>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          {/* Code Pane */}
          <div
            id={`${uid}-panel`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${activeFileId}`}
            className={`relative flex-1 min-h-[220px] sm:min-h-[260px] overflow-auto bg-[#FFFFFF] dark:bg-[#15171B] ${
              isFocusMode ? "max-h-none" : "max-h-[320px] sm:max-h-[340px]"
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeFileId}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
                className="p-4 sm:p-5 font-mono text-[13.5px] sm:text-[14.5px] leading-[1.78] select-text"
              >
                <div className="min-w-0">
                  {codeLines.map((line, i) => {
                    const staggerDelay = reducedMotion || i > 7 ? 0 : i * 0.016;
                    return (
                      <motion.div
                        key={i}
                        initial={
                          reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 3 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.18,
                          delay: staggerDelay,
                          ease: "easeOut",
                        }}
                        className="flex items-start gap-3 sm:gap-5 rounded-sm hover:bg-black/[0.025] dark:hover:bg-white/[0.025] px-1 -mx-1"
                      >
                        <span
                          aria-hidden="true"
                          className="w-6 shrink-0 text-right tabular-nums text-[12px] leading-[2.05] text-[#9A9CA3] dark:text-[#5B616E] select-none"
                        >
                          {i + 1}
                        </span>
                        <code className="flex-1 min-w-0 whitespace-pre-wrap break-words sm:whitespace-pre">
                          {renderCodeLine(line, activeFile.language)}
                        </code>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Terminal Output Console */}
      <div className="border-t border-[#DDD8CE] dark:border-[rgba(250,248,244,0.09)] bg-[#F1EDE5] dark:bg-[#0D0F12]">
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 min-h-[44px] sm:min-h-[38px] border-b border-[#DDD8CE]/70 dark:border-[rgba(250,248,244,0.07)]">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              Terminal
            </span>
            <span className="inline-flex items-center rounded-full border border-border bg-card/70 dark:bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              Simulated output
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleClearTerminal}
              disabled={logs.length === 0 && status !== "running"}
              className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-[28px] px-2 rounded text-[11.5px] font-mono text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Clear terminal output"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            <button
              type="button"
              onClick={() => setIsTerminalOpen((open) => !open)}
              aria-expanded={isTerminalOpen}
              aria-label={isTerminalOpen ? "Collapse terminal" : "Expand terminal"}
              className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-[28px] px-2 rounded text-[11.5px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isTerminalOpen ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isTerminalOpen ? "Hide" : "Expand"}</span>
            </button>
          </div>
        </div>

        <div
          ref={terminalLogRef}
          role="log"
          aria-live="polite"
          aria-atomic="false"
          className={`font-mono text-[12.5px] sm:text-[13px] leading-[1.65] overflow-y-auto transition-all duration-200 px-4 ${
            isTerminalOpen && logs.length > 0
              ? "py-3 max-h-[220px]"
              : isTerminalOpen
              ? "py-3 max-h-[120px]"
              : "py-2.5 max-h-[48px]"
          }`}
        >
          {logs.length === 0 ? (
            <p className="text-muted-foreground truncate sm:whitespace-normal">
              Run <span className="text-foreground/85">{activeFile.commandLabel}</span> with{" "}
              <span className="text-foreground/85">Run demo</span> or{" "}
              <span className="text-foreground/85">{shortcutText}</span>.
            </p>
          ) : (
            <div className="space-y-0.5">
              {logs.map((entry, idx) => (
                <div
                  key={`${activeFileId}-${idx}`}
                  className={
                    entry.tone === "cmd"
                      ? "text-sky-700 dark:text-sky-400 font-medium"
                      : entry.tone === "heading"
                      ? "text-foreground font-semibold pt-0.5"
                      : entry.tone === "success"
                      ? "text-emerald-700 dark:text-emerald-400 font-medium pt-0.5"
                      : entry.tone === "muted"
                      ? "text-muted-foreground"
                      : "text-foreground/85"
                  }
                >
                  {entry.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Slim Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-1.5 bg-[#EAE5DC] dark:bg-[#111317] border-t border-[#D8D2C6] dark:border-[rgba(250,248,244,0.09)] font-mono text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-foreground/80">{activeFile.languageLabel}</span>
          <span className="hidden sm:inline text-muted-foreground/50">·</span>
          <span className="hidden sm:inline truncate">{activeFile.summary}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Progress moves to status bar below 850px */}
          <span className="min-[850px]:hidden tabular-nums text-foreground/85">
            {isAllUnlocked ? "Unlocked · " : "IDE Explorer · "}
            {completedCount}/{totalFiles}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full ${
                status === "running"
                  ? "bg-primary animate-pulse"
                  : status === "complete"
                  ? "bg-emerald-500"
                  : "bg-muted-foreground/50"
              }`}
            />
            <span
              className={
                status === "running"
                  ? "text-accent-text font-medium"
                  : status === "complete"
                  ? "text-emerald-700 dark:text-emerald-400 font-medium"
                  : "text-muted-foreground"
              }
            >
              {statusLabel}
            </span>
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      ref={sectionRef}
      id="ide-playground"
      aria-labelledby={`${uid}-heading`}
      onKeyDown={handleSectionKeyDown}
      className="relative bg-background border-t border-border/50 py-14 sm:py-16 lg:py-16 overflow-x-clip"
    >
      {/* Screen-reader polite announcement region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with engraved SVG keycap in upper right */}
        <div
          ref={headerRef}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-8 mb-6 sm:mb-7"
        >
          <div className="max-w-[580px] space-y-3.5">
            <motion.div
              initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              animate={headerInView ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: reducedMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3"
            >
              <span className="h-[1.5px] w-6 bg-primary shrink-0" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-text">
                Interactive Console
              </span>
            </motion.div>

            <motion.h2
              id={`${uid}-heading`}
              initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              animate={headerInView ? { opacity: 1, y: 0 } : undefined}
              transition={{
                duration: reducedMotion ? 0 : 0.45,
                delay: reducedMotion ? 0 : 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-[36px] sm:text-[48px] lg:text-[62px] font-semibold tracking-[-0.035em] leading-[1.04] text-foreground"
            >
              Developer playground<span className="text-primary">.</span>
            </motion.h2>

            <motion.p
              initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              animate={headerInView ? { opacity: 1, y: 0 } : undefined}
              transition={{
                duration: reducedMotion ? 0 : 0.45,
                delay: reducedMotion ? 0 : 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="text-[15.5px] sm:text-[17px] text-muted-foreground leading-[1.6] max-w-[46ch]"
            >
              Pick a file and run a demo to explore how I build web apps.
            </motion.p>
          </div>

          <KeycapArtwork
            pressTrigger={pressTrigger}
            reducedMotion={reducedMotion}
            className="w-[190px] sm:w-[230px] md:w-[260px] lg:w-[290px] shrink-0 self-center md:self-end"
          />
        </div>

        {/* Inline Editor Window Wrapper (anchor for scroll-linked perspective) */}
        <div
          ref={windowWrapRef}
          style={{
            perspective: useScrollTilt ? "1600px" : undefined,
            minHeight: isFocusMode && focusPlaceholderHeight > 0 ? `${focusPlaceholderHeight}px` : undefined,
          }}
        >
          {!isFocusMode && (
            <motion.div
              style={
                useScrollTilt
                  ? {
                      rotateX: scrollRotateX,
                      scale: scrollScale,
                      y: scrollTranslateY,
                      transformOrigin: "center top",
                      willChange: "transform",
                    }
                  : undefined
              }
            >
              {editorWindowContent}
            </motion.div>
          )}
        </div>
      </div>

      {/* Focus Mode Viewport Overlay */}
      <AnimatePresence>
        {isFocusMode && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Developer playground focus mode"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            className="fixed inset-0 z-[9990] bg-black/70 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
            onClick={(e) => {
              if (e.target === e.currentTarget) exitFocusMode();
            }}
          >
            <motion.div
              initial={reducedMotion ? { scale: 1, opacity: 1 } : { scale: 0.97, opacity: 0.9 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={reducedMotion ? { scale: 1, opacity: 1 } : { scale: 0.98, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full flex items-center justify-center"
            >
              {editorWindowContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
