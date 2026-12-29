"use client";

import { useEffect, useRef, useState } from "react";
import {
  FiArrowUp,
  FiArrowUpRight,
  FiEye,
  FiFacebook,
  FiGithub,
  FiInstagram,
  FiLinkedin,
  FiMail,
  FiMapPin,
  FiPause,
  FiPlay,
  FiYoutube,
} from "react-icons/fi";
import { FaXTwitter } from "react-icons/fa6";
import { RidgeWord } from "./RidgeWord";
import "./PortfolioFooter.css";

const icons = {
  GitHub: FiGithub,
  LinkedIn: FiLinkedin,
  X: FaXTwitter,
  Instagram: FiInstagram,
  Facebook: FiFacebook,
  YouTube: FiYoutube,
  Email: FiMail,
};
type Network = keyof typeof icons;
type Link = { label: string; href: string };
export type PortfolioFooterProps = {
  /** Supply the existing project's actual section links and social destinations. */
  navigation: readonly Link[];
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
  topHref = "#top",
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
    } else update();
    return () => {
      observer?.disconnect();
      query.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const copy = phrases.some((x) => x.trim()) ? phrases : defaults;
  const networks = (Object.keys(icons) as Network[]).filter((k) =>
    profiles[k]?.trim(),
  );
  const hasViews =
    typeof views === "number" && Number.isSafeInteger(views) && views >= 0;
  return (
    <footer
      className="ak-footer"
      ref={root}
      data-theme={theme}
      data-paused={pause}
    >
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
            onClick={() => setPause((v) => !v)}
          >
            {pause ? <FiPlay /> : <FiPause />}
          </button>
        )}
      </div>
      <div className="ak-inner">
        <div className="ak-grid">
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
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <rect width="48" height="48" rx="15" fill="currentColor" />
                  <path
                    d="M7 35 18 12h6v23h-5V21l-6 14Zm19 0V12h5v9l7-9h6L35 23l9 12h-7l-6-9v9Z"
                    fill="#19130f"
                  />
                </svg>
              )}
              <strong>Abishek Khadka</strong>
            </div>
            <p>
              I build full-stack web apps, from the first sketch to the final
              deployment.
            </p>
            <div className="ak-location">
              <FiMapPin aria-hidden="true" />
              Pokhara, Nepal
            </div>
          </div>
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
                          <FiArrowUpRight
                            className="ak-out"
                            aria-hidden="true"
                          />
                          <span className="ak-access">
                            {" "}
                            (opens in a new tab)
                          </span>
                        </>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
          <a
            className="ak-up"
            href={topHref}
            aria-label="Back to top"
            onClick={(e) => {
              if (
                e.metaKey ||
                e.ctrlKey ||
                e.shiftKey ||
                e.altKey ||
                !topHref.startsWith("#")
              )
                return;
              const target = document.getElementById(topHref.slice(1));
              if (!target) return;
              e.preventDefault();
              if (!target.hasAttribute("tabindex")) {
                target.setAttribute("tabindex", "-1");
                target.addEventListener(
                  "blur",
                  () => target.removeAttribute("tabindex"),
                  { once: true },
                );
              }
              target.focus({ preventScroll: true });
              target.scrollIntoView({
                behavior: reduced ? "instant" : "smooth",
                block: "start",
              });
            }}
          >
            <span>
              <FiArrowUp aria-hidden="true" />
            </span>
            Back to top
          </a>
        </div>
        <div className="ak-signature" aria-hidden="true">
          <RidgeWord word="Abishek" />
          <CodeBrackets />
          <RidgeWord word="Khadka" />
        </div>
        <div className="ak-meta">
          <span>© {year} Abishek Khadka. All rights reserved.</span>
          {hasViews && (
            <span>
              <FiEye aria-hidden="true" />
              {views.toLocaleString("en-US")} {views === 1 ? "view" : "views"}
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
