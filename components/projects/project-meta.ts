import type { GitHubRepo } from "@/lib/github";

export interface ReviewedProjectMeta {
  displayName: string;
  summary: string;
  details: string;
  liveUrl?: string;
}

/**
 * Reviewed summaries for Abishek Khadka's public repositories.
 * Keyed strictly by stable repository name (never guessed from slugs).
 */
export const REVIEWED_PROJECTS: Record<string, ReviewedProjectMeta> = {
  "fullstack-deployment-guide": {
    displayName: "Full-stack deployment",
    summary: "A hands-on guide to deploying web apps on an Ubuntu VPS.",
    details:
      "Follow a deployment from server setup and databases to a reverse proxy, HTTPS and backups. The guide covers Node.js, Next.js, PM2 and Nginx.",
  },
  vouchly: {
    displayName: "Vouchly",
    summary: "A place for small businesses to collect and display customer testimonials.",
    details:
      "Customers submit their own feedback. Businesses can share a public testimonial wall and embed selected reviews on their websites.",
  },
  "site-nest": {
    displayName: "Site Nest",
    summary: "A web platform for botanical products and their research pages.",
    details:
      "The project connects a product catalog with dedicated microsites for individual formulations.",
  },
  "Himalayan-Ama": {
    displayName: "Himalayan Ama",
    summary: "Event ticketing and a staff attendance dashboard in one platform.",
    details:
      "Visitors can browse events, choose seats and access digital tickets. Staff can manage attendance through a separate dashboard.",
  },
  SupplementScience: {
    displayName: "Supplement Science",
    summary: "A research library for exploring supplement ingredients and studies.",
    details:
      "The editorial site organizes ingredient analysis, clinical research and safety information for readers.",
  },
  "image-meta-data": {
    displayName: "Image Metadata",
    summary: "Inspect and edit the metadata stored in photos and videos.",
    details:
      "EXIFForge brings inspection, editing, comparison and batch processing of EXIF, GPS and XMP metadata into a single interface.",
    liveUrl: "https://metadata.dailyworkreport.com/",
  },
};

const STARTER_BOILERPLATE_PATTERNS = [
  /this is a next\.js project bootstrapped/i,
  /getting started.*create-react-app/i,
  /no description provided/i,
];

export function isUsableDescription(text?: string | null): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 10) return false;
  return !STARTER_BOILERPLATE_PATTERNS.some((re) => re.test(trimmed));
}

export function getDisplayName(repo: GitHubRepo): string {
  return REVIEWED_PROJECTS[repo.name]?.displayName || repo.name;
}

export function getProjectSummary(repo: GitHubRepo): string | null {
  if (REVIEWED_PROJECTS[repo.name]?.summary) {
    return REVIEWED_PROJECTS[repo.name].summary;
  }
  if (isUsableDescription(repo.description)) {
    return repo.description.trim();
  }
  if (repo.topics && repo.topics.length > 0) {
    return repo.topics.slice(0, 4).join(" · ");
  }
  return null;
}

export function getProjectDetails(repo: GitHubRepo): string | null {
  if (REVIEWED_PROJECTS[repo.name]?.details) {
    return REVIEWED_PROJECTS[repo.name].details;
  }
  if (isUsableDescription(repo.description)) {
    return repo.description.trim();
  }
  return null;
}

export function getProjectLiveUrl(repo: GitHubRepo): string | null {
  const candidate = repo.homepage || REVIEWED_PROJECTS[repo.name]?.liveUrl || null;
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed === "#") return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function getLanguageDotColor(lang?: string | null): string {
  const l = (lang || "").toLowerCase();
  if (l === "typescript") return "#4287c3";
  if (l === "javascript") return "#d9a434";
  if (l === "shell" || l === "bash") return "#42835d";
  if (l === "python") return "#4b8bbe";
  if (l === "html") return "#e06d44";
  if (l === "css" || l === "scss") return "#8370cd";
  if (l === "go") return "#00add8";
  if (l === "php") return "#777bb3";
  if (l === "java") return "#b07219";
  return "#8b929f";
}

export function getInitials(name: string): string {
  const parts = name.split(/[-_\s]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export type ProjectFilterId = "All" | "Frontend" | "Backend" | "FinTech";

export function isFrontendRepo(r: GitHubRepo): boolean {
  return (
    ["javascript", "typescript", "html", "css"].includes((r.language || "").toLowerCase()) ||
    Boolean(
      r.topics?.some((t) =>
        ["frontend", "react", "nextjs", "tailwind", "ui", "css"].includes(t.toLowerCase())
      )
    )
  );
}

export function isBackendRepo(r: GitHubRepo): boolean {
  return (
    ["python", "java", "go", "php"].includes((r.language || "").toLowerCase()) ||
    Boolean(
      r.topics?.some((t) =>
        [
          "backend",
          "api",
          "express",
          "node",
          "database",
          "postgresql",
          "mongodb",
          "prisma",
          "server",
          "socketio",
        ].includes(t.toLowerCase())
      )
    ) ||
    r.name.toLowerCase().includes("api") ||
    r.name.toLowerCase().includes("chat") ||
    (r.description?.toLowerCase().includes("api") ?? false) ||
    (r.description?.toLowerCase().includes("backend") ?? false)
  );
}

export function isFinTechRepo(r: GitHubRepo): boolean {
  return (
    Boolean(
      r.topics?.some((t) =>
        ["payment", "stripe", "checkout", "commerce", "khalti", "esewa"].includes(t.toLowerCase())
      )
    ) ||
    r.name.toLowerCase().includes("pay") ||
    r.name.toLowerCase().includes("shop") ||
    (r.description?.toLowerCase().includes("stripe") ?? false) ||
    (r.description?.toLowerCase().includes("khalti") ?? false) ||
    (r.description?.toLowerCase().includes("payment") ?? false)
  );
}

export function matchesFilter(repo: GitHubRepo, filter: ProjectFilterId): boolean {
  if (filter === "All") return true;
  if (filter === "Frontend") return isFrontendRepo(repo);
  if (filter === "Backend") return isBackendRepo(repo);
  if (filter === "FinTech") return isFinTechRepo(repo);
  return true;
}
