"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Github } from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export default function ProjectsHeader() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.header
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: reducedMotion ? 0 : 0.42, ease: [0.23, 0.7, 0.2, 1] }}
      className="flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <div className="flex items-center gap-[11px] font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--proj-rust)]">
          <span
            aria-hidden="true"
            className="inline-block h-[2px] w-[30px]"
            style={{ backgroundColor: "var(--proj-accent)" }}
          />
          <span>Portfolio</span>
        </div>
        <h2 className="mt-3 text-[34px] sm:text-[48px] lg:text-[62px] font-semibold tracking-[-0.055em] leading-[1.06] text-foreground">
          Selected projects<span style={{ color: "var(--proj-accent)" }}>.</span>
        </h2>
      </div>

      <a
        href="https://github.com/khadka27"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abishek Khadka on GitHub (opens in new tab)"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-border bg-[var(--proj-surface)] px-4 text-[13.5px] sm:text-[14px] font-medium text-foreground hover:text-[var(--proj-rust)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Github className="h-[17px] w-[17px]" aria-hidden="true" />
        <span>@khadka27</span>
        <ArrowUpRight className="h-[15px] w-[15px]" aria-hidden="true" />
      </a>
    </motion.header>
  );
}
