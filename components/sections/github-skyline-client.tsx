"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Trees,
  Waves,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type GitHubCalendarData,
  type GitHubCalendarResult,
  GITHUB_LOGIN,
  buildWeekColumns,
  formatContributionCount,
  formatContributionDate,
  formatDateRange,
  formatDayCount,
  formatShortDate,
} from "@/lib/github-calendar-core";
import {
  CONTRIBUTION_WORLD_META,
  type ContributionVariant,
  type ContributionWorldsApi,
  type FocusWeekWindow,
} from "@/lib/contribution-world-meta";
import ContributionCalendar2D from "@/components/sections/contribution-calendar-2d";

const LazyContributionWorlds = dynamic(
  () => import("@/components/ui/contribution-worlds").then((m) => m.ContributionWorlds),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-full min-h-[260px] w-full items-center justify-center sm:min-h-[340px] lg:min-h-[410px]"
        aria-busy="true"
      >
        <span className="font-mono text-xs tracking-wider opacity-65">Preparing 3D board…</span>
      </div>
    ),
  }
);

const STORAGE_KEY = "portfolio:skyline-theme";
const VALID_VARIANTS: readonly ContributionVariant[] = ["porcelain", "beach", "zoo"];
const WORLD_OPTIONS: Array<{
  id: ContributionVariant;
  label: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}> = [
  { id: "porcelain", label: "Porcelain", Icon: Building2 },
  { id: "beach", label: "Beach", Icon: Waves },
  { id: "zoo", label: "Zoo", Icon: Trees },
];

const UPDATED_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

function ZooSilhouette({ level }: { level: number }) {
  // Compact 14×14 silhouettes so color alone never carries meaning in Zoo legend.
  const paths = [
    <rect key="0" x="2" y="9" width="10" height="3" rx="1" />,
    <g key="1">
      <path d="M2 10a4.5 3.5 0 0 1 9 0v1H2v-1Z" />
      <circle cx="11.8" cy="9.2" r="1.3" />
    </g>,
    <g key="2">
      <ellipse cx="7" cy="7.5" rx="3" ry="4.5" />
      <circle cx="7" cy="2.6" r="1.8" />
    </g>,
    <g key="3">
      <rect x="2.5" y="5" width="7.5" height="5" rx="2" />
      <rect x="3" y="9.5" width="2" height="2.8" />
      <rect x="7.5" y="9.5" width="2" height="2.8" />
      <path d="M10 6.8h2.2v3.8" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>,
    <g key="4">
      <rect x="3" y="8" width="5.5" height="2.8" rx="1" />
      <rect x="3.4" y="10.2" width="1.1" height="2.8" />
      <rect x="7" y="10.2" width="1.1" height="2.8" />
      <rect x="7.4" y="2.2" width="1.3" height="6.2" />
      <circle cx="8.6" cy="2.1" r="1.2" />
    </g>,
  ];
  return (
    <svg
      viewBox="0 0 14 14"
      className="h-3.5 w-3.5 shrink-0 fill-current"
      aria-hidden="true"
    >
      {paths[level]}
    </svg>
  );
}

interface GitHubSkylineClientProps {
  initialResult: GitHubCalendarResult;
}

