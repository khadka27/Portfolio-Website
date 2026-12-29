"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  GitPullRequest,
  Github,
  Star,
  Tag,
} from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface GithubEvent {
  id: string;
  type: string;
  repo: string;
  message: string;
  branch: string;
  created_at: string;
  url: string | null;
  time: string;
}

interface DisplayItem {
  key: string;
  type: string;
  repo: string;
  branch: string;
  message: string;
  count: number;
  created_at: string;
  time: string;
  url: string | null;
}

function EventIcon({ type }: { type: string }) {
  const cls = "h-[18px] w-[18px]";
  if (type === "PushEvent") return <GitCommitHorizontal className={cls} strokeWidth={1.7} aria-hidden="true" />;
  if (type === "PullRequestEvent") return <GitPullRequest className={cls} strokeWidth={1.7} aria-hidden="true" />;
  if (type === "ReleaseEvent") return <Tag className={cls} strokeWidth={1.7} aria-hidden="true" />;
  if (type === "WatchEvent") return <Star className={cls} strokeWidth={1.7} aria-hidden="true" />;
  if (type === "ForkEvent") return <GitFork className={cls} strokeWidth={1.7} aria-hidden="true" />;
  if (type === "CreateEvent") return <GitBranch className={cls} strokeWidth={1.7} aria-hidden="true" />;
  return <Activity className={cls} strokeWidth={1.7} aria-hidden="true" />;
}

function localDayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function shortRepoName(full: string): string {
  const parts = full.split("/");
  return parts.length > 1 ? parts[1] : full;
}

