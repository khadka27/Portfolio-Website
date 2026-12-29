import type { Article } from "./NotesAndArticles";

type CopyFields = Pick<Article, "displayTitle" | "topic" | "summary" | "cover">;

// Optional presentation copy for the six pictured articles. Match by stable
// Medium article ID first, then by original title pattern. The feed supplies
// the real full title, URL, and published date.
const entries: Array<{
  id: string;
  pattern: RegExp;
  copy: CopyFields;
}> = [
  {
    id: "4f96fc7751a2",
    pattern: /built optiweb studio|optiweb studio.*privacy.first/i,
    copy: {
      displayTitle:
        "Building OptiWeb Studio, a browser-first developer toolkit",
      topic: "Developer tools",
      cover: "toolkit",
      summary:
        "How I built a set of developer tools that process data locally, so your files stay in your browser.",
    },
  },
  {
    id: "f4fc2454e173",
    pattern: /getting started with next\.js in 2025/i,
    copy: {
      displayTitle: "Getting started with Next.js in 2025",
      topic: "Next.js",
      cover: "framework",
    },
  },
  {
    id: "e4ddd7a725df",
    pattern: /rise of artificial intelligence.*2025/i,
    copy: {
      displayTitle: "A beginner’s guide to artificial intelligence",
      topic: "AI",
      cover: "ai",
    },
  },
  {
    id: "580c9fb23d81",
    pattern: /reviewcraft.*ethical fake review/i,
    copy: {
      displayTitle: "ReviewCraft and the ethics of sample reviews",
      topic: "Case study",
      cover: "reviews",
    },
  },
  {
    id: "beff68120acd",
    pattern: /abishek khadka.*best coder in pokhara/i,
    copy: {
      displayTitle: "Abishek Khadka, a developer in Pokhara",
      topic: "Profile",
      cover: "pokhara",
    },
  },
  {
    id: "efec708d8ab7",
    pattern: /integrating a new api in next\.js/i,
    copy: {
      displayTitle: "Integrating a new API in Next.js",
      topic: "Tutorial",
      cover: "api",
    },
  },
];

function extractMediumId(article: Article): string | null {
  const source = `${article.id ?? ""} ${article.url ?? ""}`;
  const m = source.match(/(?:\/p\/|-)([a-f0-9]{10,12})(?:$|[/?#])/i);
  return m ? m[1].toLowerCase() : null;
}

export function withArticleCopy(post: Article): Article {
  const mediumId = extractMediumId(post);
  const found =
    (mediumId ? entries.find((e) => e.id === mediumId) : undefined) ??
    entries.find((e) => e.pattern.test(post.title));
  return found ? { ...post, ...found.copy } : post;
}
