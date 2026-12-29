"use client";

import type React from "react";
import { ArrowDownRight, ArrowUpRight, ArrowDown, Github, Linkedin } from "lucide-react";

interface HeroIntroProps {
  isAvailable: boolean;
  locationLabel: string;
}

export default function HeroIntro({ isAvailable, locationLabel }: HeroIntroProps) {
  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth" });
      history.replaceState(null, "", `#${id}`);
    }
  };

  return (
    <div className="flex flex-col items-start text-left">
      {/* Status line — mono */}
      <p className="hero-anim-status inline-flex items-center gap-2.5 font-mono text-[12px] tracking-[0.01em] text-muted-foreground mb-5 lg:mb-6">
        {isAvailable && (
          <span
            className="h-2 w-2 rounded-full bg-primary shrink-0"
            aria-hidden="true"
          />
        )}
        <span>
          {isAvailable ? `Available for work · ${locationLabel}` : locationLabel}
        </span>
      </p>

      {/* Semantic H1 on two masked lines — accessible name reads "Abishek Khadka" */}
      <h1 className="font-bold tracking-[-0.065em] leading-[0.96] text-foreground text-[clamp(3.25rem,15vw,5.5rem)] lg:text-[clamp(4.25rem,8vw,8.25rem)] xl:text-[clamp(5rem,8.5vw,8.5rem)]">
        <span className="block overflow-hidden py-[0.06em] -my-[0.06em] pr-[0.08em]">
          <span className="block hero-anim-line-1">Abishek</span>
        </span>
        <span className="sr-only"> </span>
        <span className="block overflow-hidden py-[0.06em] -my-[0.06em] pr-[0.1em]">
          <span className="block hero-anim-line-2">
            Khadka
            <span
              aria-hidden="true"
              className="hero-anim-dot text-primary"
            >
              .
            </span>
          </span>
        </span>
      </h1>

      {/* Role line */}
      <p className="hero-anim-role mt-5 lg:mt-6 text-[1.4rem] sm:text-[1.65rem] lg:text-[1.95rem] font-medium tracking-[-0.03em] leading-[1.2] text-foreground">
        Full-stack developer
      </p>

      {/* Short introduction */}
      <p className="hero-anim-intro mt-3.5 lg:mt-4 max-w-[42ch] text-[16px] sm:text-[17px] lg:text-[18px] leading-[1.55] text-muted-foreground">
        I build web apps with Next.js and Node.js, from real-time dashboards to
        online stores.
      </p>

      {/* Primary & secondary CTAs */}
      <div className="hero-anim-actions mt-7 lg:mt-8 flex flex-wrap items-center gap-3 w-full sm:w-auto">
        <a
          href="#projects"
          onClick={(e) => scrollToSection(e, "projects")}
          className="btn-primary h-[50px] px-6 w-full sm:w-auto"
        >
          <span>View projects</span>
          <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
        <a
          href="#contact"
          onClick={(e) => scrollToSection(e, "contact")}
          className="btn-outline h-[50px] px-6 w-full sm:w-auto"
        >
          <span>Get in touch</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>
      </div>

      {/* Quieter utility row: Résumé, GitHub, LinkedIn */}
      <div className="hero-anim-links mt-4 lg:mt-5 flex flex-wrap items-center gap-x-1 gap-y-1">
        <a
          href="/resume.pdf"
          download
          className="btn-ghost -ml-3 text-[14px] font-medium"
        >
          <span>Résumé</span>
          <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
        <span className="h-3.5 w-px bg-border mx-1" aria-hidden="true" />
        <a
          href="https://github.com/khadka27"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost text-[14px] font-medium"
        >
          <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>GitHub</span>
        </a>
        <a
          href="https://linkedin.com/in/khadka27"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost text-[14px] font-medium"
        >
          <Linkedin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>LinkedIn</span>
        </a>
      </div>
    </div>
  );
}
