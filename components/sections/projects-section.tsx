import { FolderOpen } from "lucide-react";
import { getGithubRepos, type GitHubRepo } from "@/lib/github";
import ProjectsGrid from "./projects-grid";
import ProjectsHeader from "./projects-header";
import CommitVisualizer from "./commit-visualizer";
import GitBranchSimulator from "./git-branch-simulator";
import GitHubActivityFeed from "./github-activity-feed";
import GitHubSkyline from "./github-skyline";

interface ProjectsSectionProps {
  repos?: GitHubRepo[];
}

/**
 * Preview-matched CSS variables & fine-pointer artwork lift scoped strictly to #projects.
 */
const PROJECTS_SCOPE_VARS = `
  #projects {
    --proj-surface: #ffffff;
    --proj-sub: #595c62;
    --proj-accent: #df5b1e;
    --proj-rust: #a84210;
    --proj-halo: rgba(209, 122, 78, 0.45);
  }
  .dark #projects {
    --proj-surface: #191b1e;
    --proj-sub: #b9bbc2;
    --proj-accent: #ff8747;
    --proj-rust: #ff985c;
    --proj-halo: rgba(255, 135, 71, 0.38);
  }
  #projects .proj-float,
  #projects .proj-float-orbit,
  #projects .proj-float-exif {
    transition: transform 0.55s cubic-bezier(0.2, 0.75, 0.3, 1);
    transform-origin: center;
    transform-box: fill-box;
  }
  #projects .proj-card:is(:hover, :focus-within) .proj-float {
    transform: translateY(-7px) rotate(2deg);
  }
  #projects .proj-card:is(:hover, :focus-within) .proj-float-orbit {
    transform: rotate(7deg);
  }
  #projects .proj-card:is(:hover, :focus-within) .proj-float-exif {
    transform: translate(-5px, -6px);
  }
  #projects .proj-card:is(:hover, :focus-within) .proj-art > svg {
    transform: scale(1.04);
  }
  #projects .proj-art::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.16), transparent 44%);
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }
  @media (hover: hover) and (pointer: fine) {
    #projects .proj-art:hover::after {
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    #projects .proj-card:is(:hover, :focus-within) .proj-float,
    #projects .proj-card:is(:hover, :focus-within) .proj-float-orbit,
    #projects .proj-card:is(:hover, :focus-within) .proj-float-exif,
    #projects .proj-card:is(:hover, :focus-within) .proj-art > svg {
      transform: none !important;
    }
  }
`;

export default async function ProjectsSection({ repos: initialRepos }: ProjectsSectionProps = {}) {
  const repos =
    initialRepos && initialRepos.length > 0
      ? initialRepos
      : await getGithubRepos("khadka27", 6);

  return (
    <section
      id="projects"
      className="relative bg-background border-t border-border/50 overflow-x-clip"
      suppressHydrationWarning
    >
      <style>{PROJECTS_SCOPE_VARS}</style>

      <div className="mx-auto w-full max-w-[1190px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        {/* Header */}
        <ProjectsHeader />

        {repos.length > 0 ? (
          <ProjectsGrid repos={repos} />
        ) : (
          <div className="mt-8 rounded-[20px] border border-border bg-[var(--proj-surface)] text-center py-16 px-6">
            <FolderOpen
              className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3"
              aria-hidden="true"
            />
            <p className="text-[15px] text-[var(--proj-sub)]">
              Couldn&apos;t load projects right now — please try again later.
            </p>
          </div>
        )}

        {/* GitHub Activity Timeline Feed */}
        <GitHubActivityFeed />

        {/* Existing lower interactive blocks preserved untouched */}
        {repos.length > 0 && (
          <div className="mt-16 pt-12 border-t border-border/40 flex flex-col gap-6">
            <CommitVisualizer />
            <GitBranchSimulator />
          </div>
        )}

        {/* 3D GitHub Contribution Skyline */}
        <div className="mt-16 pt-12 border-t border-border/40">
          <div className="text-center mb-8">
            <span className="section-eyebrow mb-4 inline-flex">
              3D Contribution Skyline
            </span>
            <h3 className="text-xl font-extrabold text-foreground mt-3">
              GitHub Activity — Last 52 Weeks
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Hover any bar to inspect contributions. Tilt shows depth over time.
            </p>
          </div>
          <GitHubSkyline />
        </div>
      </div>
    </section>
  );
}
