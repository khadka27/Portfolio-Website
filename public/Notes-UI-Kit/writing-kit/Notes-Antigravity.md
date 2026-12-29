# Antigravity prompt · Abishek Khadka’s Notes & articles

Implement the attached animated writing section in my existing portfolio. Use the source files in the kit, the desktop and phone screenshots, and the MP4 as the design reference. Complete the edits and verify the result in the running project. Keep all changes local.

## Where it fits

Find the section by searching for “Notes & articles”, “All posts on Medium”, the Medium RSS loader and the Writing navigation anchor. Inspect the actual post shape, theme system, type, section wrapper, footer links, routing and page transitions before changing anything. Replace the old full-width text rows in place. Preserve the current anchor ID, link analytics, external profile URL, feed behavior, article URLs and existing server-side rendering. Avoid adding a second section or fetching the same feed on every client.

## Source and data

Copy NotesAndArticles.tsx, NotesAndArticles.css, StoryArt.tsx and articleCopy.ts together into the project's component directory. Follow the project’s global CSS import rules. Keep the selectors scoped. The source uses React, TypeScript and react-icons. If react-icons is missing use the existing equivalents or install it with the repository’s package manager. The six illustrated covers are inline SVG. The screenshots and MP4 are references and should stay outside the production bundle.

Keep the feed fetch and parsing in the existing server layer. Send only serializable data to the React component. Use the following pattern, adapting the field names and paths to the real project.

```tsx
import NotesAndArticles from "./NotesAndArticles";
import { withArticleCopy } from "./articleCopy";

const posts = feedItems.map(item => withArticleCopy({
  title: item.title,
  url: item.link,
  published: item.pubDate,
}));

return <NotesAndArticles id="writing" posts={posts} mediumUrl={mediumProfileUrl} />;
```

- Use the configured Medium profile and validated HTTPS article destinations. Keep the real full titles as the source of truth. Use the optional display titles for the six matching stories and never change published content. For a stable match, prefer existing article IDs when available. The original title remains on each article link. New stories should fall back to the full source title and a suitable illustration. Do not invent dates, reading times, popularity, author details or URLs.
- Put OptiWeb Studio in the featured slot for the reference composition, followed by the remaining articles in descending date order. Pass the pinned story first, exactly once. If it disappears, feature the newest valid article. Keep the order deterministic for posts sharing a date. Confirm the provided short summary matches the article before publishing it.
- Avoid pulling raw bylines, contact details, emoji signatures or hashtags into the excerpt. The screenshot’s “khadka27Full-stack” is a feed formatting artifact. Show only curated plain-text summaries for the featured post. If no summary exists, omit it. Leave the compact rows free of excerpts. Do not render raw feed HTML.
- If the feed fails, use a last-known-good response where the project already supports it. Otherwise leave the working Medium profile action and the honest empty state. Maintain a usable layout with one article. Show five secondary stories initially, then five more at a time when additional posts are supplied. Verify the feed's existing item limit before expecting additional results.

## Design and motion

Match the supplied composition. Use a charcoal page, warm-white “Notes &” and expressive italic orange “articles.” with a small Writing label above. Align the Medium button to the right on desktop. The demo uses DM Sans, Playfair Display Italic and DM Mono. Match the contact section with existing font variables or map --font-sans, --font-serif and --font-mono at the section level. Use the site's theme provider. The component supports a light class on an ancestor or an explicit theme prop.

At 1440px, center the content within 1200px. Give the left side a single wide illustration with a warm sky, mountain ridges, tilted browser and separate lock. Keep the featured metadata, headline, short summary and “Read article” action directly below it. On the right, show smaller individual illustrated thumbnails, a topic and date line, clear titles and an outward arrow. Keep dividers subtle. The entire story should be one accessible link.

Use the existing one-shot reveals. The sun rises behind the window, the code panel slides up, and the lock settles into place. Stagger neighboring articles by about 60ms. On hover or keyboard focus, warm the title to orange, zoom the artwork slightly and shift the arrow. Keep links visible and operable without animation. Respect reduced motion. Avoid layering another scroll animation over the component.

Stack at 880px and below. At 640px and below, put the Medium action after the list in both reading and keyboard order. Keep 16px or larger story titles, generous tap targets, fully wrapping titles and no horizontal overflow. Avoid forcing an entire article into a single line.

## Verify

Run the project's lint, typecheck, build and applicable tests. Check 320, 390, 640, 768, 880, 881, 1024, 1440 and 1920px. Test light and dark themes, long titles, missing dates, unavailable feeds, keyboard focus, reduced motion, duplicate entries and multiple pages of articles. Confirm the Medium profile and every article point to their intended destinations. Check the Writing link from the footer and navigation. Report the changed files, preview route, validation results and any remaining limitations. Do not deploy or push.