function ActivityTimeline({
  items,
  reducedMotion,
}: {
  items: DisplayItem[];
  reducedMotion: boolean;
}) {
  const feedRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: feedRef,
    offset: ["start 0.88", "end 0.72"],
  });
  const beamScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={feedRef} className="relative isolate min-w-0">
      {/* Base timeline track */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[21px] top-[25px] bottom-[25px] w-[2px] bg-border z-0"
      />
      {/* Scroll-following copper light beam */}
      <motion.span
        aria-hidden="true"
        style={{
          transformOrigin: "top",
          scaleY: reducedMotion ? 1 : beamScale,
          backgroundColor: "var(--proj-accent)",
        }}
        className="pointer-events-none absolute left-[21px] top-[25px] bottom-[25px] w-[2px] z-0"
      />

      {items.map((item, i) => {
        const subline =
          item.type === "PushEvent"
            ? `${item.branch ? `${item.branch} · ` : ""}${item.count} ${item.count === 1 ? "push" : "pushes"}`
            : item.message;

        const inner = (
          <>
            <span className="relative z-10 inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-border bg-[var(--proj-surface)] text-[var(--proj-rust)]">
              <EventIcon type={item.type} />
            </span>

            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 py-4 border-b border-border">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tracking-[-0.015em] text-foreground break-words">
                  {shortRepoName(item.repo)}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[12.5px] sm:text-[13px] text-[var(--proj-sub)] max-w-full">
                  {item.type === "PushEvent" && item.branch && (
                    <GitBranch className="h-[13px] w-[13px] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{subline}</span>
                </p>
              </div>

              {item.created_at && (
                <time
                  dateTime={item.created_at}
                  title={new Date(item.created_at).toLocaleString()}
                  className="font-mono text-[11.5px] sm:text-[12px] text-[var(--proj-sub)] shrink-0 whitespace-nowrap"
                >
                  {item.time}
                </time>
              )}
            </div>
          </>
        );

        return (
          <motion.div
            key={item.key}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: reducedMotion ? 0 : 0.42,
              delay: reducedMotion ? 0 : Math.min(i, 5) * 0.045,
              ease: [0.23, 0.7, 0.2, 1],
            }}
            className="min-h-[76px]"
          >
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 sm:gap-4 rounded-xl hover:bg-muted/30 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {inner}
              </a>
            ) : (
              <div className="flex items-center gap-3 sm:gap-4">{inner}</div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

export default function GitHubActivityFeed() {
  const reducedMotion = useReducedMotion();

  const [events, setEvents] = useState<GithubEvent[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<"rate_limited" | "unavailable" | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/github-activity", { signal: ctrl.signal })
      .then(async (r) => {
        const json = await r.json().catch(() => ({}));
        if (r.status === 429 || json?.error === "rate_limited") {
          setErrorKind("rate_limited");
          setEvents([]);
          return;
        }
        if (!r.ok) {
          setErrorKind("unavailable");
          setEvents([]);
          return;
        }
        const raw: GithubEvent[] = Array.isArray(json?.events) ? json.events : [];
        // Deduplicate strictly by event ID
        const seen = new Set<string>();
        const deduped = raw.filter((ev) => {
          if (!ev?.id || seen.has(ev.id)) return false;
          seen.add(ev.id);
          return true;
        });
        setEvents(deduped);
        setUpdatedAt(typeof json?.updated_at === "string" ? json.updated_at : null);
        setErrorKind(null);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setErrorKind("unavailable");
        setEvents([]);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
  }, []);

  // Group repeated pushes by repository + branch + local calendar day
  const groupedItems = useMemo<DisplayItem[]>(() => {
    const out: DisplayItem[] = [];
    const pushBucket = new Map<string, number>();

    for (const ev of events) {
      if (ev.type === "PushEvent") {
        const day = localDayKey(ev.created_at);
        const key = `${ev.repo}::${ev.branch}::${day}`;
        const existingIdx = pushBucket.get(key);
        if (existingIdx !== undefined) {
          out[existingIdx].count += 1;
          continue;
        }
        pushBucket.set(key, out.length);
        out.push({
          key: `grp-${key}-${ev.id}`,
          type: ev.type,
          repo: ev.repo,
          branch: ev.branch,
          message: ev.message,
          count: 1,
          created_at: ev.created_at,
          time: ev.time,
          url: ev.url,
        });
      } else {
        out.push({
          key: ev.id,
          type: ev.type,
          repo: ev.repo,
          branch: ev.branch,
          message: ev.message,
          count: 1,
          created_at: ev.created_at,
          time: ev.time,
          url: ev.url,
        });
      }
    }
    return out;
  }, [events]);

  const rawItems = useMemo<DisplayItem[]>(
    () =>
      events.map((ev) => ({
        key: ev.id,
        type: ev.type,
        repo: ev.repo,
        branch: ev.branch,
        message: ev.message,
        count: 1,
        created_at: ev.created_at,
        time: ev.time,
        url: ev.url,
      })),
    [events]
  );

  const canExpand = events.length > groupedItems.length;
  const visibleItems = expanded ? rawItems : groupedItems;

  const updatedLabel = useMemo(() => {
    if (!updatedAt) return null;
    const d = new Date(updatedAt);
    if (Number.isNaN(d.getTime())) return null;
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  }, [updatedAt]);

  return (
    <div className="mt-16 sm:mt-[75px] pt-8 sm:pt-11 border-t border-border grid grid-cols-1 min-[760px]:grid-cols-[minmax(240px,0.73fr)_1.5fr] gap-8 min-[760px]:gap-[6%]">
      {/* Sticky left heading (static on mobile) */}
      <motion.aside
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reducedMotion ? 0 : 0.48, ease: [0.23, 0.7, 0.2, 1] }}
        className="self-start min-[760px]:sticky min-[760px]:top-24"
      >
        <div className="flex items-center gap-[11px] font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--proj-rust)]">
          <span
            aria-hidden="true"
            className="inline-block h-[2px] w-[30px]"
            style={{ backgroundColor: "var(--proj-accent)" }}
          />
          <span>From the repository</span>
        </div>

        <h3 className="mt-3 text-[34px] sm:text-[42px] lg:text-[48px] font-semibold tracking-[-0.055em] leading-[1.06] text-foreground">
          GitHub activity<span style={{ color: "var(--proj-accent)" }}>.</span>
        </h3>

        <p className="mt-3 text-[14px] leading-relaxed text-[var(--proj-sub)] max-w-[310px]">
          {updatedLabel
            ? `Recent GitHub activity · Updated ${updatedLabel}.`
            : "Recent public activity from GitHub repositories."}
        </p>

        <a
          href="https://github.com/khadka27?tab=repositories"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-border bg-[var(--proj-surface)] px-4 text-[14px] font-medium text-foreground hover:text-[var(--proj-rust)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Github className="h-[17px] w-[17px]" aria-hidden="true" />
          <span>All repositories</span>
          <ArrowUpRight className="h-[15px] w-[15px]" aria-hidden="true" />
        </a>
      </motion.aside>

      {/* Right timeline feed */}
      <div className="min-w-0">
        {loading && (
          <div className="space-y-4 animate-pulse py-2">
            {[0, 1, 2, 3].map((k) => (
              <div key={k} className="flex items-center gap-4 min-h-[68px]">
                <div className="w-[44px] h-[44px] rounded-full bg-muted shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-2/5 rounded bg-muted" />
                  <div className="h-3 w-3/5 rounded bg-muted/70" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && errorKind && (
          <div className="rounded-[18px] border border-border bg-[var(--proj-surface)] p-6 text-center">
            <p className="text-[15px] font-medium text-foreground">
              {errorKind === "rate_limited"
                ? "GitHub activity is temporarily rate-limited"
                : "Recent GitHub activity is unavailable"}
            </p>
            <p className="mt-1.5 text-[13.5px] text-[var(--proj-sub)]">
              You can still browse all public repositories directly on GitHub.
            </p>
          </div>
        )}

        {!loading && !errorKind && visibleItems.length === 0 && (
          <div className="rounded-[18px] border border-border bg-[var(--proj-surface)] p-6 text-center">
            <p className="text-[14.5px] text-[var(--proj-sub)]">
              No recent public GitHub events found.
            </p>
          </div>
        )}

        {!loading && !errorKind && visibleItems.length > 0 && (
          <>
            <ActivityTimeline items={visibleItems} reducedMotion={reducedMotion} />

            {canExpand && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
                className="mt-4 ml-12 sm:ml-[60px] inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-[var(--proj-rust)] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {expanded ? (
                  <>
                    <span>Group by repository</span>
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>Show all {events.length} events</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