export default function GitHubSkylineClient({ initialResult }: GitHubSkylineClientProps) {
  const reduce = !!useReducedMotion();
  const [result, setResult] = React.useState<GitHubCalendarResult>(initialResult);
  const [retrying, setRetrying] = React.useState(false);

  // Default to porcelain; hydrate saved preference strictly after mount to avoid mismatch/flash.
  const [variant, setVariant] = React.useState<ContributionVariant>("porcelain");
  const [hydrated, setHydrated] = React.useState(false);

  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [fallbackReason, setFallbackReason] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const [show2DList, setShow2DList] = React.useState(false);
  const [isFinePointer, setIsFinePointer] = React.useState(true);
  const [nearViewport, setNearViewport] = React.useState(false);

  // Expanded view week window (keeps whole-period stats intact).
  const [windowWeeks, setWindowWeeks] = React.useState<number | null>(null);
  const [windowStart, setWindowStart] = React.useState<number>(0);

  const sectionRef = React.useRef<HTMLDivElement>(null);
  const inlineApiRef = React.useRef<ContributionWorldsApi | null>(null);
  const dialogApiRef = React.useRef<ContributionWorldsApi | null>(null);
  const expandTriggerRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && (VALID_VARIANTS as readonly string[]).includes(saved)) {
        setVariant(saved as ContributionVariant);
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
    const mq = window.matchMedia("(pointer: fine)");
    const mqCoarse = window.matchMedia("(pointer: coarse)");
    const updatePointer = () => {
      // Allow direct drag on fine-pointer desktops (and wide viewports without a strictly coarse-only touch screen).
      setIsFinePointer(mq.matches || (!mqCoarse.matches && window.innerWidth >= 768));
    };
    updatePointer();
    mq.addEventListener("change", updatePointer);
    mqCoarse.addEventListener("change", updatePointer);
    window.addEventListener("resize", updatePointer);
    setHydrated(true);
    return () => {
      mq.removeEventListener("change", updatePointer);
      mqCoarse.removeEventListener("change", updatePointer);
      window.removeEventListener("resize", updatePointer);
    };
  }, []);

  // Load Three.js & GLB only when near the viewport.
  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          obs.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleVariantChange = (next: ContributionVariant) => {
    setVariant(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
  };

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/github-calendar", { cache: "no-store" });
      const json = (await res.json()) as GitHubCalendarResult;
      if (json && typeof json === "object" && "ok" in json) {
        setResult(json);
        setSelectedIndex(null);
        setHoveredIndex(null);
      }
    } catch {
      // Keep current state cleanly.
    } finally {
      setRetrying(false);
    }
  };

  const data: GitHubCalendarData | null = result.data;
  const meta = CONTRIBUTION_WORLD_META[variant];
  const { weeks: totalWeeks } = React.useMemo(
    () => (data ? buildWeekColumns(data.days) : { weeks: 0 }),
    [data]
  );

  // Recent-weeks focus window for expanded mobile/detail view.
  const WINDOW_SIZE = 12;
  const activeFocusWindow: FocusWeekWindow | null =
    expanded && windowWeeks !== null && totalWeeks > windowWeeks
      ? { startWeek: windowStart, count: windowWeeks }
      : null;

  const openExpanded = () => {
    setExpanded(true);
    // Start mobile expanded view framed on the most recent weeks so days are easy to tap.
    if (window.innerWidth < 768 && totalWeeks > WINDOW_SIZE) {
      setWindowWeeks(WINDOW_SIZE);
      setWindowStart(Math.max(0, totalWeeks - WINDOW_SIZE));
    } else {
      setWindowWeeks(null);
      setWindowStart(0);
    }
  };

  const shiftWindow = (delta: number) => {
    if (windowWeeks === null) return;
    setWindowStart((prev) => Math.max(0, Math.min(totalWeeks - windowWeeks, prev + delta)));
  };

  const toggleRangeFocus = () => {
    if (windowWeeks === null) {
      setWindowWeeks(WINDOW_SIZE);
      setWindowStart(Math.max(0, totalWeeks - WINDOW_SIZE));
    } else {
      setWindowWeeks(null);
      setWindowStart(0);
    }
  };

  const activeApi = () => (expanded ? dialogApiRef.current : inlineApiRef.current);

  const displayIdx = hoveredIndex ?? selectedIndex;
  const displayDay = data && displayIdx !== null ? data.days[displayIdx] : undefined;
  const pinnedDay = data && selectedIndex !== null ? data.days[selectedIndex] : undefined;

  const readoutText = displayDay
    ? `${formatContributionDate(displayDay.date)} · ${formatContributionCount(displayDay.count)}`
    : isFinePointer
      ? "Drag to rotate · Ctrl+scroll to zoom · Click a day to pin"
      : "Swipe to scroll page · Tap Explore 3D to orbit and inspect days";

  const formattedUpdated = React.useMemo(() => {
    if (!data?.fetchedAt) return null;
    const d = new Date(data.fetchedAt);
    return Number.isNaN(d.getTime()) ? null : UPDATED_FMT.format(d);
  }, [data?.fetchedAt]);

  const headerReveal = reduce
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const },
      };

  const summary = data?.summary;
  const allQuiet = summary ? summary.total === 0 : false;
  const profileUrl = `https://github.com/${GITHUB_LOGIN}`;

  return (
    <div ref={sectionRef} id="github-skyline" className="w-full scroll-mt-24">
      {/* Header — appears strictly once */}
      <motion.div
        {...headerReveal}
        className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"
      >
        <div>
          <div className="mb-2.5 flex items-center gap-2.5">
            <span className="h-[1.5px] w-6 bg-accent-text" aria-hidden="true" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent-text">
              GitHub Activity — Last 52 Weeks
            </span>
          </div>
          <h2 className="text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[42px] lg:text-[48px]">
            3D Contribution Skyline
            <span className="text-accent-text">.</span>
          </h2>
        </div>

        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 font-mono text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>@{GITHUB_LOGIN}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
          <span className="sr-only"> (opens GitHub profile in a new tab)</span>
        </a>
      </motion.div>

      {/* Unavailable state (no verified snapshot) */}
      {!data || !summary ? (
        <div className="mt-7 rounded-[22px] border border-border bg-card px-6 py-12 text-center">
          <p className="text-base font-medium text-foreground">
            GitHub activity is temporarily unavailable.
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            You can view the latest public calendar directly on GitHub.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span>View @{GITHUB_LOGIN}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <RefreshCw
                className={cn("h-4 w-4", retrying && "animate-spin")}
                aria-hidden="true"
              />
              <span>{retrying ? "Retrying…" : "Retry"}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-7">
          {/* Stale verified snapshot banner (never uses fake data or a "Live" badge) */}
          {!result.ok && result.stale && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/60 px-4 py-2.5 text-xs text-muted-foreground">
              <span>
                Showing last verified snapshot ({formatDateRange(data.fromDate, data.toDate)}
                {formattedUpdated ? ` · updated ${formattedUpdated}` : ""}).
              </span>
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border bg-background px-3 font-medium text-foreground hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", retrying && "animate-spin")}
                  aria-hidden="true"
                />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Primary panel aligned with Projects */}
          <div className="overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {/* Total + World switcher row */}
            <div className="flex flex-col gap-5 border-b border-border/70 px-4 pb-5 pt-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[40px] font-bold leading-none tracking-[-0.04em] text-foreground tabular-nums sm:text-[48px]">
                  {summary.total.toLocaleString("en-US")}
                </span>
                <span className="text-base font-medium text-muted-foreground">
                  {summary.total === 1 ? "contribution" : "contributions"}
                </span>
              </div>

              {/* Three-way segmented theme switch (Porcelain / Beach / Zoo) */}
              <div
                role="group"
                aria-label="3D skyline world theme"
                className="grid w-full grid-cols-3 rounded-xl border border-border bg-muted/70 p-1 sm:inline-flex sm:w-auto"
              >
                {WORLD_OPTIONS.map(({ id, label, Icon }) => {
                  const active = variant === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleVariantChange(id)}
                      className={cn(
                        "relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-4",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="skyline-world-pill"
                          transition={
                            reduce
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 460, damping: 36 }
                          }
                          className="absolute inset-0 rounded-lg border border-border/80 bg-card shadow-sm"
                          aria-hidden="true"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary stats row (selectable, available before WebGL loads) */}
            <dl className="grid grid-cols-2 divide-y divide-border/60 border-b border-border/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {[
                {
                  term: "Current streak",
                  value: formatDayCount(summary.currentStreak),
                },
                {
                  term: "Longest streak",
                  value: formatDayCount(summary.longestStreak),
                },
                {
                  term: "Busiest day",
                  value: summary.busiestDay
                    ? `${summary.busiestDay.count} · ${formatShortDate(summary.busiestDay.date)}`
                    : "No active days",
                },
                {
                  term: "Active days",
                  value: allQuiet
                    ? "No active days"
                    : `${summary.activeDays} of ${summary.totalDays}`,
                },
              ].map((stat) => (
                <div
                  key={stat.term}
                  className="px-4 py-3.5 sm:px-6 [&:nth-child(even)]:border-l [&:nth-child(even)]:border-border/60 sm:[&:nth-child(even)]:border-l-0"
                >
                  <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    {stat.term}
                  </dt>
                  <dd className="mt-1 text-[15px] font-semibold text-foreground tabular-nums">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* 3D World Stage */}
            <div
              style={{
                backgroundColor: meta.background,
                color: meta.text,
                transitionProperty: reduce ? "none" : "background-color, color",
                transitionDuration: "380ms",
                transitionTimingFunction: "ease",
              }}
              className="relative"
            >
              {/* Compact toolbar overlaid gracefully at top right */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-5">
                <p
                  className="font-mono text-[11px] tracking-wide"
                  style={{ color: meta.mutedText }}
                >
                  {formatDateRange(data.fromDate, data.toDate)}
                </p>

                <div className="flex items-center gap-1">
                  {!fallbackReason && (
                    <>
                      <button
                        type="button"
                        onClick={() => inlineApiRef.current?.zoom(0.8)}
                        aria-label="Zoom out"
                        title="Zoom out (−)"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/15 bg-black/5 transition-colors hover:bg-black/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ZoomOut className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => inlineApiRef.current?.zoom(1.25)}
                        aria-label="Zoom in"
                        title="Zoom in (+)"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/15 bg-black/5 transition-colors hover:bg-black/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ZoomIn className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => inlineApiRef.current?.reset()}
                        aria-label="Reset camera view"
                        title="Reset view (0)"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/15 bg-black/5 transition-colors hover:bg-black/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        ref={expandTriggerRef}
                        type="button"
                        onClick={openExpanded}
                        aria-label={isFinePointer ? "Expand 3D view" : "Explore 3D"}
                        className={cn(
                          "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-current/20 bg-black/10 px-3 text-xs font-semibold transition-colors hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isFinePointer && "w-11 px-0"
                        )}
                      >
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                        {!isFinePointer && <span>Explore 3D</span>}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Reserved scene container — prevents CLS */}
              <div className="relative flex min-h-[250px] flex-col justify-center sm:min-h-[340px] lg:min-h-[400px]">
                {fallbackReason ? (
                  <div className="py-8">
                    <p
                      className="mb-5 px-4 text-center font-mono text-[11px] sm:px-5"
                      style={{ color: meta.mutedText }}
                    >
                      Showing 2D calendar view — 3D scene unavailable ({fallbackReason}).
                    </p>
                    <ContributionCalendar2D
                      days={data.days}
                      variant={variant}
                      selectedIndex={selectedIndex}
                      onSelectIndex={setSelectedIndex}
                    />
                  </div>
                ) : nearViewport && hydrated && !expanded ? (
                  <LazyContributionWorlds
                    days={data.days}
                    variant={variant}
                    label={`${summary.total} contributions for @${GITHUB_LOGIN}`}
                    selectedIndex={selectedIndex}
                    onSelectIndex={setSelectedIndex}
                    onHoverIndex={setHoveredIndex}
                    interactive={isFinePointer}
                    hideChrome
                    apiRef={inlineApiRef}
                    onFallback={(reason) => setFallbackReason(reason)}
                    canvasClassName="h-[250px] sm:h-[340px] lg:h-[400px] w-full"
                  />
                ) : (
                  <div
                    className="flex h-[250px] w-full items-center justify-center sm:h-[340px] lg:h-[400px]"
                    aria-hidden="true"
                  >
                    <span className="font-mono text-xs opacity-60">
                      {expanded ? "Exploring in expanded view" : "Preparing 3D board…"}
                    </span>
                  </div>
                )}
              </div>

              {/* Readout + Legend footer */}
              <div
                className="flex flex-col gap-2.5 border-t px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                style={{ borderColor: meta.border }}
              >
                {/* Stable 2-line reserved readout so panel height never jumps */}
                <p
                  className="min-h-[2.2em] text-xs font-medium leading-[1.45] tabular-nums sm:min-h-0"
                  style={{ color: meta.text }}
                >
                  {readoutText}
                </p>

                {/* Polite live region updated ONLY on pinned selection (never flooded on hover) */}
                <span className="sr-only" aria-live="polite" aria-atomic="true">
                  {pinnedDay
                    ? `${formatContributionDate(pinnedDay.date)}, ${formatContributionCount(pinnedDay.count)}`
                    : ""}
                </span>

                {/* 5-step world legend (Zoo includes names & silhouettes) */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px]">
                  <span style={{ color: meta.mutedText }}>Less</span>
                  <div className="flex items-center gap-1.5">
                    {meta.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className={cn(
                          "inline-flex items-center gap-1",
                          variant === "zoo" ? "rounded px-1 py-0.5 border border-black/10" : ""
                        )}
                        style={
                          variant === "zoo"
                            ? { backgroundColor: hex, color: i === 0 || i === 4 ? "#1d1a10" : "#ffffff" }
                            : undefined
                        }
                        title={meta.zooNames ? meta.zooNames[i] : `Level ${i}`}
                      >
                        {variant === "zoo" ? (
                          <>
                            <ZooSilhouette level={i} />
                            <span className="hidden text-[10px] font-medium sm:inline">
                              {meta.zooNames?.[i]}
                            </span>
                          </>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="size-3 rounded-[3px] border border-black/20"
                            style={{ backgroundColor: hex }}
                          />
                        )}
                      </span>
                    ))}
                  </div>
                  <span style={{ color: meta.mutedText }}>More</span>
                </div>
              </div>
            </div>

            {/* Quiet meta row + accessible 2D calendar disclosure */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground sm:px-6">
              <span>{meta.legend}</span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {formattedUpdated && (
                  <span className="font-mono text-[11px]">Updated {formattedUpdated}</span>
                )}
                <button
                  type="button"
                  aria-expanded={show2DList}
                  onClick={() => setShow2DList((v) => !v)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{show2DList ? "Hide calendar grid" : "Calendar grid"}</span>
                </button>
              </div>
            </div>

            {show2DList && (
              <div
                className="border-t border-border/70 py-4"
                style={{ backgroundColor: meta.background, color: meta.text }}
              >
                <ContributionCalendar2D
                  days={data.days}
                  variant={variant}
                  selectedIndex={selectedIndex}
                  onSelectIndex={setSelectedIndex}
                />
              </div>
            )}
          </div>

          {/* Accessible Expanded 3D Dialog (safe-area padding, focus containment, Escape, restore focus) */}
          <Dialog.Root open={expanded} onOpenChange={setExpanded}>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
              <Dialog.Content
                onCloseAutoFocus={(e) => {
                  e.preventDefault();
                  expandTriggerRef.current?.focus();
                }}
                style={{
                  backgroundColor: meta.background,
                  color: meta.text,
                  paddingTop: "max(0.75rem, env(safe-area-inset-top))",
                  paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
                  paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
                  paddingRight: "max(0.75rem, env(safe-area-inset-right))",
                }}
                className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-2xl border border-white/15 shadow-2xl outline-none sm:inset-4"
              >
                {/* Dialog top bar */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-5"
                  style={{ borderColor: meta.border }}
                >
                  <div>
                    <Dialog.Title className="text-sm font-semibold sm:text-base">
                      3D Contribution Skyline — @{GITHUB_LOGIN}
                    </Dialog.Title>
                    <Dialog.Description
                      className="font-mono text-[11px] tabular-nums"
                      style={{ color: meta.mutedText }}
                    >
                      {summary.total.toLocaleString("en-US")}{" "}
                      {summary.total === 1 ? "contribution" : "contributions"} ·{" "}
                      {formatDateRange(data.fromDate, data.toDate)}
                    </Dialog.Description>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {totalWeeks > WINDOW_SIZE && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={toggleRangeFocus}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-current/20 bg-black/10 px-3 text-xs font-medium hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {windowWeeks === null ? "Recent weeks" : "Full range"}
                        </button>
                        {windowWeeks !== null && (
                          <>
                            <button
                              type="button"
                              onClick={() => shiftWindow(-4)}
                              disabled={windowStart <= 0}
                              aria-label="Earlier weeks"
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/20 bg-black/10 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                            >
                              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => shiftWindow(4)}
                              disabled={windowStart + windowWeeks >= totalWeeks}
                              aria-label="Later weeks"
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/20 bg-black/10 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                            >
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => dialogApiRef.current?.zoom(0.8)}
                      aria-label="Zoom out"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/20 bg-black/10 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ZoomOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => dialogApiRef.current?.zoom(1.25)}
                      aria-label="Zoom in"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/20 bg-black/10 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ZoomIn className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => dialogApiRef.current?.reset()}
                      aria-label="Reset camera view"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/20 bg-black/10 hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close expanded 3D view"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-current/25 bg-black/15 hover:bg-black/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                {/* Live 3D viewport inside dialog */}
                <div className="relative flex-1 min-h-0">
                  {expanded && !fallbackReason && (
                    <LazyContributionWorlds
                      days={data.days}
                      variant={variant}
                      label={`${summary.total} contributions for @${GITHUB_LOGIN}`}
                      selectedIndex={selectedIndex}
                      onSelectIndex={setSelectedIndex}
                      onHoverIndex={setHoveredIndex}
                      interactive
                      hideChrome
                      apiRef={dialogApiRef}
                      focusWindow={activeFocusWindow}
                      onFallback={(reason) => setFallbackReason(reason)}
                      canvasClassName="h-full w-full"
                    />
                  )}
                </div>

                {/* Dialog footer readout + world switcher */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2.5 sm:px-5"
                  style={{ borderColor: meta.border }}
                >
                  <p className="text-xs font-medium tabular-nums">
                    {displayDay
                      ? `${formatContributionDate(displayDay.date)} · ${formatContributionCount(displayDay.count)}`
                      : "Drag to orbit · Pinch or Ctrl+scroll to zoom · Tap a day to pin"}
                  </p>
                  <div className="flex items-center gap-1">
                    {WORLD_OPTIONS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={variant === id}
                        onClick={() => handleVariantChange(id)}
                        className={cn(
                          "min-h-[40px] rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          variant === id
                            ? "border-current bg-current/15"
                            : "border-current/20 opacity-75 hover:opacity-100"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      )}
    </div>
  );
}
