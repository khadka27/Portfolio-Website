"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GitCommit, X, Terminal, Code, RotateCcw } from "lucide-react";
import { CommitsGrid } from "@/components/ui/commits-grid";

interface CommitLog {
  hash: string;
  msg: string;
  files: string;
  diff: string[];
}

interface DayData {
  label: string;
  count: number;
  commits: CommitLog[];
}

// Deterministic simulated commit logs for click-to-inspect diff previews
const COMMITS_MESSAGES = [
  { msg: "Refactored state management inside custom cursor hooks", files: "components/ui/custom-cursor.tsx", diff: ["-  const [isVisible, setIsVisible] = useState(false);", "+  const [isVisible, setIsVisible] = useState(false);", "+  const [isOnInput, setIsOnInput] = useState(false);", " ", "-  if (!isVisible) return null;", "+  if (!isVisible || isOnInput) return null;"] },
  { msg: "Optimized 3D gravity calculations inside skills orbit rings", files: "components/sections/skills-orbit.tsx", diff: ["-        rotate: -360 * parentRotationDirection,", "+        rotate: -360 * parentRotationDirection,", "+        scale: isHovered ? 1.25 : 1,", " ", "-        rotate: { repeat: Infinity, duration: 300, ease: 'linear' },", "+        rotate: { repeat: Infinity, duration: speed, ease: 'linear' },"] },
  { msg: "Fixed theme toggle circular view transitions clips overlap", files: "components/theme-toggle.tsx", diff: ["-    document.startViewTransition(updateTheme);", "+    const transition = document.startViewTransition(updateTheme);", "+    transition.ready.then(() => {", "+      document.documentElement.animate(", "+        { clipPath: [clipPathOld, clipPathNew] }", "+      );", "+    });"] },
  { msg: "Created CMD+K global actions dialog overlays for keyboard navigation", files: "components/command-menu.tsx", diff: ["-export default function CommandMenu() {", "+export default function CommandMenu() {", "+  const [open, setOpen] = useState(false);", "+  const [search, setSearch] = useState('');", "+  const [selectedIndex, setSelectedIndex] = useState(0);"] },
  { msg: "Integrated Stripe webhooks and payment checkout session APIs", files: "app/api/checkout/route.ts", diff: ["-    const session = await stripe.checkout.sessions.create({", "+    const session = await stripe.checkout.sessions.create({", "+      payment_method_types: ['card'],", "+      billing_address_collection: 'required',", "+      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,"] },
  { msg: "Added Achievements trophy logger and localStorage synchronization", files: "components/achievements-tracker.tsx", diff: ["-export default function AchievementsTracker() {", "+export default function AchievementsTracker() {", "+  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);", "+  const [activeNotification, setActiveNotification] = useState<Achievement | null>(null);"] },
  { msg: "Redesigned bento grid layout for client reviews grid section", files: "components/sections/testimonials-section.tsx", diff: ["-export default function TestimonialsSection() {", "+export default function TestimonialsSection() {", "+  return (", "+    <section id=\"testimonials\">", "+      <div className=\"grid grid-cols-1 md:grid-cols-3 gap-6\">"] },
];

// Accent-aware commit ramp (brightest -> darkest) derived from the live primary token
const ORANGE_COMMIT_RAMP = [
  "var(--primary, #ff823e)",
  "color-mix(in srgb, var(--primary, #ff823e) 68%, #101113)",
  "color-mix(in srgb, var(--primary, #ff823e) 38%, #101113)",
] as const;

