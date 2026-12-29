"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { Table2, X } from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import {
  formatClockSeconds,
  formatIsoDate,
  splitHoursMinutes,
  type WakaApiData,
  type WakaRange,
} from "@/components/wakatime/wakatime-types";
import { CodingAreaChart } from "@/components/wakatime/coding-area-chart";
import { LanguageDonut } from "@/components/wakatime/language-donut";
import {
  EditorSymbol,
  FlameSymbol,
  SunriseSymbol,
} from "@/components/wakatime/wakatime-icons";

/** Scoped dark/light theme variables matching WakaTime-Preview.html & Work Experience. */
const WAKATIME_SCOPE_VARS = `
  #wakatime {
    --wk-panel: #ffffff;
    --wk-sub: #605f64;
    --wk-line: rgba(32, 34, 48, 0.11);
    --wk-orange: var(--primary, #e96325);
    --wk-accent: var(--accent-text, #a43f0c);
    --wk-tint: var(--pg-accent-soft, #fff0e6);
    --wk-grid: rgba(37, 38, 45, 0.14);
    --wk-halo: var(--pg-accent-selection, #f6c9b1);
    --wk-shadow: 0 4px 13px rgba(41, 36, 23, 0.03);
  }
  .dark #wakatime {
    --wk-panel: #191b1e;
    --wk-sub: #b8bac3;
    --wk-line: rgba(255, 255, 255, 0.12);
    --wk-orange: var(--primary, #ff8849);
    --wk-accent: var(--accent-text, #ff9a63);
    --wk-tint: var(--pg-accent-soft, rgba(255, 136, 73, 0.12));
    --wk-grid: rgba(255, 255, 255, 0.13);
    --wk-halo: var(--pg-accent-selection, #733b24);
    --wk-shadow: none;
  }
`;

function useAnimatedSeconds(target: number, active: boolean, reducedMotion: boolean) {
  const [displayed, setDisplayed] = useState(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      setDisplayed(target);
      return;
    }
    if (reducedMotion) {
      setDisplayed(target);
      return;
    }

    const duration = 550;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(target * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [target, active, reducedMotion]);

  return displayed;
}

