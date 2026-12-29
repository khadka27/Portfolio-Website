"use client";

import * as React from "react";
import PortfolioFooter from "@/components/footer/PortfolioFooter";
import { siteConfig } from "@/lib/site";

const FOOTER_NAVIGATION = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Experience", href: "/#experience" },
  { label: "Skills", href: "/#skills" },
  { label: "Projects", href: "/#projects" },
  { label: "Writing", href: "/#writing" },
  { label: "Contact", href: "/#contact" },
] as const;

const FOOTER_PROFILES = {
  GitHub: "https://github.com/khadka27",
  LinkedIn: "https://linkedin.com/in/khadka27",
  X: "https://twitter.com/khadka_27",
  Instagram: "https://instagram.com/khadka_27",
  Facebook: "https://facebook.com/khadka27",
  YouTube: "https://youtube.com/khadka27",
  Email: `mailto:${siteConfig.email}`,
} as const;

const VISITS_KEY = "portfolioPageVisits";

export default function Footer() {
  const [views, setViews] = React.useState<number | null>(null);
  const countedRef = React.useRef(false);

  React.useEffect(() => {
    // Count strictly once per page load (guards against React Strict Mode double effect).
    if (countedRef.current) return;
    countedRef.current = true;
    try {
      const raw = window.localStorage.getItem(VISITS_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      const base = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      const next = base + 1;
      window.localStorage.setItem(VISITS_KEY, String(next));
      setViews(next);
    } catch {
      // Omit counter gracefully if localStorage is unavailable.
      setViews(null);
    }
  }, []);

  return (
    <PortfolioFooter
      navigation={FOOTER_NAVIGATION}
      profiles={FOOTER_PROFILES}
      views={views}
      topHref="#home"
      year={2026}
    />
  );
}
