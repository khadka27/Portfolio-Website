"use client";

import type React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Menu, X, Search, SlidersHorizontal, ArrowDown, Trophy } from "lucide-react";

export const NAV_ITEMS = [
  { label: "Home", id: "home" },
  { label: "About", id: "about" },
  { label: "Experience", id: "experience" },
  { label: "Skills", id: "skills" },
  { label: "Projects", id: "projects" },
  { label: "Writing", id: "writing" },
  { label: "Contact", id: "contact" },
] as const;

function MonogramAK() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        className="fill-[var(--card)] stroke-[var(--border-strong)]"
        strokeWidth="1"
      />
      <path
        d="M7.5 22L12.1 10H14L18.6 22M9.2 18.1H16.9"
        className="stroke-[var(--fg)]"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20.2 10V22M25 10L20.5 16L25.4 22"
        className="stroke-[var(--fg)]"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.6" cy="22" r="1.4" className="fill-[var(--primary)]" />
    </svg>
  );
}

export default function PortfolioHeader() {
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const rafRef = useRef<number>(0);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const prevMenuOpenRef = useRef(false);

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

  // Accessible mobile menu: Escape closes & focus returns to toggle
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
      const t = setTimeout(() => menuCloseRef.current?.focus(), 40);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setMenuOpen(false);
        }
      };
      window.addEventListener("keydown", onKey);
      prevMenuOpenRef.current = true;
      return () => {
        clearTimeout(t);
        window.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
      };
    } else {
      document.body.style.overflow = "";
      if (prevMenuOpenRef.current) {
        menuToggleRef.current?.focus();
        prevMenuOpenRef.current = false;
      }
    }
  }, [menuOpen]);

  const scrollTo = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault();
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        setActive(id);
        history.replaceState(null, "", id === "home" ? window.location.pathname : `#${id}`);
      }
      setMenuOpen(false);
    },
    []
  );

  const openSearch = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("open-command-menu"));
  };

  const openSettings = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("open-theme-configurator"));
  };

  const openAchievements = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("open-achievements"));
  };

  return (
    <header
      className={cn(
        "hero-anim-header sticky top-0 z-50 w-full transition-colors duration-200",
        scrolled
          ? "border-b border-border bg-background/88 backdrop-blur-md"
          : "border-b border-transparent bg-background/95"
      )}
    >
      <div className="page-shell flex h-[72px] lg:h-[76px] items-center justify-between gap-4">
        {/* ── Left: AK Monogram ──────────────────────── */}
        <Link
          id="header-logo-link"
          href="#home"
          onClick={(e) => scrollTo(e, "home")}
          aria-label="Abishek Khadka — Back to home"
          className="inline-flex h-11 min-w-11 items-center gap-2.5 rounded-xl pr-2 text-foreground hover:opacity-90 transition-opacity cursor-pointer"
        >
          <MonogramAK />
          <span className="sr-only">Abishek Khadka</span>
        </Link>

        {/* ── Center: Desktop Navigation (lg+) ──────── */}
        <nav
          className="hidden lg:flex items-center gap-1"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <Link
                key={item.id}
                id={`header-nav-link-${item.id}`}
                href={`#${item.id}`}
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
            className="hidden lg:inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-[13px] text-muted-foreground hover:border-[var(--border-strong)] hover:text-foreground transition-colors duration-200 cursor-pointer"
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
            onClick={openSettings}
            aria-label="Open appearance settings"
            title="Appearance settings"
            className="hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground transition-colors duration-200 cursor-pointer"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>

          {/* Theme Toggle (always visible) */}
          <ThemeToggle />

          {/* Mobile/Tablet Menu Toggle */}
          <button
            ref={menuToggleRef}
            id="header-mobile-menu-toggle"
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-menu"
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* ── Accessible Mobile / Tablet Menu Drawer ──────── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              key="mobile-drawer"
              id="mobile-navigation-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 top-0 z-50 max-h-[100dvh] overflow-y-auto border-b border-border bg-background px-5 pb-8 pt-4 lg:hidden"
            >
              <div className="flex h-[56px] items-center justify-between mb-4">
                <Link
                  href="#home"
                  onClick={(e) => scrollTo(e, "home")}
                  aria-label="Abishek Khadka — Back to home"
                  className="inline-flex h-11 items-center gap-2.5"
                >
                  <MonogramAK />
                  <span className="text-sm font-semibold text-foreground">
                    Abishek Khadka
                  </span>
                </Link>
                <button
                  ref={menuCloseRef}
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-foreground cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav className="flex flex-col divide-y divide-border" aria-label="Mobile">
                {NAV_ITEMS.map((item) => {
                  const isActive = active === item.id;
                  return (
                    <Link
                      key={item.id}
                      id={`header-mobile-nav-link-${item.id}`}
                      href={`#${item.id}`}
                      onClick={(e) => scrollTo(e, item.id)}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "flex min-h-[48px] items-center justify-between py-2.5 text-base font-medium transition-colors",
                        isActive
                          ? "text-[var(--accent-text)]"
                          : "text-foreground hover:text-[var(--accent-text)]"
                      )}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span
                          className="h-2 w-2 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={openSearch}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Search site</span>
                  <kbd className="ml-auto rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={openSettings}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Settings</span>
                </button>

                <button
                  type="button"
                  onClick={openAchievements}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Trophy className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Achievements</span>
                </button>

                <a
                  href="/resume.pdf"
                  download
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-[var(--border-strong)]"
                >
                  <ArrowDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span>Résumé (PDF)</span>
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
