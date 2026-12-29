"use client";
import { useEffect, useRef, useState } from "react";
import { FiArrowUpRight, FiPlus, FiStar } from "react-icons/fi";
import { FaMedium } from "react-icons/fa6";
import { StoryArt, type Cover } from "./StoryArt";
import "./NotesAndArticles.css";

export type Article = {
  title: string;
  url: string;
  published: string;
  /** Optional editor-written copy. Raw feed HTML should stay on the server. */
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
function hrefOf(value: string) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password) return "";
    return u.href;
  } catch {
    return "";
  }
}
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
function DateStamp({ post }: { post: Article }) {
  const d = new Date(post.published);
  return Number.isFinite(d.getTime()) ? (
    <time dateTime={d.toISOString()}>{dateFormat.format(d)}</time>
  ) : null;
}
function coverOf(p: Article): Cover {
  const title = p.title;
  return (
    p.cover ??
    (/optiweb/i.test(title)
      ? "toolkit"
      : /\bAPI\b/i.test(title)
        ? "api"
        : /next\.js/i.test(title)
          ? "framework"
          : /artificial intelligence|\bai\b/i.test(title)
            ? "ai"
            : /reviewcraft/i.test(title)
              ? "reviews"
              : /pokhara/i.test(title)
                ? "pokhara"
                : "code")
  );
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
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("ak-in");
            observer.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px 32px 0px" },
    );
    const items = el.querySelectorAll("[data-reveal]");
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
  const items = posts.filter((p) => {
    const url = hrefOf(p.url);
    if (!url || !p.title?.trim()) return false;
    const canonical = new URL(url);
    canonical.hash = "";
    for (const name of Array.from(canonical.searchParams.keys()))
      if (name === "source" || name.startsWith("utm_"))
        canonical.searchParams.delete(name);
    const key = canonical.href.replace(/\/$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const [hero, ...rest] = items;
  const profile = hrefOf(mediumUrl);
  const profileLink = profile && (
    <a
      className="an-medium"
      href={profile}
      target="_blank"
      rel="noopener noreferrer"
    >
      <FaMedium aria-hidden="true" /> All posts on Medium{" "}
      <FiArrowUpRight aria-hidden="true" />
    </a>
  );
  return (
    <section
      ref={root}
      className="ak-notes"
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
                    <FiStar aria-hidden="true" /> Featured
                  </strong>
                  <DateStamp post={hero} />
                </div>
                <h3>{label(hero)}</h3>
                {hero.summary?.trim() && <p>{hero.summary.trim()}</p>}
                <span className="an-read">
                  Read article <FiArrowUpRight aria-hidden="true" />
                </span>
              </a>
            </article>
            {rest.length > 0 && (
              <div className="an-more">
                <ul>
                  {rest.slice(0, count).map((post, index) => (
                    <li data-reveal="" key={post.url}>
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
                        <FiArrowUpRight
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
                    <FiPlus aria-hidden="true" />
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