function WakaBoard({
  data,
  range,
  reducedMotion,
  onOpenDialog,
  tableTriggerRef,
}: {
  data: WakaApiData;
  range: WakaRange;
  reducedMotion: boolean;
  onOpenDialog: () => void;
  tableTriggerRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const graphPanelRef = useRef<HTMLElement>(null);
  const langPanelRef = useRef<HTMLElement>(null);
  const metricsRef = useRef<HTMLElement>(null);

  const graphInView = useInView(graphPanelRef, { once: true, amount: 0.12 });
  const langInView = useInView(langPanelRef, { once: true, amount: 0.12 });
  const metricsInView = useInView(metricsRef, { once: true, amount: 0.15 });

  const totalSeconds = data.total_seconds ?? data.total_seconds_last_7_days ?? 0;
  const dailyAvgSeconds = data.daily_average ?? 0;

  const animatedTotal = useAnimatedSeconds(totalSeconds, graphInView, reducedMotion);
  const animatedAvg = useAnimatedSeconds(dailyAvgSeconds, metricsInView, reducedMotion);

  const totalParts = splitHoursMinutes(animatedTotal);
  const avgParts = splitHoursMinutes(animatedAvg);
  const finalTotalLabel = formatClockSeconds(totalSeconds);
  const finalAvgLabel = formatClockSeconds(dailyAvgSeconds);

  const hasDailySeries = Boolean(
    Array.isArray(data.daily) && data.daily.some((d) => d.total_seconds !== null)
  );

  const dateRangeLabel =
    data.start_date && data.end_date
      ? `${formatIsoDate(data.start_date)} – ${formatIsoDate(data.end_date)}`
      : data.range === "30d"
      ? "Last 30 days"
      : "Last 7 days";

  const topEditor = data.editors?.[0];
  const lastUpdatedLabel = data.updated_at
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: data.timezone || "Asia/Kathmandu",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(data.updated_at))
    : null;

  const panelTransition = (delay: number) => ({
    duration: reducedMotion ? 0 : 0.45,
    delay: reducedMotion ? 0 : delay,
    ease: [0.22, 1, 0.36, 1] as const,
  });

  return (
    <>
      <div className="grid grid-cols-1 min-[840px]:grid-cols-[1.52fr_1fr] gap-4 sm:gap-5">
        {/* Left panel (~60%): Coding time & chart */}
        <motion.section
          ref={graphPanelRef}
          aria-label="Coding time chart"
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={graphInView ? { opacity: 1, y: 0 } : undefined}
          transition={panelTransition(0)}
          className="flex flex-col rounded-[20px] sm:rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] p-5 sm:p-7 shadow-[var(--wk-shadow)] min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[17px] sm:text-[19px] font-semibold tracking-[-0.03em] text-foreground">
              Coding time
            </h3>
            <span className="font-mono text-[12px] sm:text-[13px] text-[var(--wk-sub)]">
              {dateRangeLabel}
            </span>
          </div>

          {/* Big tabular total (screen reader gets exact final value) */}
          <div
            className="mt-3 sm:mt-4 text-[42px] sm:text-[54px] lg:text-[62px] font-medium tracking-[-0.06em] leading-[1.12] text-foreground"
            aria-label={finalTotalLabel}
          >
            <span aria-hidden="true">
              {totalParts.h}
              <small className="text-[0.62em] font-normal text-[var(--wk-sub)] tracking-[-0.03em] ml-0.5 mr-2">
                h
              </small>
              {totalParts.m}
              <small className="text-[0.62em] font-normal text-[var(--wk-sub)] tracking-[-0.03em] ml-0.5">
                m
              </small>
            </span>
          </div>

          {/* Chart area when real daily series exists; calm honest note otherwise */}
          {hasDailySeries ? (
            <div className="mt-3 flex-1 flex flex-col">
              <CodingAreaChart
                daily={data.daily}
                range={data.range}
                inView={graphInView}
                reducedMotion={reducedMotion}
              />
            </div>
          ) : (
            <div className="mt-5 flex-1 min-h-[168px] sm:min-h-[210px] rounded-2xl border border-dashed border-[var(--wk-line)] bg-muted/25 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-[14.5px] font-medium text-foreground">
                Weekly summary total shown
              </p>
              <p className="mt-1.5 max-w-[38ch] text-[13.5px] leading-relaxed text-[var(--wk-sub)]">
                Daily trend curve appears automatically when per-day records are supplied for this period.
              </p>
            </div>
          )}

          {/* Caption footer + View data dialog trigger */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 min-h-[36px] text-[13px] sm:text-[14px] text-[var(--wk-sub)]">
            <span>
              {data.best_day_seconds > 0 && data.best_day ? (
                <>
                  Peak ·{" "}
                  <strong className="font-semibold text-foreground">
                    {formatIsoDate(data.best_day)} · {formatClockSeconds(data.best_day_seconds)}
                  </strong>
                </>
              ) : (
                <span>{data.isPartial ? "Partial range recorded" : "Aggregated total"}</span>
              )}
            </span>

            <button
              ref={tableTriggerRef}
              type="button"
              aria-haspopup="dialog"
              onClick={onOpenDialog}
              className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 text-[13px] font-medium text-[var(--wk-accent)] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Table2 className="h-[15px] w-[15px]" aria-hidden="true" />
              <span>View data</span>
            </button>
          </div>
        </motion.section>

        {/* Right panel (~40%): Interactive Languages Donut */}
        <motion.section
          ref={langPanelRef}
          aria-label="Languages breakdown"
          initial={reducedMotion ? false : { opacity: 0, y: 14 }}
          animate={langInView ? { opacity: 1, y: 0 } : undefined}
          transition={panelTransition(0.07)}
          className="rounded-[20px] sm:rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] p-5 sm:p-7 shadow-[var(--wk-shadow)] min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[17px] sm:text-[19px] font-semibold tracking-[-0.03em] text-foreground">
              Languages
            </h3>
            <span className="font-mono text-[11.5px] sm:text-[12px] text-[var(--wk-sub)]">
              Share of time
            </span>
          </div>

          <LanguageDonut
            languages={data.languages}
            totalSeconds={totalSeconds}
            inView={langInView}
            reducedMotion={reducedMotion}
            rangeKey={range}
          />
        </motion.section>
      </div>

      {/* Bottom secondary metrics row separated by two hairlines */}
      <motion.section
        ref={metricsRef}
        aria-label="Activity summary"
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={metricsInView ? { opacity: 1, y: 0 } : undefined}
        transition={panelTransition(0.14)}
        className="mt-4 sm:mt-5 grid grid-cols-1 min-[640px]:grid-cols-3 rounded-[20px] sm:rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] py-1 min-[640px]:py-5 shadow-[var(--wk-shadow)] divide-y min-[640px]:divide-y-0 min-[640px]:divide-x divide-[var(--wk-line)]"
      >
        {/* Daily average */}
        <div className="group flex min-[640px]:max-[840px]:block items-center gap-3.5 px-5 sm:px-6 lg:px-9 py-4 min-[640px]:py-1">
          <div className="w-[52px] h-[52px] lg:w-[64px] lg:h-[64px] shrink-0 transition-transform duration-300 group-hover:-translate-y-[3px] min-[640px]:max-[840px]:mb-2">
            <SunriseSymbol play={metricsInView} reducedMotion={reducedMotion} />
          </div>
          <div>
            <p className="text-[13px] sm:text-[14px] text-[var(--wk-sub)]">
              Daily average
            </p>
            <p
              className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.04em] leading-[1.25] text-foreground"
              aria-label={finalAvgLabel}
            >
              <span aria-hidden="true">
                {avgParts.h}
                <small className="text-[17px] font-normal text-[var(--wk-sub)] ml-0.5 mr-1.5">
                  h
                </small>
                {avgParts.m}
                <small className="text-[17px] font-normal text-[var(--wk-sub)] ml-0.5">
                  m
                </small>
              </span>
            </p>
          </div>
        </div>

        {/* Current streak */}
        <div className="group flex min-[640px]:max-[840px]:block items-center gap-3.5 px-5 sm:px-6 lg:px-9 py-4 min-[640px]:py-1">
          <div className="w-[52px] h-[52px] lg:w-[64px] lg:h-[64px] shrink-0 transition-transform duration-300 group-hover:-translate-y-[3px] min-[640px]:max-[840px]:mb-2">
            <FlameSymbol play={metricsInView} reducedMotion={reducedMotion} />
          </div>
          <div>
            <p className="text-[13px] sm:text-[14px] text-[var(--wk-sub)]">
              Current streak
            </p>
            <p className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.04em] leading-[1.25] text-foreground">
              {data.streak_days !== null ? (
                <>
                  {data.streak_days}{" "}
                  <small className="text-[17px] font-normal text-[var(--wk-sub)]">
                    {data.streak_days === 1 ? "day" : "days"}
                  </small>
                </>
              ) : (
                <span className="text-[18px] font-medium text-[var(--wk-sub)]">
                  Unavailable
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Top editor */}
        <div className="group flex min-[640px]:max-[840px]:block items-center gap-3.5 px-5 sm:px-6 lg:px-9 py-4 min-[640px]:py-1">
          <div className="w-[52px] h-[52px] lg:w-[64px] lg:h-[64px] shrink-0 transition-transform duration-300 group-hover:-translate-y-[3px] min-[640px]:max-[840px]:mb-2">
            <EditorSymbol play={metricsInView} reducedMotion={reducedMotion} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] sm:text-[14px] text-[var(--wk-sub)]">
              Top editor
            </p>
            <p className="text-[24px] lg:text-[28px] font-semibold tracking-[-0.04em] leading-[1.25] text-foreground truncate">
              {topEditor ? (
                <>
                  {topEditor.name}{" "}
                  <span className="font-mono text-[13px] font-medium tracking-normal text-[var(--wk-accent)]">
                    {topEditor.percent}%
                  </span>
                </>
              ) : (
                <span className="text-[18px] font-medium text-[var(--wk-sub)]">
                  —
                </span>
              )}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Footer line */}
      <div className="mt-4 px-1 flex flex-wrap items-center justify-between gap-2 text-[12.5px] sm:text-[13px] text-[var(--wk-sub)]">
        {data.isMock ? (
          <span className="inline-flex items-center gap-2 font-semibold text-[var(--wk-accent)]">
            <span
              className="inline-block w-[7px] h-[7px] rounded-full"
              style={{ backgroundColor: "var(--wk-orange)" }}
              aria-hidden="true"
            />
            Sample summary · 7-day preview data
          </span>
        ) : (
          <span>
            {lastUpdatedLabel
              ? `Updated ${lastUpdatedLabel}`
              : "Aggregated WakaTime summary"}
          </span>
        )}
        <span>Pokhara, Nepal · {data.timezone || "Asia/Kathmandu"}</span>
      </div>
    </>
  );
}

