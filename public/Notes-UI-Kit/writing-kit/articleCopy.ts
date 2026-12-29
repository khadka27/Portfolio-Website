import type { Article } from "./NotesAndArticles";

// Optional presentation copy for the six pictured articles. Match the original
// titles before shortening them. The feed supplies the original URL and date.
const entries: [
  RegExp,
  Pick<Article, "displayTitle" | "topic" | "summary" | "cover">,
][] = [
  [
    /built optiweb studio|optiweb studio.*privacy.first/i,
    {
      displayTitle:
        "Building OptiWeb Studio, a browser-first developer toolkit",
      topic: "Developer tools",
      cover: "toolkit",
      summary:
        "How I built a set of developer tools that process data locally, so your files stay in your browser.",
    },
  ],
  [
    /getting started with next\.js in 2025/i,
    {
      displayTitle: "Getting started with Next.js in 2025",
      topic: "Next.js",
      cover: "framework",
    },
  ],
  [
    /rise of artificial intelligence.*2025/i,
    {
      displayTitle: "A beginner’s guide to artificial intelligence",
      topic: "AI",
      cover: "ai",
    },
  ],
  [
    /reviewcraft.*ethical fake review/i,
    {
      displayTitle: "ReviewCraft and the ethics of sample reviews",
      topic: "Case study",
      cover: "reviews",
    },
  ],
  [
    /abishek khadka.*best coder in pokhara/i,
    {
      displayTitle: "Abishek Khadka, a developer in Pokhara",
      topic: "Profile",
      cover: "pokhara",
    },
  ],
  [
    /integrating a new api in next\.js/i,
    {
      displayTitle: "Integrating a new API in Next.js",
      topic: "Tutorial",
      cover: "api",
    },
  ],
];
export function withArticleCopy(post: Article): Article {
  const found = entries.find(([pattern]) => pattern.test(post.title));
  return found ? { ...post, ...found[1] } : post;
}
