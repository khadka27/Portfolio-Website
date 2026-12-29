"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, PenLine } from "lucide-react";
import { useEffect, useState } from "react";

interface Post {
  id: string;
  title: string;
  date: string;
  snippet: string;
  link: string;
  tags?: string[];
}

async function fetchPosts(username: string): Promise<Post[]> {
  try {
    const res = await fetch(
      `https://api.rss2json.com/v1/api.json?rss_url=https://medium.com/feed/@${username}`,
      { cache: "no-store" },
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (data.status !== "ok" || !data.items) return [];

    return data.items.slice(0, 6).map((item: any) => {
      const decode = (html: string) => {
        if (typeof document === "undefined") return html;
        const el = document.createElement("textarea");
        el.innerHTML = html;
        return el.value;
      };
      let snippet = "";
      if (item.description && typeof document !== "undefined") {
        const div = document.createElement("div");
        div.innerHTML = item.description;
        snippet = (div.querySelector("p")?.textContent || div.textContent || "")
          .trim()
          .slice(0, 140);
        if (snippet.length === 140) snippet += "…";
      }
      return {
        id: item.guid,
        title: decode(item.title || ""),
        date: new Date(item.pubDate).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        snippet: decode(snippet) || "Read the full article on Medium.",
        link: item.link,
        tags: item.categories || [],
      };
    });
  } catch {
    return [];
  }
}

export default function WritingSection() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchPosts("khadka27")
      .then(setPosts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="writing" className="section-shell section-line">
      {/* Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="section-eyebrow">
              <PenLine className="h-3 w-3" aria-hidden="true" />
              Writing
            </span>
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="section-heading text-3xl sm:text-4xl lg:text-5xl"
          >
            Notes &amp; articles
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-lg text-muted-foreground leading-relaxed"
          >
            Tutorials and engineering write-ups published on Medium.
          </motion.p>
        </div>

        <a
          href="https://medium.com/@khadka27"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>All posts on Medium</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      {/* Loading skeleton rows */}
      {loading && (
        <div className="divide-y divide-border border-y border-border">
          {[1, 2, 3].map((k) => (
            <div key={k} className="grid grid-cols-1 md:grid-cols-[160px_1fr_32px] gap-3 py-6 animate-pulse">
              <div className="h-4 w-24 rounded bg-muted" />
              <div className="space-y-2">
                <div className="h-5 w-3/5 rounded bg-muted" />
                <div className="h-4 w-4/5 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && (error || posts.length === 0) && (
        <div className="border-y border-border py-14 text-center">
          <PenLine className="h-9 w-9 text-muted-foreground/40 mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">No articles available right now.</p>
        </div>
      )}

      {/* Ruled editorial article rows */}
      {!loading && !error && posts.length > 0 && (
        <ul className="divide-y divide-border border-y border-border">
          {posts.map((post, i) => (
            <motion.li
              key={post.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <a
                href={post.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid grid-cols-1 md:grid-cols-[160px_1fr_36px] gap-2 md:gap-8 py-6 items-start hover:bg-muted/40 -mx-3 px-3 rounded-lg transition-colors duration-200"
              >
                <span className="font-mono text-[12px] text-muted-foreground pt-1">
                  {post.date}
                </span>

                <div className="space-y-2">
                  <h3 className="text-lg sm:text-[1.2rem] font-semibold tracking-[-0.02em] text-foreground group-hover:text-[var(--accent-text)] transition-colors duration-200">
                    {post.title}
                  </h3>
                  <p className="max-w-[64ch] text-[14.5px] leading-relaxed text-muted-foreground">
                    {post.snippet}
                  </p>
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {post.tags.slice(0, 3).map((t) => (
                        <span key={t} className="font-mono text-[11px] text-muted-foreground">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <ArrowUpRight
                  className="hidden md:block h-5 w-5 text-muted-foreground group-hover:text-[var(--accent-text)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 mt-1 justify-self-end"
                  aria-hidden="true"
                />
              </a>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}
