export type IDEFileId = "README.md" | "skills.json" | "experience.ts" | "compile.sh";

export type IDELanguage = "markdown" | "json" | "typescript" | "bash";

export interface IDEOutputLine {
  text: string;
  tone?: "cmd" | "info" | "muted" | "success" | "heading";
}

export interface IDEFile {
  id: IDEFileId;
  name: string;
  language: IDELanguage;
  languageLabel: string;
  shortTag: string;
  summary: string;
  commandLabel: string;
  code: string;
  output: IDEOutputLine[];
}

export const SKILL_CATEGORIES = {
  frontend: ["React", "Next.js", "JavaScript", "TypeScript", "HTML5", "CSS3", "Tailwind"],
  ui: ["Shadcn UI", "Framer Motion", "Radix UI", "Material UI"],
  backend: ["Node.js", "Express", "Socket.io", "GraphQL", "REST API"],
  database: ["MongoDB", "PostgreSQL", "MySQL", "Prisma", "Redis"],
  devops: ["Git", "GitHub", "Docker", "AWS", "Vercel", "DigitalOcean"],
  tools: ["VS Code", "Postman", "Figma", "Stripe", "Firebase"],
} as const;

const TOTAL_SKILLS = Object.values(SKILL_CATEGORIES).reduce((sum, list) => sum + list.length, 0);
const TOTAL_CATEGORIES = Object.keys(SKILL_CATEGORIES).length;

const EXPERIENCE_ROWS = [
  {
    role: "Full Stack Developer",
    company: "Fishtail Infosolutions",
    period: "2023 – Present",
    location: "Nepal",
  },
] as const;

