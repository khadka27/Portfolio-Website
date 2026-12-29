"use client";

import { useEffect, useRef, useState } from "react";
import { Playfair_Display } from "next/font/google";
import { ArrowUpRight, Plus, Star } from "lucide-react";
import { StoryArt, type Cover } from "./StoryArt";
import "./NotesAndArticles.css";

const playfairItalic = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["italic"],
  variable: "--font-notes-serif",
  display: "swap",
});

export type Article = {
  id?: string;
  title: string;
  url: string;
  published: string;
  /** Optional editor-written copy. Raw feed HTML stays on the server. */
  displayTitle?: string;
  summary?: string;
  topic?: string;
  cover?: Cover;
};

type Props = {
  posts: readonly Article[];
  mediumUrl: string;
  theme?: "light" | "dark";
  id?: string;
};

function MediumIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="an-medium-icon"
    >
      <circle cx="6.2" cy="12" r="5.6" />
      <ellipse cx="15.2" cy="12" rx="2.8" ry="5.1" />
      <ellipse cx="20.4" cy="12" rx="1.2" ry="4.5" />
    </svg>
  );
}

function hrefOf(value: string) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return "";
    return u.href;
  } catch {
    return "";
  }
}

function canonicalKeyOf(url: string): string {
  const canonical = new URL(url);
  canonical.hash = "";
  for (const name of Array.from(canonical.searchParams.keys())) {
    if (name === "source" || name.startsWith("utm_")) {
      canonical.searchParams.delete(name);
    }
  }
  return canonical.href.replace(/\/$/, "");
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function DateStamp({ post }: { post: Article }) {
  if (!post.published) return null;
  const d = new Date(post.published);
  return Number.isFinite(d.getTime()) ? (
    <time dateTime={d.toISOString()}>{dateFormat.format(d)}</time>
  ) : null;
}

function coverOf(p: Article): Cover {
  if (p.cover) return p.cover;
  const hay = `${p.title} ${p.topic ?? ""}`;
  if (/optiweb/i.test(hay)) return "toolkit";
  if (/\bAPI\b|rest\s+api|graphql|webhook/i.test(hay)) return "api";
  if (/next\.js|react|typescript|tailwind|css|html/i.test(hay)) return "framework";
  if (/artificial intelligence|\bai\b|\bllm\b|machine learning|gpt/i.test(hay)) return "ai";
  if (/reviewcraft|review|testimonial|case study/i.test(hay)) return "reviews";
  if (/pokhara|nepal|himalaya/i.test(hay)) return "pokhara";
  // Secondary check on URL slug for newly published posts with brief titles
  if (/pokhara|nepal/i.test(p.url)) return "pokhara";
  if (/next-?js|react/i.test(p.url)) return "framework";
  if (/artificial-intelligence|-ai-/i.test(p.url)) return "ai";
  if (/-api-/i.test(p.url)) return "api";
  return "code";
}

const label = (p: Article) => p.displayTitle?.trim() || p.title.trim();

export default function NotesAndArticles({
  posts,
  mediumUrl,
  theme,
  id = "writing",
}: Props) {
  const root = useRef<HTMLElement>(null);
  const [count, setCount] = useState(5);
  const next = useRef<HTMLAnchorElement | null>(null);
  const pending = useRef(false);

  useEffect(() => {
    const el = root.current;
    if (
      !el ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("ak-in");
            observer.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px 32px 0px" },
    );
    const items = el.querySelectorAll("[data-reveal]:not(.ak-in)");
    items.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [count, posts]);

  useEffect(() => {
    if (pending.current) {
      pending.current = false;
      next.current?.focus({ preventScroll: true });
      next.current?.scrollIntoView({ block: "nearest" });
    }
  }, [count]);

  const seen = new Set<string>();
  const items = posts
    .map((p) => ({ post: p, url: hrefOf(p.url) }))
    .filter(({ post, url }) => {
      if (!url || !post.title?.trim()) return false;
      const key = canonicalKeyOf(url);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(({ post, url }) => ({ ...post, url }));

  const [hero, ...rest] = items;
  const profile = hrefOf(mediumUrl);
  const profileLink = profile ? (
    <a
      className="an-medium"
      href={profile}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MediumIcon />
      <span>All posts on Medium</span>
      <ArrowUpRight aria-hidden="true" className="an-medium-arrow" />
    </a>
  ) : null;

  return (
    <section
      ref={root}
      className={`ak-notes ${playfairItalic.variable}`}
      data-theme={theme}
      id={id}
      aria-labelledby={id + "-heading"}
    >
      <div className="an-wrap">
        <header className="an-head" data-reveal="">
          <div>
            <div className="an-kicker">Writing</div>
            <h2 id={id + "-heading"}>
              Notes &amp; <em>articles.</em>
            </h2>
          </div>
          {profileLink}
        </header>

        {hero ? (
          <div className={"an-layout" + (rest.length ? "" : " an-single")}>
            <article className="an-feature" data-reveal="">
              <a
                className="an-leading"
                href={hero.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label(hero)}
                title={hero.title}
              >
                <div className="an-cover">
                  <StoryArt cover={coverOf(hero)} />
                </div>
                <div className="an-meta">
                  <strong>
                    <Star aria-hidden="true" /> Featured
                  </strong>
                  <DateStamp post={hero} />
                </div>
                <h3>{label(hero)}</h3>
                {hero.summary?.trim() && <p>{hero.summary.trim()}</p>}
                <span className="an-read">
                  Read article <ArrowUpRight aria-hidden="true" />
                </span>
              </a>
            </article>

            {rest.length > 0 && (
              <div className="an-more">
                <ul>
                  {rest.slice(0, count).map((post, index) => (
                    <li data-reveal="" key={post.id || post.url}>
                      <a
                        className="an-link"
                        href={post.url}
                        aria-label={label(post)}
                        title={post.title}
                        ref={index === count - 5 ? next : null}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <div className="an-thumb">
                          <StoryArt cover={coverOf(post)} />
                        </div>
                        <div className="an-copy">
                          <div className="an-meta">
                            {post.topic?.trim() && <span>{post.topic}</span>}
                            <DateStamp post={post} />
                          </div>
                          <h3>{label(post)}</h3>
                        </div>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="an-arrow"
                        />
                      </a>
                    </li>
                  ))}
                </ul>

                {rest.length > count && (
                  <button
                    className="an-load"
                    type="button"
                    onClick={() => {
                      pending.current = true;
                      setCount((n) => n + 5);
                    }}
                  >
                    <Plus aria-hidden="true" />
                    Show more articles
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="an-empty">
            Articles are temporarily unavailable.
            {profile ? " You can still read them on Medium." : ""}
          </p>
        )}

        <div className="an-mobile">{profileLink}</div>
      </div>
    </section>
  );
}
