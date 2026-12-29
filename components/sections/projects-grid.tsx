"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutGrid, List } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import ProjectCard from "./project-card";
import {
  isBackendRepo,
  isFinTechRepo,
  isFrontendRepo,
  matchesFilter,
  type ProjectFilterId,
} from "@/components/projects/project-meta";

interface ProjectsGridProps {
  repos: GitHubRepo[];
}

export default function ProjectsGrid({ repos }: ProjectsGridProps) {
  const uid = useId().replace(/:/g, "");
  const reducedMotion = useReducedMotion();

  const [filter, setFilter] = useState<ProjectFilterId>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Preserve real category mappings & hide empty categories (count unique repos once in All work)
  const filterTabs = useMemo(() => {
    const uniqueRepos = Array.from(new Map(repos.map((r) => [r.id, r])).values());
    const tabs: { id: ProjectFilterId; label: string; count: number }[] = [
      { id: "All", label: "All work", count: uniqueRepos.length },
      { id: "Frontend", label: "Frontend", count: uniqueRepos.filter(isFrontendRepo).length },
      { id: "Backend", label: "Backend / API", count: uniqueRepos.filter(isBackendRepo).length },
      { id: "FinTech", label: "FinTech", count: uniqueRepos.filter(isFinTechRepo).length },
    ];
    return tabs.filter((t) => t.id === "All" || t.count > 0);
  }, [repos]);

  // Reset to All work if a refresh removes the selected category
  useEffect(() => {
    if (!filterTabs.some((t) => t.id === filter)) {
      setFilter("All");
    }
  }, [filterTabs, filter]);

  const filteredRepos = useMemo(
    () => repos.filter((r) => matchesFilter(r, filter)),
    [repos, filter]
  );

  return (
    <div>
      {/* Filter bar (Animated Tabs pill + Grid/List switch) */}
      <div className="mt-7 mb-5 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter projects"
          className="relative flex flex-wrap items-center gap-1 isolate"
        >
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`relative inline-flex min-h-[44px] items-center gap-1.5 px-3.5 sm:px-4 rounded-[12px] text-[13.5px] sm:text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  active
                    ? "text-background"
                    : "text-[var(--proj-sub)] hover:text-[var(--proj-rust)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${uid}-filter-pill`}
                    aria-hidden="true"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.28, ease: [0.22, 0.78, 0.2, 1] }
                    }
                    className="absolute inset-0 -z-10 rounded-[12px] bg-foreground"
                  />
                )}
                <span>{tab.label}</span>
                <span className="font-mono text-[11.5px] opacity-80 tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Grid / List layout toggle (hidden on narrow phones where layout is always 1-col) */}
        <div
          role="group"
          aria-label="Layout view"
          className="hidden sm:flex items-center gap-1 shrink-0"
        >
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-[11px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              viewMode === "grid"
                ? "bg-[var(--proj-surface)] text-foreground shadow-[inset_0_0_0_1px_var(--border)]"
                : "text-[var(--proj-sub)] hover:text-[var(--proj-rust)]"
            }`}
          >
            <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => setViewMode("list")}
            className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-[11px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              viewMode === "list"
                ? "bg-[var(--proj-surface)] text-foreground shadow-[inset_0_0_0_1px_var(--border)]"
                : "text-[var(--proj-sub)] hover:text-[var(--proj-rust)]"
            }`}
          >
            <List className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Screen reader count announcement */}
      <p className="sr-only" role="status" aria-live="polite">
        {filteredRepos.length} {filteredRepos.length === 1 ? "project" : "projects"} shown
      </p>

      {/* Projects grid / list with smooth layout transitions */}
      <motion.div
        layout={!reducedMotion}
        className={
          viewMode === "list"
            ? "grid grid-cols-1 gap-2.5"
            : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-[22px] items-stretch"
        }
      >
        <AnimatePresence mode="popLayout">
          {filteredRepos.map((repo, i) => (
            <motion.div
              key={repo.id}
              layout={!reducedMotion}
              initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{
                duration: reducedMotion ? 0 : 0.45,
                delay: reducedMotion ? 0 : (i % 3) * 0.06,
                ease: [0.22, 0.78, 0.2, 1],
              }}
              className="h-full"
            >
              <ProjectCard repo={repo} index={i} viewMode={viewMode} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
