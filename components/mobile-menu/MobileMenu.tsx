"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Playfair_Display } from "next/font/google";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Search,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { Wordmark } from "./Wordmark";
import "./mobile-menu.css";

const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["400"],
  style: ["italic"],
  variable: "--font-menu-serif",
  display: "swap",
});

export type MenuItem = { label: string; href: string };
export type MenuProps = {
  links: readonly MenuItem[];
  activeHref: string;
  homeHref: string;
  resumeHref: string;
  openSearch: () => void;
  openSettings: () => void;
  openAchievements: () => void;
  /** Optional adapter to the site's router or scrolling library. */
  navigate?: (href: string) => void;
  theme?: "light" | "dark";
  /** Optional right-slot control (e.g. theme toggle) inside the collapsed bar. */
  trailing?: React.ReactNode;
};

function Mountain() {
  return (
    <svg
      className="mn-ridge"
      aria-hidden="true"
      viewBox="0 0 200 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${-i * 1.4},${i * 4.5})`}
          d="M0 64 34 47 48 51 75 29 82 34 106 5 112 22 119 13 134 33 144 27 161 42 179 34 202 48"
        />
      ))}
    </svg>
  );
}

function ToggleGlyph() {
  return (
    <span className="mn-glyph" aria-hidden="true">
      <i />
      <i />
    </span>
  );
}

