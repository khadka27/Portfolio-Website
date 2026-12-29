"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Playfair_Display } from "next/font/google";
import {
  ArrowUp,
  ArrowUpRight,
  Eye,
  Facebook,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Pause,
  Play,
  Youtube,
} from "lucide-react";
import { RidgeWord } from "./RidgeWord";
import "./PortfolioFooter.css";

const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--ak-serif",
  display: "swap",
});

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const icons = {
  GitHub: Github,
  LinkedIn: Linkedin,
  X: XIcon,
  Instagram: Instagram,
  Facebook: Facebook,
  YouTube: Youtube,
  Email: Mail,
};

type Network = keyof typeof icons;
type FooterLink = { label: string; href: string };

export type PortfolioFooterProps = {
  /** Supply the existing project's actual section links and social destinations. */
  navigation: readonly FooterLink[];
  profiles: Partial<Record<Network, string>>;
  views?: number | null;
  year?: number;
  topHref?: string;
  avatarSrc?: string;
  theme?: "light" | "dark";
  phrases?: readonly string[];
};

const defaults = [
  "First, solve the problem.",
  "Then, write the code.",
  "Eat. Sleep. Code. Repeat.",
];

function CodeBrackets() {
  return (
    <svg
      viewBox="0 0 120 96"
      className="ak-code"
      fill="none"
      stroke="currentColor"
      strokeWidth={12}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path className="ak-left" d="M33 24 10 48 33 72" />
      <path className="ak-slash" d="M60 12V84" transform="rotate(16 60 48)" />
      <path className="ak-right" d="M87 24 110 48 87 72" />
    </svg>
  );
}

export default function PortfolioFooter({
  navigation,
  profiles,
  views,
  year = new Date().getUTCFullYear(),
  topHref = "#home",
  avatarSrc,
  theme,
  phrases = defaults,
}: PortfolioFooterProps) {
  const root = useRef<HTMLElement>(null);
  const [pause, setPause] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);

    let visible = true;
    const update = () => {
      el.dataset.active = String(visible && !document.hidden);
    };

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
          })
        : null;
    observer?.observe(el);
    document.addEventListener("visibilitychange", update);
    if (observer) {
      el.dataset.active = "false";
      el.dataset.ready = "true";
    } else {
      update();
    }

    return () => {
      observer?.disconnect();
      query.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const copy = phrases.some((x) => x.trim()) ? phrases : defaults;
  const networks = (Object.keys(icons) as Network[]).filter((k) =>
    profiles[k]?.trim()
  );
  const hasViews =
    typeof views === "number" && Number.isSafeInteger(views) && views >= 0;

  const handleBackToTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const targetId = topHref.includes("#") ? topHref.split("#")[1] : "";
    const target =
      (targetId ? document.getElementById(targetId) : null) ||
      document.getElementById("home") ||
      document.getElementById("main-content");
    if (!target) return;
    e.preventDefault();
    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
      target.addEventListener(
        "blur",
        () => target.removeAttribute("tabindex"),
        { once: true }
      );
    }
    target.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: reduced ? "instant" : "smooth",
    });
  };

  return (
    <footer
      className={`ak-footer ${playfairItalic.variable}`}
      ref={root}
      data-theme={theme}
      data-paused={pause}
    >
      {/* Moving marquee line with animated Code-Brackets dividers */}
      <div className="ak-tape">
        <span className="ak-access">{copy.join(" ")}</span>
        <div className="ak-roll" aria-hidden="true">
          {[0, 1].map((n) => (
            <div className="ak-copy" key={n}>
              {copy.map((s, i) => (
                <span key={i}>
                  <CodeBrackets />
                  {s}
                </span>
              ))}
            </div>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            className="ak-toggle"
            aria-label={
              pause ? "Play footer animation" : "Pause footer animation"
            }
            aria-pressed={pause}
            onClick={() => setPause((v) => !v)}
          >
            {pause ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
      </div>

      <div className="ak-inner">
        <div className="ak-grid">
          {/* Identity */}
          <div className="ak-brand">
            <div className="ak-title">
              {avatarSrc ? (
                <img
                  alt=""
                  width="48"
                  height="48"
                  src={avatarSrc}
                  loading="lazy"
                />
              ) : (
                <svg
                  viewBox="0 0 448 448"
                  width="48"
                  height="48"
                  aria-hidden="true"
                  focusable="false"
                  className="shrink-0"
                >
                  <rect width="448" height="448" rx="94" fill="#101113" />
                  <g transform="translate(48 91)">
                    <path
                      style={{ fill: "var(--primary, #FF853D)" }}
                      d="M0 266 115 10H196L86 266ZM144 163 175 92 273 0 295 20 312 5 334 27H351L226 140 350 266H237Z"
                    />
                  </g>
                </svg>
              )}
              <strong>Abishek Khadka</strong>
            </div>
            <p>
              I build full-stack web apps, from the first sketch to the final
              deployment.
            </p>
            <div className="ak-location">
              <MapPin aria-hidden="true" />
              Pokhara, Nepal
            </div>
          </div>

          {/* Explore */}
          <nav aria-label="Footer navigation">
            <h2>Explore</h2>
            <ul>
              {navigation.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Connect */}
          <nav aria-label="Social and email links">
            <h2>Connect</h2>
            <ul>
              {networks.map((k) => {
                const Icon = icons[k];
                const href = profiles[k]!;
                const external = /^https?:\/\//.test(href);
                return (
                  <li key={k}>
                    <a
                      href={href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noopener noreferrer" : undefined}
                    >
                      <Icon aria-hidden="true" />
                      <span>{k}</span>
                      {external && (
                        <>
                          <ArrowUpRight className="ak-out" aria-hidden="true" />
                          <span className="ak-access"> (opens in a new tab)</span>
                        </>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Back to top */}
          <a
            id="footer-scroll-to-top"
            className="ak-up"
            href={topHref}
            aria-label="Back to top"
            onClick={handleBackToTop}
          >
            <span>
              <ArrowUp aria-hidden="true" />
            </span>
            Back to top
          </a>
        </div>

        {/* Sunset mountain signature wordmark */}
        <div className="ak-signature" aria-hidden="true">
          <RidgeWord word="Abishek" />
          <CodeBrackets />
          <RidgeWord word="Khadka" />
        </div>

        {/* Bottom meta bar */}
        <div className="ak-meta">
          <span>© {year} Abishek Khadka. All rights reserved.</span>
          {hasViews && (
            <span title="Page views (this browser)">
              <Eye aria-hidden="true" />
              {views.toLocaleString("en-US")} {views === 1 ? "view" : "views"}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
