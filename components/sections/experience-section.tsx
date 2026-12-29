"use client";

import type React from "react";
import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  Code2,
  Database,
  Layers,
  MapPin,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import {
  FeaturedWorkArtwork,
  KeyImpactArtwork,
  MachapuchareSkyline,
  TechStackArtwork,
  type TechGroupKey,
} from "@/components/experience/experience-artwork";

type TabId = "contributions" | "projects" | "tech";

interface ContributionItem {
  title: string;
  desc: string;
  icon: "code" | "zap" | "shield" | "database";
}

interface ProjectItem {
  tag: string;
  name: string;
  details: string;
  url?: string;
}

interface TechGroup {
  key: TechGroupKey;
  name: string;
  items: string[];
}

export interface ExperienceRecord {
  id: string;
  duration: string;
  type: string;
  role: string;
  secondaryRole?: string;
  company: string;
  url?: string;
  location: string;
  summary: string;
  contributions: ContributionItem[];
  projects: ProjectItem[];
  tech: TechGroup[];
}

const DEFAULT_ENTRIES: ExperienceRecord[] = [
  {
    id: "fishtail-infosolutions",
    duration: "2023 – Present",
    type: "Full-time",
    role: "Full Stack Developer",
    secondaryRole: "Software Developer",
    company: "Fishtail Infosolutions",
    url: "https://fishtailinfosolutions.com",
    location: "Nepal",
    summary:
      "I build web apps for client teams, from multi-tenant admin platforms to real-time messaging and payment flows.",
    contributions: [
      {
        icon: "code",
        title: "Full Stack Engineering",
        desc: "Built web applications, admin dashboards, and responsive portals with Next.js, React, and Node.js.",
      },
      {
        icon: "zap",
        title: "Real-time Telemetry & Messaging",
        desc: "Implemented Socket.io workflows for instant chat, live push notifications, and reactive updates.",
      },
      {
        icon: "shield",
        title: "Secure FinTech Integrations",
        desc: "Rolled out unified payment infrastructure covering Stripe, Khalti, and eSewa transactions.",
      },
      {
        icon: "database",
        title: "Database Architecture",
        desc: "Engineered performant data models and schemas in Prisma ORM across MongoDB and PostgreSQL.",
      },
    ],
    projects: [
      {
        tag: "SaaS Platform",
        name: "Enterprise Admin Hub",
        details:
          "Multi-tenant dashboard system with role-based authorization controls and real-time activity metrics.",
      },
      {
        tag: "Real-Time API",
        name: "Customer Telemetry Engine",
        details:
          "Node.js socket server managing live user connectivity, messaging, and push notifications.",
      },
      {
        tag: "FinTech",
        name: "Secure Payment Gateway Bridge",
        details:
          "Unified checkout flow integration supporting international (Stripe) and local (Khalti / eSewa) providers.",
      },
    ],
    tech: [
      { key: "frontend", name: "Frontend", items: ["Next.js", "React", "TypeScript", "TailwindCSS"] },
      { key: "backend", name: "Backend", items: ["Node.js", "Express.js", "Socket.io"] },
      { key: "data", name: "Data & infrastructure", items: ["Prisma", "MongoDB", "PostgreSQL", "AWS"] },
    ],
  },
];

const CONTRIB_ICONS = {
  code: Code2,
  zap: Zap,
  shield: Shield,
  database: Database,
};

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: "contributions", label: "Key impact", icon: Sparkles },
  { id: "projects", label: "Featured work", icon: Layers },
  { id: "tech", label: "Tech stack", icon: Code2 },
];

/**
 * Preview-matched CSS variables scoped strictly to #experience (dark & light themes).
 */