export default function WakaTimeSection() {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const reducedMotion = useReducedMotion();

  const headerRef = useRef<HTMLDivElement>(null);
  const tableTriggerRef = useRef<HTMLButtonElement>(null);
  const closeDialogRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const headerInView = useInView(headerRef, { once: true, amount: 0.25 });

  const [range, setRange] = useState<WakaRange>("7d");
  const [data, setData] = useState<WakaApiData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [announce, setAnnounce] = useState<string>("");

  const fetchPeriod = useCallback(async (nextRange: WakaRange) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading((prev) => prev || data === null);
    setError(false);

    try {
      const res = await fetch(`/api/wakatime?range=${nextRange}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Failed");
      const json: WakaApiData = await res.json();
      if (controller.signal.aborted) return;
      setData(json);
      setRange(json.range || nextRange);
      setAnnounce(
        `${json.isMock ? "Demo data, " : ""}${json.range === "30d" ? "30 days" : "7 days"}, ${formatClockSeconds(json.total_seconds)} total coding time, ${formatClockSeconds(json.daily_average)} daily average.`
      );
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setError(true);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchPeriod("7d");
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchPeriod]);

  const handleRangeChange = (next: WakaRange) => {
    if (next === range) return;
    setRange(next);
    fetchPeriod(next);
  };

  // Dialog Escape + focus restoration
  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
    requestAnimationFrame(() => {
      tableTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isDialogOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      closeDialogRef.current?.focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isDialogOpen, closeDialog]);

  const totalSeconds = data?.total_seconds ?? data?.total_seconds_last_7_days ?? 0;
  const hasDailySeries = Boolean(
    data && Array.isArray(data.daily) && data.daily.some((d) => d.total_seconds !== null)
  );
  const supportedRanges = data?.supported_ranges ?? ["7d"];
  const showRangeSwitch = supportedRanges.includes("7d") && supportedRanges.includes("30d");

  return (
    <section
      id="wakatime"
      aria-labelledby={`${uid}-heading`}
      className="relative bg-background border-t border-border/50 py-16 sm:py-20 overflow-x-clip tabular-nums"
    >
      <style>{WAKATIME_SCOPE_VARS}</style>

      {/* Polite status region */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </div>

      <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          ref={headerRef}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-5 mb-7 sm:mb-8"
        >
          <div>
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={headerInView ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: reducedMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-2.5 font-mono text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.13em] text-[var(--wk-accent)]"
            >
              <span
                className="inline-block h-[2px] w-[30px]"
                style={{ backgroundColor: "var(--wk-orange)" }}
                aria-hidden="true"
              />
              <span>WakaTime</span>
              {data?.isMock && (
                <span className="text-[var(--wk-sub)] tracking-[0.07em]">
                  / Demo data
                </span>
              )}
            </motion.div>

            <motion.h2
              id={`${uid}-heading`}
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={headerInView ? { opacity: 1, y: 0 } : undefined}
              transition={{
                duration: reducedMotion ? 0 : 0.45,
                delay: reducedMotion ? 0 : 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-3 text-[34px] sm:text-[48px] lg:text-[62px] font-semibold tracking-[-0.055em] leading-[1.06] text-foreground"
            >
              Coding activity<span style={{ color: "var(--wk-orange)" }}>.</span>
            </motion.h2>
          </div>

          {/* Period switcher: shows ONLY periods the provider can supply */}
          <div className="flex items-center pb-1">
            {showRangeSwitch ? (
              <div
                role="group"
                aria-label="Reporting period"
                className="relative inline-flex isolation-isolate rounded-[14px] border border-[var(--wk-line)] bg-[var(--wk-panel)] p-1 shadow-[var(--wk-shadow)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1 top-1 bottom-1 w-[calc(50%-4px)] rounded-[10px] bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.2,0.9,0.3,1)]"
                  style={{
                    transform: range === "30d" ? "translateX(100%)" : "translateX(0%)",
                  }}
                />
                {(["7d", "30d"] as WakaRange[]).map((opt) => {
                  const active = range === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleRangeChange(opt)}
                      className={`relative z-10 w-[92px] min-h-[44px] sm:min-h-[38px] rounded-[10px] text-[13.5px] sm:text-[14px] font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        active ? "text-background" : "text-[var(--wk-sub)] hover:text-foreground"
                      }`}
                    >
                      {opt === "7d" ? "7 days" : "30 days"}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="inline-flex items-center min-h-[38px] rounded-[12px] border border-[var(--wk-line)] bg-[var(--wk-panel)] px-3.5 font-mono text-[12px] text-[var(--wk-sub)]">
                7-day summary
              </span>
            )}
          </div>
        </div>

        {/* Loading skeleton with reserved dimensions */}
        {loading && !data && (
          <div className="space-y-5 animate-pulse">
            <div className="grid grid-cols-1 min-[840px]:grid-cols-[1.52fr_1fr] gap-5">
              <div className="rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] h-[400px]" />
              <div className="rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] h-[400px]" />
            </div>
            <div className="rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] h-[112px]" />
          </div>
        )}

        {/* Calm unavailable state on error */}
        {error && !data && (
          <div className="rounded-[24px] border border-[var(--wk-line)] bg-[var(--wk-panel)] p-8 text-center">
            <p className="text-[16px] font-semibold text-foreground">
              Coding activity is temporarily unavailable
            </p>
            <p className="mt-1.5 text-[14px] text-[var(--wk-sub)]">
              Please check back shortly or retry loading the latest summary.
            </p>
            <button
              type="button"
              onClick={() => fetchPeriod(range)}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[var(--wk-line)] bg-muted/60 px-4 text-[13.5px] font-medium text-foreground hover:bg-muted cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main dashboard board (mounts only once data is ready so useInView attaches reliably) */}
        {data && (
          <WakaBoard
            data={data}
            range={range}
            reducedMotion={reducedMotion}
            onOpenDialog={() => setIsDialogOpen(true)}
            tableTriggerRef={tableTriggerRef}
          />
        )}
      </div>

      {/* Accessible Data Table Dialog */}
      <AnimatePresence>
        {isDialogOpen && data && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-dialog-title`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDialog();
            }}
            className="fixed inset-0 z-[9995] bg-black/60 backdrop-blur-sm p-4 flex items-center justify-center"
          >
            <motion.div
              initial={reducedMotion ? { scale: 1 } : { scale: 0.96, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={reducedMotion ? { scale: 1 } : { scale: 0.97, y: 6 }}
              transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[440px] max-h-[80dvh] overflow-y-auto rounded-[20px] border border-[var(--wk-line)] bg-[var(--wk-panel)] p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id={`${uid}-dialog-title`}
                  className="text-[19px] font-semibold tracking-[-0.03em] text-foreground"
                >
                  {hasDailySeries ? "Coding time by day" : "Coding activity summary"}
                </h3>
                <button
                  ref={closeDialogRef}
                  type="button"
                  onClick={closeDialog}
                  aria-label="Close data table"
                  className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-1 font-mono text-[12px] text-[var(--wk-sub)]">
                {data.isMock ? "Demo data · " : ""}
                {data.timezone || "Asia/Kathmandu"}
              </p>

              {hasDailySeries ? (
                <table className="mt-4 w-full border-collapse text-[14px] tabular-nums">
                  <thead>
                    <tr className="text-[var(--wk-sub)]">
                      <th scope="col" className="text-left py-2 pr-2 font-medium">
                        Date
                      </th>
                      <th scope="col" className="text-right py-2 pl-2 font-medium">
                        Coding time
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.daily.map((d) => (
                      <tr key={d.date} className="border-t border-[var(--wk-line)]">
                        <td className="py-2 pr-2 text-foreground">
                          {formatIsoDate(d.date, {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono text-[13px] text-foreground">
                          {d.total_seconds === null ? "No record" : formatClockSeconds(d.total_seconds)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="mt-4 w-full border-collapse text-[14px] tabular-nums">
                  <thead>
                    <tr className="text-[var(--wk-sub)]">
                      <th scope="col" className="text-left py-2 pr-2 font-medium">
                        Language
                      </th>
                      <th scope="col" className="text-right py-2 px-2 font-medium">
                        Time
                      </th>
                      <th scope="col" className="text-right py-2 pl-2 font-medium">
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.languages.map((lang) => (
                      <tr key={lang.name} className="border-t border-[var(--wk-line)]">
                        <td className="py-2 pr-2 text-foreground">{lang.name}</td>
                        <td className="py-2 px-2 text-right font-mono text-[13px] text-foreground">
                          {formatClockSeconds(lang.total_seconds)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono text-[13px] text-[var(--wk-sub)]">
                          {lang.percent.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t border-[var(--wk-line)] font-semibold">
                      <td className="py-2.5 pr-2 text-foreground">Total (7 days)</td>
                      <td className="py-2.5 px-2 text-right font-mono text-[13px] text-foreground">
                        {formatClockSeconds(totalSeconds)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono text-[13px] text-foreground">
                        100%
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
