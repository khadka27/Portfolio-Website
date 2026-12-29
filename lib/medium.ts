import type { Article } from "@/components/writing/NotesAndArticles";
import { withArticleCopy } from "@/components/writing/articleCopy";

export const MEDIUM_USERNAME = "khadka27";
export const MEDIUM_PROFILE_URL = `https://medium.com/@${MEDIUM_USERNAME}`;
const MEDIUM_RSS_URL = `https://medium.com/feed/@${MEDIUM_USERNAME}`;
const RSS2JSON_URL = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(MEDIUM_RSS_URL)}`;
const FETCH_TIMEOUT_MS = 6000;
const PINNED_ID = "4f96fc7751a2";

let lastKnownGood: Article[] = [];

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
};

function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (full, name) => NAMED_ENTITIES[name.toLowerCase()] ?? full);
}

function cleanText(raw: string): string {
  return decodeEntities(raw)
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u2009\u200A\u00A0]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripCdata(raw: string): string {
  const m = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return m ? m[1] : raw;
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  const m = block.match(re);
  return m ? stripCdata(m[1]).trim() : "";
}

function sanitizeHttpsUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.username || u.password) return "";
    u.hash = "";
    for (const key of Array.from(u.searchParams.keys())) {
      if (key === "source" || key.startsWith("utm_")) {
        u.searchParams.delete(key);
      }
    }
    return u.href.replace(/\/$/, "");
  } catch {
    return "";
  }
}

function parseRssXml(xml: string): Article[] {
  const items: Article[] = [];
  const matches = xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi);
  for (const match of matches) {
    const block = match[1];
    const title = cleanText(extractTag(block, "title"));
    const url = sanitizeHttpsUrl(extractTag(block, "link"));
    if (!title || !url) continue;

    const guid = cleanText(extractTag(block, "guid")) || undefined;
    const rawPub = cleanText(extractTag(block, "pubDate"));
    const parsedTime = rawPub ? Date.parse(rawPub) : Number.NaN;
    const published = Number.isFinite(parsedTime) ? new Date(parsedTime).toISOString() : "";

    items.push({ id: guid, title, url, published });
  }
  return items;
}

function parseRss2Json(payload: unknown): Article[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as { status?: unknown; items?: unknown };
  if (data.status !== "ok" || !Array.isArray(data.items)) return [];

  const items: Article[] = [];
  for (const raw of data.items) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const title = typeof row.title === "string" ? cleanText(row.title) : "";
    const url = typeof row.link === "string" ? sanitizeHttpsUrl(row.link) : "";
    if (!title || !url) continue;

    const guid = typeof row.guid === "string" ? cleanText(row.guid) : undefined;
    const rawPub = typeof row.pubDate === "string" ? row.pubDate.trim() : "";
    // rss2json returns "YYYY-MM-DD HH:mm:ss" in UTC without timezone indicator
    const normalizedPub =
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(rawPub)
        ? `${rawPub.replace(" ", "T")}Z`
        : rawPub;
    const parsedTime = normalizedPub ? Date.parse(normalizedPub) : Number.NaN;
    const published = Number.isFinite(parsedTime) ? new Date(parsedTime).toISOString() : "";

    items.push({ id: guid, title, url, published });
  }
  return items;
}

function isPinnedArticle(post: Article): boolean {
  const source = `${post.id ?? ""} ${post.url}`;
  return source.toLowerCase().includes(PINNED_ID) || /optiweb/i.test(post.title);
}

export function normalizeAndOrderArticles(rawPosts: readonly Article[]): Article[] {
  const seen = new Set<string>();
  const unique: Article[] = [];

  for (const post of rawPosts) {
    const cleanUrl = sanitizeHttpsUrl(post.url);
    const title = cleanText(post.title);
    if (!cleanUrl || !title) continue;
    if (seen.has(cleanUrl)) continue;
    seen.add(cleanUrl);

    unique.push(
      withArticleCopy({
        ...post,
        title,
        url: cleanUrl,
      }),
    );
  }

  unique.sort((a, b) => {
    const aPinned = isPinnedArticle(a);
    const bPinned = isPinnedArticle(b);
    if (aPinned !== bPinned) return aPinned ? -1 : 1;

    const aTime = a.published ? Date.parse(a.published) : Number.NaN;
    const bTime = b.published ? Date.parse(b.published) : Number.NaN;
    const aValid = Number.isFinite(aTime);
    const bValid = Number.isFinite(bTime);
    if (aValid !== bValid) return aValid ? -1 : 1;
    if (aValid && bValid && aTime !== bTime) return bTime - aTime;

    return a.url.localeCompare(b.url);
  });

  return unique;
}

export async function getMediumArticles(): Promise<Article[]> {
  // 1. Primary: direct Medium RSS feed (server-side, cached 1h)
  try {
    const res = await fetch(MEDIUM_RSS_URL, {
      headers: {
        Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        "User-Agent": "Mozilla/5.0 (compatible; PortfolioRSS/1.0)",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const xml = await res.text();
      const parsed = normalizeAndOrderArticles(parseRssXml(xml));
      if (parsed.length > 0) {
        lastKnownGood = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall through to rss2json backup
  }

  // 2. Fallback: rss2json proxy
  try {
    const res = await fetch(RSS2JSON_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json: unknown = await res.json();
      const parsed = normalizeAndOrderArticles(parseRss2Json(json));
      if (parsed.length > 0) {
        lastKnownGood = parsed;
        return parsed;
      }
    }
  } catch {
    // Fall through to last-known-good snapshot
  }

  return lastKnownGood;
}