export const IDE_FILES: IDEFile[] = [
  {
    id: "README.md",
    name: "README.md",
    language: "markdown",
    languageLabel: "Markdown",
    shortTag: "MD",
    summary: "Developer profile and focus areas",
    commandLabel: "preview README.md",
    code: `# Abishek Khadka

Full-stack developer based in Pokhara, Nepal.
Building fast web apps, dashboards, and real-time systems.

## What I build
- Next.js, React, and TypeScript interfaces
- Node.js APIs with Socket.io live updates
- Payment flows for Stripe, Khalti, and eSewa
- Prisma schemas on PostgreSQL and MongoDB`,
    output: [
      { text: "$ preview README.md", tone: "cmd" },
      { text: "Profile · Abishek Khadka (khadka27)", tone: "heading" },
      { text: "Location  : Pokhara, Nepal", tone: "info" },
      { text: "Focus     : Full-stack web apps, real-time chat & payments", tone: "info" },
      { text: "Core stack: Next.js · React · TypeScript · Node.js", tone: "info" },
      { text: "Simulated summary complete (0 warnings).", tone: "success" },
    ],
  },
  {
    id: "skills.json",
    name: "skills.json",
    language: "json",
    languageLabel: "JSON",
    shortTag: "{}",
    summary: "Portfolio skill categories and counts",
    commandLabel: "inspect skills.json",
    code: `{
  "frontend": ["React", "Next.js", "JavaScript", "TypeScript", "HTML5", "CSS3", "Tailwind"],
  "ui": ["Shadcn UI", "Framer Motion", "Radix UI", "Material UI"],
  "backend": ["Node.js", "Express", "Socket.io", "GraphQL", "REST API"],
  "database": ["MongoDB", "PostgreSQL", "MySQL", "Prisma", "Redis"],
  "devops": ["Git", "GitHub", "Docker", "AWS", "Vercel", "DigitalOcean"],
  "tools": ["VS Code", "Postman", "Figma", "Stripe", "Firebase"]
}`,
    output: [
      { text: "$ inspect skills.json", tone: "cmd" },
      { text: `Catalog · ${TOTAL_SKILLS} skills across ${TOTAL_CATEGORIES} categories`, tone: "heading" },
      { text: `  frontend   ${String(SKILL_CATEGORIES.frontend.length).padStart(2, " ")} tools   React, Next.js, TypeScript…`, tone: "info" },
      { text: `  ui         ${String(SKILL_CATEGORIES.ui.length).padStart(2, " ")} tools   Shadcn UI, Framer Motion…`, tone: "info" },
      { text: `  backend    ${String(SKILL_CATEGORIES.backend.length).padStart(2, " ")} tools   Node.js, Express, Socket.io…`, tone: "info" },
      { text: `  database   ${String(SKILL_CATEGORIES.database.length).padStart(2, " ")} tools   MongoDB, PostgreSQL, Prisma…`, tone: "info" },
      { text: `  devops     ${String(SKILL_CATEGORIES.devops.length).padStart(2, " ")} tools   Git, Docker, AWS, Vercel…`, tone: "info" },
      { text: `  tools      ${String(SKILL_CATEGORIES.tools.length).padStart(2, " ")} tools   VS Code, Postman, Stripe…`, tone: "info" },
      { text: "Simulated inspection complete.", tone: "success" },
    ],
  },
  {
    id: "experience.ts",
    name: "experience.ts",
    language: "typescript",
    languageLabel: "TypeScript",
    shortTag: "TS",
    summary: "Role record and shipping focus",
    commandLabel: "summarize experience.ts",
    code: `interface RoleRecord {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
}

export const experience: RoleRecord[] = [
  {
    role: "Full Stack Developer",
    company: "Fishtail Infosolutions",
    period: "2023 – Present",
    location: "Nepal",
    highlights: [
      "Multi-tenant admin platforms & portals",
      "Socket.io messaging and live updates",
      "Stripe, Khalti & eSewa payment bridges",
      "Prisma schemas on PostgreSQL & MongoDB",
    ],
  },
];`,
    output: [
      { text: "$ summarize experience.ts", tone: "cmd" },
      { text: `Records loaded: ${EXPERIENCE_ROWS.length} active role`, tone: "heading" },
      { text: `  ${EXPERIENCE_ROWS[0].role} · ${EXPERIENCE_ROWS[0].company}`, tone: "info" },
      { text: `  ${EXPERIENCE_ROWS[0].period} · ${EXPERIENCE_ROWS[0].location}`, tone: "muted" },
      { text: "  Highlights: Admin hubs · Real-time chat · Payments · Data models", tone: "info" },
      { text: "Simulated report complete.", tone: "success" },
    ],
  },
  {
    id: "compile.sh",
    name: "compile.sh",
    language: "bash",
    languageLabel: "Bash",
    shortTag: "SH",
    summary: "Sample local check sequence",
    commandLabel: "simulate ./compile.sh",
    code: `#!/usr/bin/env bash
set -euo pipefail

# Sample local verification workflow (simulated)
echo "Checking TypeScript types..."
npx tsc --noEmit

echo "Building Next.js production bundle..."
pnpm build

echo "Verification finished locally."`,
    output: [
      { text: "$ simulate ./compile.sh", tone: "cmd" },
      { text: "Sample build sequence (not a live deployment)", tone: "muted" },
      { text: "  [1/3] Type-checking project files… ok", tone: "info" },
      { text: "  [2/3] Compiling React & Tailwind CSS bundle… ok", tone: "info" },
      { text: "  [3/3] Checking static routes and assets… ok", tone: "info" },
      { text: "Simulation finished · exit code 0.", tone: "success" },
    ],
  },
];

export const IDE_FILE_MAP: Record<IDEFileId, IDEFile> = IDE_FILES.reduce(
  (acc, file) => {
    acc[file.id] = file;
    return acc;
  },
  {} as Record<IDEFileId, IDEFile>
);

export const IDE_COMPLETED_STORAGE_KEY = "ide-playground-completed-files";
export const ACHIEVEMENTS_STORAGE_KEY = "unlocked-achievements";
export const IDE_ACHIEVEMENT_ID = "ide-explorer";
