"use client";

import { useRef, useState } from "react";
import type React from "react";
import { ArrowRight, ArrowUpRight, Github, Star } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { ProjectCover } from "@/components/projects/project-covers";
import { ProjectDetailDialog } from "@/components/projects/project-detail-dialog";
import {
  getDisplayName,
  getLanguageDotColor,
  getProjectLiveUrl,
  getProjectSummary,
} from "@/components/projects/project-meta";

interface ProjectCardProps {
  repo: GitHubRepo;
  index?: number;
  viewMode?: "grid" | "list";
  languageColor?: Record<string, string>;
}

export default function ProjectCard({
  repo,
  viewMode = "grid",
}: ProjectCardProps) {
  const reducedMotion = useReducedMotion();
  const [detailOpen, setDetailOpen] = useState(false);
  const detailsBtnRef = useRef<HTMLButtonElement>(null);
  const artWrapRef = useRef<HTMLDivElement>(null);

  const displayName = getDisplayName(repo);
  const summary = getProjectSummary(repo);
  const liveUrl = getProjectLiveUrl(repo);
  const dotColor = getLanguageDotColor(repo.language);
  const isList = viewMode === "list";

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== "mouse" || !artWrapRef.current) return;
    const rect = artWrapRef.current.getBoundingClientRect();
    artWrapRef.current.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    artWrapRef.current.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <>
      <article
        onPointerMove={handlePointerMove}
        className={`proj-card group min-w-0 bg-[var(--proj-surface)] border border-border transition-[box-shadow,border-color] duration-300 hover:shadow-[0_12px_32px_rgba(20,20,21,0.08)] dark:hover:shadow-[0_12px_32px_rgba(0,0,0,0.32)] hover:border-[var(--proj-halo)] focus-within:border-[var(--proj-halo)] ${
          isList
            ? "flex flex-col sm:grid sm:grid-cols-[170px_1fr] items-stretch sm:items-center gap-3.5 rounded-[16px] p-3"
            : "h-full flex flex-col rounded-[22px] p-[9px] shadow-[0_2px_6px_rgba(0,0,0,0.02)]"
        }`}
      >
        <div ref={artWrapRef} className={isList ? "w-full shrink-0" : "w-full"}>
          <ProjectCover
            repoName={repo.name}
            language={repo.language}
            reducedMotion={reducedMotion}
            className={isList ? "rounded-[9px]" : "rounded-[15px]"}
          />
        </div>

        <div
          className={
            isList
              ? "flex-1 min-w-0 flex flex-col min-[980px]:grid min-[980px]:grid-cols-[1fr_auto] min-[980px]:items-center gap-x-4 px-1 sm:pr-3"
              : "flex-1 min-w-0 flex flex-col px-3 pt-4 pb-0.5"
          }
        >
          <div className="min-w-0">
            {/* Language dot & stars */}
            <div className="flex items-center gap-2 font-mono text-[12px] text-[var(--proj-sub)]">
              {repo.language && (
                <>
                  <span
                    aria-hidden="true"
                    className="block w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: dotColor }}
                  />
                  <span>{repo.language}</span>
                </>
              )}
              {repo.stargazers_count > 0 && (
                <span className={`${isList ? "ml-2" : "ml-auto"} inline-flex items-center gap-1 tabular-nums`}>
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{repo.stargazers_count}</span>
                </span>
              )}
            </div>

            {/* Display title */}
            <h3
              className={`font-semibold tracking-[-0.035em] leading-[1.18] text-foreground break-words ${
                isList ? "text-[20px] sm:text-[21px] mt-1 mb-1" : "text-[21px] sm:text-[23px] mt-2.5 mb-2"
              }`}
            >
              {displayName}
            </h3>

            {/* Reviewed summary (never prints "No description provided") */}
            {summary && (
              <p
                className={`text-[var(--proj-sub)] leading-[1.53] ${
                  isList ? "text-[14px] mb-2 min-[980px]:mb-0 line-clamp-2" : "text-[14.5px] sm:text-[15px] mb-4 line-clamp-3"
                }`}
              >
                {summary}
              </p>
            )}
          </div>

          {/* Non-nested bottom/side action row (always visible on touch) */}
          <div
            className={`flex items-center gap-3.5 sm:gap-4 ${
              isList
                ? "border-t border-border min-[980px]:border-t-0 pt-1 min-[980px]:pt-0 shrink-0"
                : "mt-auto border-t border-border pt-1"
            }`}
          >
            <button
              ref={detailsBtnRef}
              type="button"
              onClick={() => setDetailOpen(true)}
              aria-label={`Details for ${displayName}`}
              className={`group/det inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-medium text-[var(--proj-rust)] hover:opacity-85 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isList ? "" : "mr-auto"
              }`}
            >
              <span>Details</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover/det:translate-x-[3px]"
                aria-hidden="true"
              />
            </button>

            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${displayName} live demo (opens in new tab)`}
                className="inline-flex min-h-[44px] items-center gap-1 text-[14px] font-medium text-[var(--proj-sub)] hover:text-[var(--proj-rust)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span>Live</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}

            <a
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${displayName} source code on GitHub (opens in new tab)`}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-medium text-[var(--proj-sub)] hover:text-[var(--proj-rust)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>Code</span>
            </a>
          </div>
        </div>
      </article>

      <ProjectDetailDialog
        repo={repo}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        triggerRef={detailsBtnRef}
      />
    </>
  );
}