const EXPERIENCE_SCOPE_VARS = `
  #experience {
    --exp-paper: #181a1d;
    --exp-ink: var(--primary, #f97d40);
    --exp-accent: var(--accent-text, #ff995a);
    --exp-edge: var(--pg-accent-arc-dark, rgba(255, 133, 59, 0.29));
    --exp-soft: var(--pg-accent-soft, rgba(255, 133, 59, 0.055));
    --exp-face: #383b40;
    --exp-base: #202126;
    --exp-muted: #a3a6b0;
  }
  :root:not(.dark) #experience {
    --exp-paper: #ffffff;
    --exp-ink: var(--primary, #e8611e);
    --exp-accent: var(--accent-text, #a8400d);
    --exp-edge: var(--pg-accent-arc-light, rgba(237, 104, 33, 0.34));
    --exp-soft: var(--pg-accent-soft, rgba(237, 104, 33, 0.065));
    --exp-face: #e6e5e0;
    --exp-base: #b6babd;
    --exp-muted: #60646c;
  }
  #experience .exp-art {
    background: radial-gradient(ellipse at 50% 50%, var(--exp-soft), transparent 72%);
  }
  #experience .exp-art::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image: radial-gradient(var(--border) 1px, transparent 1px);
    background-size: 16px 16px;
    mask-image: radial-gradient(ellipse, #000 35%, transparent 75%);
    -webkit-mask-image: radial-gradient(ellipse, #000 35%, transparent 75%);
    pointer-events: none;
  }
`;

