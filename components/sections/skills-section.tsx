"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useState } from "react";
import { Layers, RotateCw, LayoutGrid, GitBranch } from "lucide-react";
import SkillsOrbit from "./skills-orbit";
import TechTimeline from "./tech-timeline";

const CATS = {
  Frontend: [
    { name: "React", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg" },
    { name: "Next.js", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nextjs/nextjs-original.svg", mono: true },
    { name: "JavaScript", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg" },
    { name: "TypeScript", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg" },
    { name: "HTML5", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg" },
    { name: "CSS3", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg" },
    { name: "Tailwind", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/tailwindcss/tailwindcss-original.svg" },
  ],
  "UI Libraries": [
    { name: "Shadcn UI", icon: "https://ui.shadcn.com/favicon.ico" },
    { name: "Framer Motion", icon: "https://cdn.simpleicons.org/framer/0055FF" },
    { name: "Radix UI", icon: "https://cdn.simpleicons.org/radixui/111111", mono: true },
    { name: "Material UI", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/materialui/materialui-original.svg" },
  ],
  Backend: [
    { name: "Node.js", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg" },
    { name: "Express", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/express/express-original.svg", mono: true },
    { name: "Socket.io", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/socketio/socketio-original.svg", mono: true },
    { name: "GraphQL", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/graphql/graphql-plain.svg" },
    { name: "REST API", icon: "https://cdn.simpleicons.org/fastapi/009688" },
  ],
  Database: [
    { name: "MongoDB", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mongodb/mongodb-original.svg" },
    { name: "PostgreSQL", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg" },
    { name: "MySQL", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mysql/mysql-original.svg" },
    { name: "Prisma", icon: "https://cdn.simpleicons.org/prisma/2D3748", mono: true },
    { name: "Redis", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/redis/redis-original.svg" },
  ],
  DevOps: [
    { name: "Git", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg" },
    { name: "GitHub", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/github/github-original.svg", mono: true },
    { name: "Docker", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/docker/docker-original.svg" },
    { name: "AWS", icon: "https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons/amazonwebservices/amazonwebservices-plain-wordmark.svg" },
    { name: "Vercel", icon: "https://cdn.simpleicons.org/vercel/111111", mono: true },
    { name: "DigitalOcean", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/digitalocean/digitalocean-original.svg" },
  ],
  Tools: [
    { name: "VS Code", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vscode/vscode-original.svg" },
    { name: "Postman", icon: "https://cdn.simpleicons.org/postman/FF6C37" },
    { name: "Figma", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/figma/figma-original.svg" },
    { name: "Stripe", icon: "https://cdn.simpleicons.org/stripe/635BFF" },
    { name: "Firebase", icon: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/firebase/firebase-plain.svg" },
  ],
};

export default function SkillsSection() {
  const [viewMode, setViewMode] = useState<"grid" | "orbit" | "timeline">("grid");
  const entries = Object.entries(CATS);

  return (
    <section id="skills" className="section-shell section-line">
      {/* Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="section-eyebrow">
              <Layers className="h-3 w-3" aria-hidden="true" />
              Skills
            </span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="section-heading text-3xl sm:text-4xl lg:text-5xl"
          >
            Technical stack
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-lg text-muted-foreground leading-relaxed"
          >
            Languages, frameworks, databases, and deployment tools grouped by discipline.
          </motion.p>
        </div>

        {/* View Selector Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Skills view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
            className={`inline-flex min-h-[42px] items-center gap-2 px-3.5 rounded-xl border text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
              viewMode === "grid"
                ? "bg-primary border-primary text-[var(--primary-fg)]"
                : "bg-card border-border hover:border-[var(--border-strong)] text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "orbit"}
            onClick={() => setViewMode("orbit")}
            className={`inline-flex min-h-[42px] items-center gap-2 px-3.5 rounded-xl border text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
              viewMode === "orbit"
                ? "bg-primary border-primary text-[var(--primary-fg)]"
                : "bg-card border-border hover:border-[var(--border-strong)] text-muted-foreground hover:text-foreground"
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            Orbit
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "timeline"}
            onClick={() => setViewMode("timeline")}
            className={`inline-flex min-h-[42px] items-center gap-2 px-3.5 rounded-xl border text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
              viewMode === "timeline"
                ? "bg-primary border-primary text-[var(--primary-fg)]"
                : "bg-card border-border hover:border-[var(--border-strong)] text-muted-foreground hover:text-foreground"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            Timeline
          </button>
        </div>
      </div>

      {/* Active View */}
      {viewMode === "grid" ? (
        <div className="divide-y divide-border border-t border-border">
          {entries.map(([cat, skills], idx) => (
            <motion.div
              key={cat}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 md:gap-8 py-6 items-start"
            >
              <div className="flex items-baseline justify-between md:flex-col md:gap-1">
                <h3 className="text-[15px] font-semibold text-foreground">
                  {cat}
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {String(skills.length).padStart(2, "0")} tools
                </span>
              </div>

              <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {skills.map((sk) => {
                  const isMono = "mono" in sk && sk.mono;
                  return (
                  <li
                    key={sk.name}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2.5 hover:border-[var(--border-strong)] transition-colors duration-200"
                  >
                    <span className="relative h-5 w-5 shrink-0">
                      <Image
                        src={sk.icon}
                        alt=""
                        fill
                        className={`object-contain ${isMono ? "dark:invert dark:opacity-90" : ""}`}
                        unoptimized
                        loading="lazy"
                      />
                    </span>
                    <span className="text-[13.5px] font-medium text-foreground truncate">
                      {sk.name}
                    </span>
                  </li>
                );
                })}
              </ul>
            </motion.div>
          ))}
        </div>
      ) : viewMode === "orbit" ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <SkillsOrbit />
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <TechTimeline />
        </motion.div>
      )}
    </section>
  );
}
