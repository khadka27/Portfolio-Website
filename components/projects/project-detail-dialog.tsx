"use client";

import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Github, Star, X } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { ProjectCover } from "./project-covers";
import {
  getDisplayName,
  getLanguageDotColor,
  getProjectDetails,
  getProjectLiveUrl,
} from "./project-meta";

interface ProjectDetailDialogProps {
  repo: GitHubRepo | null;
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function ProjectDetailDialog({
  repo,
  open,
  onClose,
  triggerRef,
}: ProjectDetailDialogProps) {
  const uid = useId().replace(/:/g, "");
  const reducedMotion = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const hadFocusRef = useRef(false);

  useEffect(() => {
    if (!open) {
      if (hadFocusRef.current) {
        hadFocusRef.current = false;
        requestAnimationFrame(() => triggerRef?.current?.focus());
      }
      return;
    }

    hadFocusRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closeBtnRef.current?.focus());

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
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

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose, triggerRef]);

  if (!repo) return null;

  const displayName = getDisplayName(repo);
  const details = getProjectDetails(repo);
  const liveUrl = getProjectLiveUrl(repo);
  const langColor = getLanguageDotColor(repo.language);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${uid}-title`}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[9995] flex items-end sm:items-center justify-center bg-[#0e1014]/60 backdrop-blur-[5px] p-0 sm:p-4"
        >
          <motion.div
            ref={dialogRef}
            initial={
              reducedMotion ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 18, scale: 0.985 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reducedMotion ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.985 }
            }
            transition={{
              duration: reducedMotion ? 0 : 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative w-full sm:max-w-[525px] max-h-[90dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] border border-border bg-[var(--proj-surface)] p-3 shadow-[0_30px_100px_rgba(0,0,0,0.28)]"
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="absolute top-[22px] right-[22px] z-20 inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-border bg-[var(--proj-surface)]/95 text-foreground hover:text-[var(--proj-rust)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <ProjectCover
              repoName={repo.name}
              language={repo.language}
              reducedMotion={reducedMotion}
              animateTrace={false}
            />

            <div className="px-3.5 pt-5 pb-4">
              {/* Language & stars meta */}
              <div className="flex items-center gap-2 font-mono text-[12px] text-[var(--proj-sub)]">
                {repo.language && (
                  <>
                    <span
                      aria-hidden="true"
                      className="block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: langColor }}
                    />
                    <span>{repo.language}</span>
                  </>
                )}
                {repo.stargazers_count > 0 && (
                  <span className="ml-auto inline-flex items-center gap-1 tabular-nums">
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {repo.stargazers_count}
                  </span>
                )}
              </div>

              <h3
                id={`${uid}-title`}
                className="mt-2.5 text-[28px] sm:text-[32px] font-semibold tracking-[-0.045em] leading-[1.1] text-foreground break-words"
              >
                {displayName}
              </h3>

              {details && (
                <p className="mt-3 text-[15px] leading-[1.6] text-[var(--proj-sub)]">
                  {details}
                </p>
              )}

              <p className="mt-4 font-mono text-[13px] text-[var(--proj-sub)] break-all">
                khadka27 / {repo.name}
              </p>

              {repo.topics && repo.topics.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {repo.topics.slice(0, 6).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-[11px] text-[var(--proj-sub)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-2">
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] bg-foreground text-background px-4 text-[14px] font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Github className="h-[17px] w-[17px]" aria-hidden="true" />
                  <span>View code</span>
                </a>
                {liveUrl && (
                  <a
                    href={liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border border-border bg-[var(--proj-surface)] text-foreground hover:text-[var(--proj-rust)] px-4 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>Live demo</span>
                    <ArrowUpRight className="h-[15px] w-[15px]" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
