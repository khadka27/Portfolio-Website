"use client";

import type React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import DevBadgeCard from "./dev-badge-card";

interface AboutProps {
  githubAvatarUrl?: string | null;
  location?: string | null;
}

const FOCUS_ROWS = [
  { label: "Interfaces", items: "Next.js, React, TypeScript" },
  { label: "APIs and data", items: "Node.js, PostgreSQL, Socket.io" },
  { label: "Payments and deployment", items: "eSewa, Khalti, Docker, AWS" },
];

const reveal = (delay = 0) => ({
  initial: { opacity: 0.01, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
});

export default function AboutSection({
  githubAvatarUrl,
  location,
}: AboutProps) {
  const loc = (location || "Pokhara, Nepal").replace(/,\s*/g, ", ").trim();

  const scrollTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth" });
      history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <section
      id="about"
      className="relative w-full border-t border-border overflow-x-clip"
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-14 py-14 sm:py-16 lg:py-20">
        {/*
          Desktop (lg+): ~42% lanyard pass left, ~58% editorial intro right.
          Mobile (< lg): intro & actions first, then centered pass below.
        */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(340px,42%)_1fr] gap-10 lg:gap-14 xl:gap-20 items-start">
          {/* Lanyard Developer Pass (left on desktop, second on mobile) */}
          <div className="order-2 lg:order-1 w-full">
            <DevBadgeCard avatarUrl={githubAvatarUrl} location={loc} />
          </div>

          {/* Editorial Introduction (right on desktop, first on mobile) */}
          <div className="order-1 lg:order-2 flex flex-col items-start lg:pt-14">
            {/* Eyebrow — small orange rule + mono label (no capsule) */}
            <motion.p
              {...reveal(0)}
              className="inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground mb-5"
            >
              <span
                className="inline-block h-[2px] w-6 rounded-full bg-primary"
                aria-hidden="true"
              />
              <span>About me</span>
            </motion.p>

            {/* Single H2 */}
            <motion.h2
              {...reveal(0.065)}
              className="font-bold tracking-[-0.045em] leading-[1.03] text-foreground text-[clamp(2.35rem,9vw,3rem)] lg:text-[clamp(3.25rem,5vw,4.6rem)] pb-[0.06em]"
            >
              Hi, I&apos;m{" "}
              <span className="text-[var(--accent-text)] whitespace-nowrap">
                Abishek
              </span>
              .
            </motion.h2>

            {/* Lead sentence */}
            <motion.p
              {...reveal(0.13)}
              className="mt-4 text-[21px] sm:text-[23px] lg:text-[25px] font-medium tracking-[-0.025em] leading-[1.32] text-foreground max-w-[44ch]"
            >
              I&apos;m a full-stack developer based in {loc}.
            </motion.p>

            {/* Short editorial paragraph */}
            <motion.p
              {...reveal(0.195)}
              className="mt-5 text-[17px] lg:text-[18px] leading-[1.62] text-muted-foreground max-w-[58ch]"
            >
              I build dashboards, online stores and real-time chat. I like
              working through the details behind a screen, from how a message
              reaches another person to what happens when a payment fails.
            </motion.p>

            {/* Compact factual row from portfolio data (single row, no card grid) */}
            <motion.p
              {...reveal(0.24)}
              className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12px] text-muted-foreground"
            >
              <span className="text-foreground font-medium">
                Fishtail Infosolutions
              </span>
              <span aria-hidden="true" className="text-border">·</span>
              <span>1.5 yrs experience</span>
              <span aria-hidden="true" className="text-border">·</span>
              <span>20+ projects</span>
            </motion.p>

            {/* Hairline-separated Focus / Examples list */}
            <motion.dl
              {...reveal(0.28)}
              className="mt-8 w-full max-w-[600px] border-t border-border divide-y divide-border"
            >
              {FOCUS_ROWS.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-1 sm:gap-6 py-3.5 items-baseline"
                >
                  <dt className="font-mono text-[11.5px] uppercase tracking-[0.06em] text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd className="text-[15px] font-medium text-foreground">
                    {row.items}
                  </dd>
                </div>
              ))}
            </motion.dl>

            {/* Link to complete stack in Skills */}
            <motion.div {...reveal(0.32)} className="mt-3">
              <a
                href="#skills"
                onClick={(e) => scrollTo(e, "skills")}
                className="group inline-flex min-h-[36px] items-center gap-1 font-mono text-[12px] text-muted-foreground hover:text-foreground transition-colors"
              >
                <span>See full stack in Skills</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </motion.div>

            {/* Primary & secondary CTAs */}
            <motion.div
              {...reveal(0.36)}
              className="mt-7 flex flex-wrap items-center gap-3 w-full sm:w-auto"
            >
              <a
                href="#projects"
                onClick={(e) => scrollTo(e, "projects")}
                className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-[15px] font-semibold text-[var(--primary-fg)] hover:bg-[var(--primary-hover)] transition-colors duration-200 w-full sm:w-auto"
              >
                <span>View projects</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]"
                  aria-hidden="true"
                />
              </a>

              <a
                href="#contact"
                onClick={(e) => scrollTo(e, "contact")}
                className="group inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-[15px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200 w-full sm:w-auto"
              >
                <span>Get in touch</span>
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
