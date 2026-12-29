"use client";

import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import MobileMenu, { type MenuItem } from "@/components/mobile-menu/MobileMenu";
import { Search, SlidersHorizontal } from "lucide-react";

export const NAV_ITEMS = [
  { label: "Home", id: "home" },
  { label: "About", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Skills", id: "skills" },
  { label: "Projects", id: "projects" },
  { label: "Writing", id: "writing" },
  { label: "Contact", id: "contact" },
] as const;

function Khadka27Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-4 -4 1361 274"
      width={1361}
      height={274}
      aria-hidden="true"
      focusable="false"
      className={cn("h-[22px] w-auto shrink-0 sm:h-[25px]", className)}
    >
      <path
        style={{ fill: "var(--primary)" }}
        d="M0 266 115 10H196L86 266ZM144 163 175 92 273 0 295 20 312 5 334 27H351L226 140 350 266H237Z"
      />
      <g transform="translate(397 59)" style={{ fill: "var(--fg)" }}>
        <g transform="translate(0 0)"><path d="M0 0H34V80L69 37H111L66 91 112 149H70L38 109 34 114V149H0Z" /></g>
        <g transform="translate(119 0)"><path d="M0 0H34V50Q46 35 65 35C92 35 109 54 109 83V149H75V87C75 74 67 66 55 66C43 66 34 75 34 89V149H0Z" /></g>
        <g transform="translate(236 0)"><path fillRule="evenodd" d="M86 37H119V149H86V137C78 146 67 151 53 151C22 151 0 126 0 93S22 35 53 35C67 35 78 40 86 49ZM34 93A26 27 0 1 0 86 93A26 27 0 1 0 34 93Z" /></g>
        <g transform="translate(364 0)"><path fillRule="evenodd" d="M86 0H120V149H86V137Q74 151 53 151C22 151 0 126 0 93S22 35 53 35Q74 35 86 49ZM34 93A26 27 0 1 0 86 93A26 27 0 1 0 34 93Z" /></g>
        <g transform="translate(497 0)"><path d="M0 0H34V80L69 37H111L66 91 112 149H70L38 109 34 114V149H0Z" /></g>
        <g transform="translate(598 0)"><path fillRule="evenodd" d="M86 37H119V149H86V137C78 146 67 151 53 151C22 151 0 126 0 93S22 35 53 35C67 35 78 40 86 49ZM34 93A26 27 0 1 0 86 93A26 27 0 1 0 34 93Z" /></g>
        <path
          style={{ fill: "var(--primary)" }}
          d="M729 149V122L788 67C796 59 800 52 800 45C800 35 792 28 781 28C770 28 763 35 762 48H728C730 16 750 -3 782 -3C813 -3 835 15 835 44C835 64 823 78 808 92L781 117H836V149ZM845 0H956V30L891 149H851L915 32H845Z"
        />
      </g>
    </svg>
  );
}

