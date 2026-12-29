"use client";

import type React from "react";
import { motion, type MotionValue } from "framer-motion";
import { ArrowUpRight, Star } from "lucide-react";
import type { GitHubRepo } from "@/lib/github";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface FeaturedProjectPreviewProps {
  repo: GitHubRepo | null;
  rotateX: MotionValue<number>;
  scale: MotionValue<number>;
  y: MotionValue<number>;
  isDesktop: boolean;
}

/**
 * Compact featured project preview positioned directly below the hero.
 * Since the repository has no local project screenshot assets, this uses the real
 * featured GitHub repository as a refined typographic editorial link (never a mock dashboard).
 */
export default function FeaturedProjectPreview({
  repo,
  rotateX,
  scale,
  y,
  isDesktop,
}: FeaturedProjectPreviewProps) {
  const reducedMotion = useReducedMotion();

  const title = repo?.name
    ? repo.name.replace(/-/g, " ")
    : "Selected work";
  const description =
    repo?.description ||
    "Explore full-stack web apps, APIs, and production tools built with Next.js, TypeScript, and Node.js.";
  const href = repo?.homepage || repo?.html_url || "#projects";
  const isExternal = href.startsWith("http");
  const language = repo?.language || "";
  const topics = repo?.topics?.slice(0, 3) || [];

  const scrollToProjects = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="w-full pt-2 pb-10 lg:pb-16">
      {/* Header row — intentionally kept outside the 3D transform */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[13px] font-medium text-[var(--accent-text)]">
            01
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Featured project
          </span>
        </div>
        <a
          href="#projects"
          onClick={scrollToProjects}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>See all projects</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Perspective parent for scroll settle transform */}
      <div style={{ perspective: 1200 }}>
        <motion.div
          style={
            reducedMotion || !isDesktop
              ? undefined
              : { rotateX, scale, y, transformOrigin: "50% 0%" }
          }
          className="group relative rounded-[16px] border border-border bg-card overflow-hidden transition-colors duration-200 hover:border-[var(--border-strong)]"
        >
          <a
            href={href}
            {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : { onClick: scrollToProjects })}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 lg:p-10 items-end"
          >
            <div className="md:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {language && (
                  <span className="chip">{language}</span>
                )}
                {topics.map((topic) => (
                  <span
                    key={topic}
                    className="font-mono text-[11px] text-muted-foreground"
                  >
                    #{topic}
                  </span>
                ))}
                {repo && repo.stargazers_count > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground ml-1">
                    <Star className="h-3 w-3" aria-hidden="true" />
                    {repo.stargazers_count}
                  </span>
                )}
              </div>

              <h2 className="text-[clamp(1.75rem,3.5vw,2.85rem)] font-bold tracking-[-0.04em] leading-[1.06] text-foreground capitalize group-hover:text-[var(--accent-text)] transition-colors duration-200">
                {title}
              </h2>

              <p className="max-w-[58ch] text-[15px] sm:text-[16px] leading-[1.6] text-muted-foreground">
                {description}
              </p>
            </div>

            <div className="md:col-span-4 flex md:flex-col items-start md:items-end justify-between gap-4 border-t border-border pt-5 md:border-t-0 md:pt-0">
              {repo?.homepage && (
                <span className="font-mono text-[12px] text-muted-foreground break-all md:text-right">
                  {repo.homepage.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-[13.5px] font-medium text-foreground group-hover:border-[var(--primary)] group-hover:bg-primary group-hover:text-[var(--primary-fg)] transition-colors duration-200">
                <span>{repo?.homepage ? "Visit live project" : "Inspect repository"}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </div>
          </a>
        </motion.div>
      </div>
    </div>
  );
}