export default function CommitVisualizer() {
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{ row: number; col: number; count: number; highlighted: boolean } | null>(null);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    if (!selectedDay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedDay(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedDay]);

  const buildDayData = useMemo(() => {
    return (index: number, row: number, col: number, level: number): DayData => {
      const count = Math.max(1, level);
      const commits: CommitLog[] = [];
      for (let c = 0; c < count; c++) {
        const entry = COMMITS_MESSAGES[(index + c) % COMMITS_MESSAGES.length];
        const hash = (((index + 1) * 2654435761 + c * 97) >>> 0).toString(16).padStart(7, "0").slice(0, 7);
        commits.push({
          hash,
          msg: entry.msg,
          files: entry.files,
          diff: entry.diff,
        });
      }
      return {
        label: `Cell (${col + 1}, ${row + 1}) · khadka27`,
        count,
        commits,
      };
    };
  }, []);

  return (
    <div className="card-base p-6 max-w-5xl mx-auto flex flex-col lg:flex-row lg:items-center gap-8 select-none overflow-hidden w-full">
      {/* 1. Left visual intro info */}
      <div className="w-full lg:w-[300px] lg:shrink-0 space-y-4">
        <span className="chip flex items-center gap-1.5 w-max">
          <GitCommit className="h-3.5 w-3.5 text-primary" /> COMMIT_CONTRIBUTIONS
        </span>
        <h3 className="text-xl font-bold text-foreground leading-snug">Interactive Activity Graph</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Animated commit matrix spelling <span className="font-mono text-foreground font-semibold">khadka27</span>. Hover cells to inspect simulated commit density, or click any highlighted tile to preview a git diff.
        </p>

        {/* Color scale helper + Replay button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground uppercase font-bold">
            <span>Less</span>
            <div className="w-3 h-3 rounded bg-card border border-border/60" />
            <div className="w-3 h-3 rounded" style={{ backgroundColor: ORANGE_COMMIT_RAMP[2] }} />
            <div className="w-3 h-3 rounded" style={{ backgroundColor: ORANGE_COMMIT_RAMP[1] }} />
            <div className="w-3 h-3 rounded" style={{ backgroundColor: ORANGE_COMMIT_RAMP[0] }} />
            <span>More</span>
          </div>

          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-border/70 bg-background/60 px-2.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground hover:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Replay
          </button>
        </div>
      </div>

      {/* 2. CommitsGrid spelling "khadka27" */}
      <div className="flex-1 w-full flex flex-col justify-center relative min-w-0">
        <div className="w-full pb-1">
          <div className="w-full max-w-[660px] mx-auto">
            <CommitsGrid
              text="khadka27"
              colors={ORANGE_COMMIT_RAMP}
              replayKey={replayKey}
              onCellHover={(info) => {
                if (!info) {
                  setHoveredInfo(null);
                  return;
                }
                setHoveredInfo({
                  row: info.row,
                  col: info.col,
                  count: info.highlighted ? info.level : 0,
                  highlighted: info.highlighted,
                });
              }}
              onCellClick={({ index, row, col, level }) =>
                setSelectedDay(buildDayData(index, row, col, level))
              }
            />
          </div>
        </div>

        {/* Live Hover Tooltip Panel */}
        <div className="h-6 mt-3 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {hoveredInfo ? (
              <motion.div
                key={`${hoveredInfo.col}-${hoveredInfo.row}`}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest font-bold"
              >
                COL {hoveredInfo.col + 1} · ROW {hoveredInfo.row + 1} :{" "}
                <span className="text-primary font-bold">
                  {hoveredInfo.count} commit{hoveredInfo.count !== 1 ? "s" : ""}
                </span>
              </motion.div>
            ) : (
              <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-widest">
                Hover any grid cell for commit data
              </span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 3. Git Diff Console Overlay Modal */}
      <AnimatePresence>
        {selectedDay && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100000] flex items-center justify-center p-4"
            onClick={() => setSelectedDay(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#070a0f] border border-primary/30 rounded-xl overflow-hidden shadow-2xl font-mono text-xs leading-relaxed text-emerald-400 select-text flex flex-col h-[70vh] max-h-[500px]"
            >
              {/* Diff Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-[#0c1017] border-b border-border/40 select-none">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4.5 w-4.5 text-primary" />
                  <span className="font-bold text-foreground">git_diff_viewer</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  aria-label="Close diff viewer"
                  className="text-muted-foreground hover:text-red-400 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Logs Content Container */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-[#040609] select-text">
                {selectedDay.commits.map((commit, cIdx) => (
                  <div key={`${commit.hash}-${cIdx}`} className="space-y-3 pb-5 border-b border-border/10 last:border-b-0">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-primary">
                        <span>commit {commit.hash}951d8b284e36f0</span>
                        {cIdx === 0 && (
                          <span className="text-[8px] bg-primary/10 border border-primary/30 text-primary px-1 rounded uppercase tracking-wider font-extrabold select-none">HEAD</span>
                        )}
                      </div>
                      <div className="text-muted-foreground">Author: Abishek Khadka &lt;abishekkhadka90@gmail.com&gt;</div>
                      <div className="text-muted-foreground">Origin: {selectedDay.label}</div>
                    </div>

                    <div className="pl-4 text-foreground font-bold text-[13px] border-l-2 border-primary/40 py-0.5">
                      {commit.msg}
                    </div>

                    <div className="text-muted-foreground/60 flex items-center gap-1">
                      <Code className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>diff --git a/{commit.files} b/{commit.files}</span>
                    </div>

                    <div className="bg-black/40 border border-border/10 rounded-lg p-3.5 space-y-1 text-muted-foreground overflow-x-auto select-text font-mono">
                      {commit.diff.map((line, lIdx) => {
                        const isAdd = line.startsWith("+");
                        const isDel = line.startsWith("-");
                        return (
                          <div
                            key={lIdx}
                            className={
                              isAdd
                                ? "text-emerald-400 bg-emerald-500/5 font-semibold"
                                : isDel
                                ? "text-red-400 bg-red-500/5 font-semibold"
                                : "opacity-60"
                            }
                          >
                            {line}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-border/30 bg-[#0c1017] px-4 py-2.5 flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 select-none">
                <span>Simulated commits: {selectedDay.count}</span>
                <span>ESC to exit diff</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