function RoleCard({
  entry,
  isLast,
  reducedMotion,
}: {
  entry: ExperienceRecord;
  isLast: boolean;
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const tabId = (t: TabId) => `${uid}-tab-${t}`;
  const panelId = (t: TabId) => `${uid}-panel-${t}`;

  const [activeTab, setActiveTab] = useState<TabId>("contributions");
  const [showAllContrib, setShowAllContrib] = useState(false);
  const [hoveredTech, setHoveredTech] = useState<TechGroupKey | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const visibleContributions = showAllContrib
    ? entry.contributions
    : entry.contributions.slice(0, 3);
  const hasMoreContrib = entry.contributions.length > 3;

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const last = TABS.length - 1;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = idx === last ? 0 : idx + 1;
    else if (e.key === "ArrowLeft") nextIdx = idx === 0 ? last : idx - 1;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = last;

    if (nextIdx !== null) {
      e.preventDefault();
      setHoveredTech(null);
      setActiveTab(TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <article className="grid grid-cols-1 min-[850px]:grid-cols-[225px_minmax(0,1fr)] gap-4 min-[850px]:gap-7 items-start">
      {/* Timeline Date Column (compact row above role below 850px) */}
      <div className="flex flex-wrap min-[850px]:flex-col items-baseline min-[850px]:items-end gap-x-3 gap-y-1 min-[850px]:pt-1 min-[850px]:pr-7 relative">
        <span className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.02em] tabular-nums text-foreground">
          {entry.duration}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--exp-accent)]">
          {entry.type}
        </span>
        <span className="inline-flex items-center gap-1 text-[13px] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
          {entry.location}
        </span>

        {/* Copper marker dot with double ring halo matching preview */}
        <span
          aria-hidden="true"
          className="hidden min-[850px]:block absolute -right-[5.5px] top-[12px] h-[11px] w-[11px] rounded-full z-10"
          style={{
            background: "var(--exp-ink)",
            boxShadow: "0 0 0 5px var(--bg), 0 0 0 6px var(--exp-edge)",
          }}
        />
      </div>

      {/* Role & Tabbed Content Column */}
      <div className={`space-y-5 ${isLast ? "" : "pb-12"}`}>
        {/* Role intro (preview: .intro — 0.55s ease-out, 0.12s delay, 9px lift) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 9 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{
            duration: reducedMotion ? 0 : 0.55,
            delay: reducedMotion ? 0 : 0.12,
            ease: [0, 0, 0.2, 1],
          }}
          className="space-y-2"
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="text-[30px] sm:text-[36px] lg:text-[42px] font-semibold tracking-[-0.05em] leading-[1.1] text-foreground">
              {entry.role}
            </h3>
            {entry.secondaryRole && (
              <span className="text-[14px] text-muted-foreground">
                · {entry.secondaryRole}
              </span>
            )}
          </div>

          {entry.url ? (
            <a
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 text-[16.5px] sm:text-[17px] font-medium text-[var(--exp-accent)] hover:underline underline-offset-4"
            >
              <span>{entry.company}</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[2px] group-hover:-translate-y-[2px]"
                aria-hidden="true"
              />
              <span className="sr-only">(opens in new tab)</span>
            </a>
          ) : (
            <p className="text-[16.5px] sm:text-[17px] font-medium text-[var(--exp-accent)]">
              {entry.company}
            </p>
          )}

          <p className="max-w-[675px] text-[15.5px] sm:text-[17px] leading-[1.6] text-muted-foreground pt-1">
            {entry.summary}
          </p>
        </motion.div>

        {/* Underline tab bar (preview: 0.32s cubic-bezier(.2,.8,.2,1) sliding orange line) */}
        <div
          role="tablist"
          aria-label={`${entry.company} details`}
          className="flex items-center gap-3 sm:gap-8 lg:gap-11 border-b border-border"
        >
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={tabId(tab.id)}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId(tab.id)}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => {
                  setHoveredTech(null);
                  setActiveTab(tab.id);
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative inline-flex min-h-[46px] items-center gap-2 px-0.5 text-[13px] sm:text-[15px] font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
                  isSelected
                    ? "text-[var(--exp-accent)]"
                    : "text-muted-foreground hover:text-[var(--exp-accent)]"
                }`}
              >
                <Icon
                  className="hidden min-[480px]:block h-[17px] w-[17px] shrink-0"
                  strokeWidth={1.65}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {isSelected && (
                  <motion.span
                    layoutId={`${uid}-tab-underline`}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }
                    }
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full"
                    style={{ background: "var(--exp-ink)" }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Preview-styled sheet panel: 1.12fr copy / 1fr radial dot-grid artwork */}
        <div
          id={panelId(activeTab)}
          role="tabpanel"
          aria-labelledby={tabId(activeTab)}
          tabIndex={0}
          className="rounded-[22px] border border-border overflow-hidden min-h-[306px] relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ background: "var(--exp-paper)" }}
        >
          <AnimatePresence mode="wait">
            {activeTab === "contributions" && (
              <motion.div
                key="contributions"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                className="grid grid-cols-1 min-[660px]:grid-cols-[1.12fr_1fr] min-h-[306px]"
              >
                {/* Rows (second on < 660px so artwork stacks above) */}
                <div className="order-2 min-[660px]:order-1 flex flex-col justify-center py-3 px-5 min-[660px]:pl-7 min-[660px]:pr-4">
                  <div className="divide-y divide-border">
                    {visibleContributions.map((item, i) => {
                      const Icon = CONTRIB_ICONS[item.icon];
                      return (
                        <motion.div
                          key={item.title}
                          initial={reducedMotion ? false : { opacity: 0, y: 9 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: reducedMotion ? 0 : 0.38,
                            delay: reducedMotion ? 0 : i * 0.055,
                            ease: [0, 0, 0.2, 1],
                          }}
                          className="grid grid-cols-[24px_1fr] gap-2.5 py-4 items-start"
                        >
                          <Icon
                            className="h-[19px] w-[19px] mt-[3px] text-[var(--exp-accent)]"
                            strokeWidth={1.65}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <h4 className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                              {item.title}
                            </h4>
                            <p className="text-[14px] leading-[1.65] text-muted-foreground mt-1">
                              {item.desc}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {hasMoreContrib && (
                    <button
                      type="button"
                      onClick={() => setShowAllContrib((v) => !v)}
                      aria-expanded={showAllContrib}
                      className="self-start mt-1 mb-1 inline-flex min-h-[38px] items-center gap-1.5 font-mono text-[11.5px] text-[var(--exp-accent)] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>
                        {showAllContrib
                          ? "Show fewer contributions"
                          : `Show all contributions (${entry.contributions.length})`}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          showAllContrib ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                {/* Preview radial + dot-grid art stage */}
                <div className="exp-art order-1 min-[660px]:order-2 relative grid place-items-center overflow-hidden h-[195px] min-[660px]:h-auto p-3 min-[660px]:p-4">
                  <div className="w-[248px] min-[660px]:w-full max-w-[370px] relative z-10">
                    <KeyImpactArtwork reducedMotion={reducedMotion} />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "projects" && (
              <motion.div
                key="projects"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                className="grid grid-cols-1 min-[660px]:grid-cols-[1.12fr_1fr] min-h-[306px]"
              >
                <div className="order-2 min-[660px]:order-1 flex flex-col justify-center py-3 px-5 min-[660px]:pl-7 min-[660px]:pr-4 divide-y divide-border">
                  {entry.projects.map((p, i) => (
                    <motion.div
                      key={p.name}
                      initial={reducedMotion ? false : { opacity: 0, y: 9 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: reducedMotion ? 0 : 0.38,
                        delay: reducedMotion ? 0 : i * 0.055,
                        ease: [0, 0, 0.2, 1],
                      }}
                      className="py-4 space-y-1"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h4 className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.02em] text-foreground">
                          {p.name}
                        </h4>
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--exp-accent)]">
                          {p.tag}
                        </span>
                      </div>
                      <p className="text-[14px] leading-[1.65] text-muted-foreground">
                        {p.details}
                      </p>
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 pt-0.5 font-mono text-[11.5px] text-[var(--exp-accent)] hover:underline underline-offset-4"
                        >
                          <span>View project</span>
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </motion.div>
                  ))}
                </div>

                <div className="exp-art order-1 min-[660px]:order-2 relative grid place-items-center overflow-hidden h-[195px] min-[660px]:h-auto p-3 min-[660px]:p-4">
                  <div className="w-[248px] min-[660px]:w-full max-w-[370px] relative z-10">
                    <FeaturedWorkArtwork reducedMotion={reducedMotion} />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "tech" && (
              <motion.div
                key="tech"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.16 }}
                className="grid grid-cols-1 min-[660px]:grid-cols-[1.12fr_1fr] min-h-[306px]"
              >
                {/* Hover/focus lifts the matching isometric plate -8px */}
                <div
                  className="order-2 min-[660px]:order-1 flex flex-col justify-center py-3 px-5 min-[660px]:pl-7 min-[660px]:pr-4 divide-y divide-border"
                  onPointerLeave={() => setHoveredTech(null)}
                >
                  {entry.tech.map((group, i) => {
                    const isHighlighted = hoveredTech === group.key;
                    return (
                      <motion.div
                        key={group.key}
                        tabIndex={0}
                        initial={reducedMotion ? false : { opacity: 0, y: 9 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.38,
                          delay: reducedMotion ? 0 : i * 0.055,
                          ease: [0, 0, 0.2, 1],
                        }}
                        onPointerEnter={() => setHoveredTech(group.key)}
                        onFocus={() => setHoveredTech(group.key)}
                        onBlur={() => setHoveredTech(null)}
                        className="py-4 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring rounded-md cursor-default"
                      >
                        <p
                          className={`font-semibold text-[15px] sm:text-[16px] tracking-[-0.02em] transition-colors duration-200 ${
                            isHighlighted ? "text-[var(--exp-accent)]" : "text-foreground"
                          }`}
                        >
                          {group.name}
                        </p>
                        <p className="text-[14px] leading-[1.65] text-muted-foreground mt-1">
                          {group.items.join(" · ")}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="exp-art order-1 min-[660px]:order-2 relative grid place-items-center overflow-hidden h-[195px] min-[660px]:h-auto p-3 min-[660px]:p-4">
                  <div className="w-[248px] min-[660px]:w-full max-w-[370px] relative z-10">
                    <TechStackArtwork
                      reducedMotion={reducedMotion}
                      activeGroup={hoveredTech}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
}

interface ExperienceSectionProps {
  entries?: ExperienceRecord[];
}

export default function ExperienceSection({
  entries = DEFAULT_ENTRIES,
}: ExperienceSectionProps = {}) {
  const reducedMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement>(null);
  const timelineInView = useInView(timelineRef, { once: true, amount: 0.15 });

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 0.85", "end 0.45"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="experience"
      className="relative w-full border-t border-border overflow-x-clip"
    >
      <style>{EXPERIENCE_SCOPE_VARS}</style>

      <div className="mx-auto w-full max-w-[1150px] px-5 sm:px-8 lg:px-10 py-14 sm:py-16 lg:py-16">
        {/* ━━ Heading with exact preview twin-peaked Machapuchare skyline flush on divider ━━ */}
        <header className="relative isolate flex flex-col justify-end min-h-0 min-[660px]:min-h-[140px] border-b border-border pb-0 min-[660px]:pb-6 mb-8">
          <div className="space-y-3.5 relative z-10 max-w-[540px]">
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 9 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0, 0, 0.2, 1] }}
              className="flex items-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--exp-accent)]"
            >
              <span
                className="inline-block h-[2px] w-[30px]"
                style={{ background: "var(--exp-ink)" }}
                aria-hidden="true"
              />
              <span>Career</span>
            </motion.p>

            <motion.h2
              initial={reducedMotion ? false : { opacity: 0, y: 9 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                duration: reducedMotion ? 0 : 0.5,
                delay: reducedMotion ? 0 : 0.06,
                ease: [0, 0, 0.2, 1],
              }}
              className="font-semibold tracking-[-0.065em] leading-[1.08] text-foreground text-[clamp(33px,9vw,52px)] min-[660px]:text-[clamp(46px,5vw,72px)]"
            >
              Work experience<span style={{ color: "var(--exp-ink)" }}>.</span>
            </motion.h2>
          </div>

          {/* Twin-peaked Machapuchare skyline positioned bottom-right on desktop, stacked below on mobile */}
          <div className="relative min-[660px]:absolute min-[660px]:bottom-0 min-[660px]:right-0 lg:right-[3%] w-full max-w-[360px] min-[660px]:w-[40%] min-[660px]:max-w-none lg:w-[47%] ml-auto mt-[-1px] min-[660px]:mt-0 z-[-1] pointer-events-none">
            <MachapuchareSkyline reducedMotion={reducedMotion} />
          </div>
        </header>

        {/* ━━ Timeline & Roles ━━ */}
        <div ref={timelineRef} className="relative">
          {/* Growing copper-to-border hairline matching preview (scroll-linked when multi-role) */}
          <div
            aria-hidden="true"
            className="hidden min-[850px]:block absolute left-[225px] top-4 bottom-0 w-px overflow-hidden"
          >
            {entries.length === 1 ? (
              <motion.div
                initial={reducedMotion ? { scaleY: 1 } : { scaleY: 0 }}
                animate={timelineInView ? { scaleY: 1 } : undefined}
                transition={{ duration: reducedMotion ? 0 : 1, ease: [0, 0, 0.2, 1] }}
                style={{
                  transformOrigin: "top",
                  background:
                    "linear-gradient(to bottom, var(--exp-ink), var(--border) 57%, transparent)",
                }}
                className="w-full h-full"
              />
            ) : (
              <>
                <div className="absolute inset-0 bg-border" />
                <motion.div
                  style={
                    reducedMotion
                      ? { scaleY: 1, transformOrigin: "top", background: "var(--exp-ink)" }
                      : { scaleY: lineScale, transformOrigin: "top", background: "var(--exp-ink)" }
                  }
                  className="absolute inset-0 opacity-75"
                />
              </>
            )}
          </div>

          {entries.map((entry, idx) => (
            <RoleCard
              key={entry.id}
              entry={entry}
              isLast={idx === entries.length - 1}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