export default function MobileMenu({
  links,
  homeHref,
  activeHref,
  resumeHref,
  openSearch,
  openSettings,
  openAchievements,
  navigate,
  theme,
  trailing,
}: MenuProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const sequence = useRef<Animation[]>([]);
  const phase = useRef<"closed" | "opening" | "open" | "closing">("closed");
  const sequenceId = useRef(0);
  const restore = useRef<(() => void) | null>(null);
  const frame = useRef(0);

  function reset() {
    ++sequenceId.current;
    sequence.current.forEach((a) => a.cancel());
    sequence.current = [];
    restore.current?.();
    restore.current = null;
    phase.current = "closed";
  }

  useEffect(() => {
    const el = dialog.current!;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const resize = () => {
      if (desktop.matches && el.open) {
        reset();
        el.close();
        setExpanded(false);
      }
    };
    const settle = () => {
      if (reduce.matches) {
        sequence.current.forEach((a) => {
          if (a.playState === "running") a.finish();
        });
      }
    };
    desktop.addEventListener("change", resize);
    reduce.addEventListener("change", settle);
    return () => {
      desktop.removeEventListener("change", resize);
      reduce.removeEventListener("change", settle);
      cancelAnimationFrame(frame.current);
      reset();
      if (el.open) el.close();
    };
  }, []);

  function play() {
    const el = dialog.current!;
    const animations: Animation[] = [];
    const animate = (
      selector: string,
      frames: Keyframe[],
      duration: number,
      delay = 0,
      stagger = 0
    ) => {
      el.querySelectorAll(selector).forEach((node, i) => {
        animations.push(
          node.animate(frames, {
            duration,
            delay: delay + stagger * i,
            easing: "cubic-bezier(.22,.82,.24,1)",
            fill: "both",
          })
        );
      });
    };
    animate(".mn-dim", [{ opacity: 0 }, { opacity: 1 }], 320);
    animate(
      ".mn-edge",
      [{ transform: "translateY(-101%)" }, { transform: "translateY(0)" }],
      358
    );
    animate(
      ".mn-sheet",
      [{ transform: "translateY(-101%)" }, { transform: "translateY(0)" }],
      378,
      34
    );
    animate(
      ".mn-glyph i:first-child",
      [
        { transform: "translateY(-4px)" },
        { transform: "translateY(0)", offset: 0.42 },
        { transform: "rotate(45deg)" },
      ],
      305
    );
    animate(
      ".mn-glyph i:last-child",
      [
        { transform: "translateY(4px)" },
        { transform: "translateY(0)", offset: 0.42 },
        { transform: "rotate(-45deg)" },
      ],
      305
    );
    animate(
      ".mn-search",
      [
        { opacity: 0, transform: "translateY(-9px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      225,
      110
    );
    animate(
      ".mn-line",
      [
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      260,
      125,
      27
    );
    animate(
      ".mn-tools",
      [
        { opacity: 0, transform: "translateY(13px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      240,
      302
    );
    animate(
      ".mn-resume",
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      230,
      345
    );
    sequence.current = animations;
  }

  function openMenu() {
    const el = dialog.current!;
    if (el.open) return;
    const token = ++sequenceId.current;
    phase.current = "opening";
    setExpanded(true);
    el.showModal();
    closer.current?.focus({ preventScroll: true });
    el.querySelector(".mn-scroll")?.scrollTo(0, 0);
    const root = document.documentElement;
    const previous = [root.style.overflow, document.body.style.overflow];
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    restore.current = () => {
      root.style.overflow = previous[0];
      document.body.style.overflow = previous[1];
    };
    if (
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      typeof el.animate === "function"
    ) {
      play();
    }
    void Promise.allSettled(sequence.current.map((a) => a.finished)).then(() => {
      if (sequenceId.current === token) phase.current = "open";
    });
  }

  function closeMenu(after?: () => void) {
    const el = dialog.current!;
    if (!el.open || phase.current === "closing") return;
    phase.current = "closing";
    const token = ++sequenceId.current;
    const finish = () => {
      if (token !== sequenceId.current) return;
      el.close();
      reset();
      setExpanded(false);
      opener.current?.focus({ preventScroll: true });
      if (after) {
        frame.current = requestAnimationFrame(() => {
          if (phase.current === "closed") after();
        });
      }
    };
    if (
      !sequence.current.length ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finish();
      return;
    }
    // Capture current pose before cancelling entry, including interrupted taps.
    const exit: {
      node: Element;
      from: Keyframe;
      to: Keyframe;
      duration: number;
      delay: number;
    }[] = [];
    const to = (
      selector: string,
      end: Keyframe,
      duration: number,
      delay = 0,
      stagger = 0
    ) => {
      Array.from(el.querySelectorAll(selector))
        .reverse()
        .forEach((node, index) => {
          const style = getComputedStyle(node);
          const from: Keyframe = {};
          if ("transform" in end) from.transform = style.transform;
          if ("opacity" in end) from.opacity = style.opacity;
          exit.push({
            node,
            from,
            to: end,
            duration,
            delay: delay + index * stagger,
          });
        });
    };
    to(".mn-dim", { opacity: 0 }, 315);
    to(
      ".mn-resume,.mn-tools",
      { opacity: 0, transform: "translateY(-8px)" },
      116,
      0,
      15
    );
    to(".mn-line", { opacity: 0, transform: "translateY(-9px)" }, 135, 15, 13);
    to(".mn-search", { opacity: 0 }, 120, 80);
    to(".mn-sheet", { transform: "translateY(-101%)" }, 247, 44);
    to(".mn-edge", { transform: "translateY(-101%)" }, 246, 74);
    to(".mn-glyph i:first-child", { transform: "translateY(-4px)" }, 240, 35);
    to(".mn-glyph i:last-child", { transform: "translateY(4px)" }, 240, 35);
    sequence.current.forEach((a) => a.cancel());
    sequence.current = exit.map(({ node, from, to, duration, delay }) =>
      node.animate([from, to], {
        duration,
        delay,
        fill: "both",
        easing: "cubic-bezier(.48,.06,.26,1)",
      })
    );
    void Promise.allSettled(sequence.current.map((a) => a.finished)).then(finish);
  }

  function go(href: string) {
    if (navigate) {
      navigate(href);
      return;
    }
    const url = new URL(href, window.location.href);
    if (
      url.origin === window.location.origin &&
      url.pathname === window.location.pathname &&
      url.search === window.location.search &&
      url.hash
    ) {
      const target = document.getElementById(
        decodeURIComponent(url.hash.slice(1))
      );
      if (target) {
        if (window.location.hash !== url.hash) {
          window.history.pushState(window.history.state, "", url.href);
        }
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
          target.addEventListener(
            "blur",
            () => target.removeAttribute("tabindex"),
            { once: true }
          );
        }
        target.focus({ preventScroll: true });
        target.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
        return;
      }
    }
    window.location.assign(href);
  }

  function follow(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
    if (
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    if (dialog.current?.open) {
      closeMenu(() => go(href));
    } else {
      go(href);
    }
  }

  const brand = (
    <a
      className="mn-brand"
      href={homeHref}
      aria-label="khadka27 home"
      onClick={(e) => follow(e, homeHref)}
    >
      <Wordmark />
    </a>
  );

  return (
    <>
      <div
        className={`mn-scope mn-bar mn-bar-inline ${playfairItalic.variable}`}
        data-theme={theme}
      >
        {brand}
        <div className="flex items-center gap-2">
          {trailing}
          <button
            id="header-mobile-menu-toggle"
            className="mn-toggle"
            aria-expanded={expanded}
            aria-label="Open navigation"
            aria-controls={id}
            aria-haspopup="dialog"
            type="button"
            onClick={openMenu}
            ref={opener}
          >
            <ToggleGlyph />
          </button>
        </div>
      </div>

      <dialog
        className={`mn-scope mn-dialog ${playfairItalic.variable}`}
        data-theme={theme}
        ref={dialog}
        id={id}
        aria-label="Site navigation"
        onCancel={(e) => {
          e.preventDefault();
          closeMenu();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            closeMenu();
          }
        }}
        onClose={() => {
          if (phase.current !== "closed" && !dialog.current?.open) {
            reset();
            setExpanded(false);
          }
        }}
      >
        <div
          className="mn-dim"
          aria-hidden="true"
          onClick={() => closeMenu()}
        />
        <div className="mn-tray">
          <div className="mn-bar">
            {brand}
            <button
              className="mn-toggle"
              type="button"
              ref={closer}
              aria-label="Close navigation"
              onClick={() => closeMenu()}
            >
              <ToggleGlyph />
            </button>
          </div>
          <div className="mn-drawer">
            <div className="mn-edge" aria-hidden="true" />
            <div className="mn-sheet">
              <div className="mn-scroll">
                <button
                  type="button"
                  className="mn-search"
                  onClick={() => closeMenu(openSearch)}
                >
                  <Search aria-hidden="true" />
                  <span>Search site</span>
                  <ArrowRight aria-hidden="true" />
                </button>
                <nav aria-label="Portfolio sections">
                  <ul>
                    {links.map(({ label, href }, i) => {
                      const isActive = activeHref === href;
                      return (
                        <li className="mn-line" key={href}>
                          <a
                            href={href}
                            aria-current={isActive ? "location" : undefined}
                            onClick={(e) => follow(e, href)}
                          >
                            <span className="mn-no" aria-hidden="true">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                            <span className="mn-label">{label}</span>
                            {isActive ? (
                              <span className="mn-now">
                                <ArrowRight aria-hidden="true" />
                              </span>
                            ) : (
                              <ArrowUpRight
                                className="mn-arrow"
                                aria-hidden="true"
                              />
                            )}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
                <div className="mn-actions">
                  <div className="mn-tools">
                    <button
                      type="button"
                      onClick={() => closeMenu(openSettings)}
                    >
                      <SlidersHorizontal aria-hidden="true" />
                      Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => closeMenu(openAchievements)}
                    >
                      <Trophy aria-hidden="true" />
                      Achievements
                    </button>
                  </div>
                  <a
                    className="mn-resume"
                    href={resumeHref}
                    download
                    onClick={() => closeMenu()}
                  >
                    <Mountain />
                    <span>
                      Résumé <small>PDF</small>
                    </span>
                    <Download aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