export default function PortfolioHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setIsMac(
      typeof navigator !== "undefined" &&
        /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
    );
  }, []);

  useEffect(() => {
    const updateActive = () => {
      setScrolled(window.scrollY > 12);
      const marker = window.scrollY + Math.min(window.innerHeight * 0.35, 280);
      let current = "home";
      for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_ITEMS[i].id);
        if (el && el.offsetTop <= marker) {
          current = NAV_ITEMS[i].id;
          break;
        }
      }
      setActive(current);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const navigateToSection = useCallback((href: string) => {
    const hashIndex = href.indexOf("#");
    const targetId = hashIndex >= 0 ? href.slice(hashIndex + 1) : "";
    if (isHome && targetId) {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
        setActive(targetId);
        history.replaceState(
          null,
          "",
          targetId === "home" ? window.location.pathname : `#${targetId}`
        );
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
          target.addEventListener("blur", () => target.removeAttribute("tabindex"), {
            once: true,
          });
        }
        target.focus({ preventScroll: true });
        return;
      }
    }
    window.location.assign(href);
  }, [isHome]);

  const scrollTo = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      if (!isHome) return;
      e.preventDefault();
      navigateToSection(`#${id}`);
    },
    [isHome, navigateToSection]
  );

  const openSearch = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-command-menu"));
  }, []);

  useEffect(() => {
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      if (typeof detail?.open === "boolean") setPlaygroundOpen(detail.open);
    };
    window.addEventListener("playground-open-change", sync);
    return () => window.removeEventListener("playground-open-change", sync);
  }, []);

  const toggleSettings = useCallback(() => {
    window.dispatchEvent(new CustomEvent("toggle-theme-configurator"));
  }, []);

  const openSettings = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-theme-configurator"));
  }, []);

  const openAchievements = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-achievements"));
  }, []);

  const mobileLinks: MenuItem[] = NAV_ITEMS.map((item) => ({
    label: item.label,
    href: isHome ? `#${item.id}` : `/#${item.id}`,
  }));
  const activeHref = isHome ? `#${active}` : `/#${active}`;
  const homeHref = isHome ? "#home" : "/#home";

  return (
    <header
      className={cn(
        "hero-anim-header sticky top-0 z-50 w-full transition-colors duration-200",
        scrolled
          ? "border-b border-border bg-background/88 backdrop-blur-md"
          : "border-b border-transparent bg-background/95"
      )}
    >
      {/* ── Mobile / Tablet Header (< lg = 1024px) ──────── */}
      <div className="lg:hidden w-full">
        <MobileMenu
          links={mobileLinks}
          activeHref={activeHref}
          homeHref={homeHref}
          resumeHref="/resume.pdf"
          openSearch={openSearch}
          openSettings={openSettings}
          openAchievements={openAchievements}
          navigate={navigateToSection}
          trailing={<ThemeToggle />}
        />
      </div>

      {/* ── Desktop Header (lg+ = 1024px+) ─────────────── */}
      <div className="hidden lg:flex page-shell h-[76px] items-center justify-between gap-4">
        {/* ── Left: khadka27 Brand Logo ──────────────── */}
        <Link
          id="header-logo-link"
          href={homeHref}
          onClick={(e) => scrollTo(e, "home")}
          aria-label="Abishek Khadka — Back to home"
          className="inline-flex h-11 shrink-0 items-center rounded-xl pr-2 text-foreground hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Khadka27Logo />
          <span className="sr-only">Abishek Khadka</span>
        </Link>

        {/* ── Center: Desktop Navigation (lg+) ──────── */}
        <nav
          className="flex items-center gap-1"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                id={`header-nav-link-${item.id}`}
                href={isHome ? `#${item.id}` : `/#${item.id}`}
                onClick={(e) => scrollTo(e, item.id)}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative inline-flex h-10 items-center px-3.5 text-[13.5px] font-medium transition-colors duration-200 cursor-pointer rounded-lg",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-tubelight"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="pointer-events-none absolute inset-x-3 -bottom-0.5 flex flex-col items-center"
                    aria-hidden="true"
                  >
                    <span className="h-[2px] w-full rounded-full bg-primary" />
                    <span className="h-2 w-4/5 rounded-b-full bg-primary/25 blur-[4px]" />
                  </motion.span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Right: Utilities ──────────────────────── */}
        <div className="flex items-center gap-1.5">
          {/* Desktop Search trigger */}
          <button
            id="header-search-button"
            type="button"
            onClick={openSearch}
            aria-label="Search site and commands"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[13px] text-muted-foreground hover:border-[var(--border-strong)] hover:text-foreground transition-colors duration-200 cursor-pointer"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only xl:not-sr-only xl:inline">Search</span>
            <kbd className="inline-flex h-5 items-center rounded-md border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              {isMac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>

          {/* Desktop Settings trigger */}
          <button
            id="header-settings-button"
            type="button"
            onClick={toggleSettings}
            aria-label={playgroundOpen ? "Close Dev Playground" : "Open Dev Playground"}
            aria-expanded={playgroundOpen}
            aria-controls="dev-playground-panel"
            title="Dev Playground"
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors duration-200 cursor-pointer",
              playgroundOpen
                ? "border-[var(--primary)] bg-[var(--pg-accent-soft)] text-[var(--accent-text)]"
                : "border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground"
            )}
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>

          {/* Theme Toggle */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
