# Antigravity implementation prompt · Abishek Khadka’s portfolio

Work directly in my existing portfolio repository. Implement, run, test and refine the entire **3D Contribution Skyline** section for **[GitHub @khadka27](https://github.com/khadka27)**. Use the actual **Contribution Worlds** component by [@anasaran05 on 21st.dev](https://21st.dev/@anasaran05/components/contribution-worlds) supplied with this prompt. Finish the working integration and report what you verified. A plan alone is insufficient.

## 1. Find the right place and use the supplied source

- Inspect the current section, GitHub data code, navigation anchors, scroll effects, dark mode, layout widths, typography, aliases, package manager and deployment mode. Search for “3D Contribution Skyline” and “GitHub Activity”. Upgrade the existing visualization in place. Preserve nearby project cards, other GitHub features, SEO, section IDs and unrelated edits. If missing, place this section directly after Projects. Avoid a duplicate GitHub panel.
- The companion files are `contribution-worlds.tsx` and `contribution-worlds.glb`. The GLB is the original embedded model extracted from the supplied source. Copy the starter into the project's UI directory, normally `src/components/ui/` or `components/ui/`. Copy the GLB to `public/models/contribution-worlds.glb`. Respect any base path when passing `src`. Keep the author credit. If given only the original 21st.dev text, use its component with the embedded model instead. Exclude `demo.tsx` and all generated DAYS. Do not replace the artwork with generic bars, stock images or a screenshot.
- Follow the project's architecture. For Next.js App Router, keep fetching and secrets on the server and put the WebGL scene inside a small client boundary. Use React, strict TypeScript, existing Tailwind/shadcn tokens, the project's `cn` helper, Three.js and Motion. Reuse the existing icon set. Install only missing dependencies with the existing package manager, e.g. `pnpm add three motion` and `pnpm add -D @types/three` if needed. Check compatible versions. Avoid framework upgrades, global CSS resets and a second animation engine.
- Treat the starter as editable. It defaults to Beach, recreates its renderer on variant changes, uses a wide fixed canvas ratio and captures wheel/touch gestures. Resolve those issues below. Its stats, readout and heading should appear only once in the finished section.

## 2. Connect real GitHub contributions

Use the login **khadka27** explicitly. Retain a working server integration if it already supplies equivalent daily calendar data. Otherwise call the official GitHub GraphQL API server-side using an authenticated JSON POST to `https://api.github.com/graphql`. Use the following operation with variables.

```graphql
query PortfolioCalendar($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
```

- Read `GITHUB_TOKEN` only in a server-only module or protected build environment. Use `Authorization: Bearer <server token>` and JSON content type. Use the least access needed for public activity. Keep private repository details out of the response. Never use a public environment prefix, hardcode a secret, print it, commit it or ask me to paste it into chat. Add an empty entry to the example env file and document local and hosting setup. Reuse an equivalent configured server secret if one exists.
- Define “Last 52 Weeks” as the rolling **364 UTC calendar dates ending today**, inclusive. Set `from` to UTC midnight 363 days before today and `to` to the current instant. Use UTC date arithmetic across leap years and year boundaries. Use the returned YYYY-MM-DD date as the day key. Filter calendar padding outside this range, sort ascending and deduplicate. Keep Sunday–Saturday alignment. A partial first and last week can require 53 visual columns. Never crop a valid day to force 52 columns.
- Map days to `{ date: string, count: number, level: 0 | 1 | 2 | 3 | 4 }`. Set count to contributionCount. Map NONE, FIRST_QUARTILE, SECOND_QUARTILE, THIRD_QUARTILE and FOURTH_QUARTILE to 0, 1, 2, 3 and 4 respectively. Preserve real zero days. Validate the login, nonnegative integer counts and continuous coverage. Handle missing days, conflicting duplicates, null users and GraphQL errors even on HTTP 200 as incomplete data. Never fabricate a quiet day, scale counts, scrape the profile or substitute commit totals.
- Calculate every statistic from the same displayed dates. Sum counts, count active days, find the highest count and its date (most recent on ties), and compute the longest run of consecutive active dates. For current streak, start today when active or yesterday if today is still empty. Keep both streaks bounded to this range. If the entire period is genuinely quiet, show zero, “No active days” and the idle board. Format singular and plural correctly.
- Cache verified results server-side for about an hour per account and UTC date. Compute timestamps inside the cached function so a different timestamp per request does not defeat caching. Use a bounded timeout and prevent duplicate requests. Never fetch again just because the theme, selected date, screen size or camera changes. If this project is a static export, generate sanitized JSON in a protected scheduled build and document its refresh cadence, or reuse an existing serverless function. Never put a credential in static output.
- On error, show a verified previous snapshot with its actual date range and last successful update if available. Otherwise show “GitHub activity is temporarily unavailable” and a link to the profile. Provide Retry when supported. Missing credentials must leave the rest of the portfolio working. Only test fixtures may contain mock activity. No fake production data and no “Live” badge on cached results.

## 3. Design the section around the board

The first thing visitors should notice is a tiny, dimensional skyline they can explore. Match the portfolio's existing rhythm, type scale, corner radii and light/dark surfaces. Use one full-width panel aligned with Projects. Avoid nested cards, heavy neon, background particles or decorative text competing with the scene.

1. Use the eyebrow **GitHub Activity — Last 52 Weeks**, the H2 **3D Contribution Skyline** and an unobtrusive **@khadka27 ↗** link to the profile. Use a visible keyboard focus style. Do not repeat the heading inside the canvas.
2. Show the real total as a prominent tabular number with a “contributions” label. Place **Current streak**, **Longest streak**, **Busiest day** and **Active days** in a quieter row with subtle separators. Show count and date together for the busiest day. Keep the text selectable and available before WebGL loads.
3. Put a three-way segmented control beside the total on larger screens. Use visible labels **Porcelain**, **Beach**, **Zoo** with small matching icons if available. Move one selected indicator between options. Use real buttons with accessible pressed states. Start with Porcelain and remember a valid choice under `portfolio:skyline-theme` after hydration, without flashing the wrong scene. The site light/dark switch must stay independent.
4. Keep the board dominant and uncluttered, with a compact toolbar for zoom out, zoom in, reset and expand. Reserve one line or a stable two-line area below it for the selected date and contribution count. Example format only — “Tue, 29 Dec 2026 · 7 contributions”. Replace the example with actual data. When nothing is selected, show a short device-appropriate hint. Include month labels, weekday orientation, a five-step legend and the real date range. All labels should remain readable on each surface.

### Three distinct scenes, one dataset

| Scene | Art direction | How the data reads |
| --- | --- | --- |
| Porcelain, default | Midnight graphite tray, fine brass edge, soft contact shadows, glossy blue ceramic skyline | A low neutral tile marks zero. Four increasingly tall, deeper blue tiles show increasing activity. |
| Beach | Warm sand with ripples, turquoise tide, palms, shells, driftwood and soft foam | A flat sand tile marks zero. Cairns of one through four stones represent the activity levels. |
| Zoo | Grassy paddock, timber fence, trees, rocks and a small pond | A grass tile marks zero. Tortoise, penguin, elephant and giraffe show increasing activity in that order. |

Preserve each scene’s original proportions and materials. Keep scenery outside the date grid and excluded from hit tests. Use tiny silhouettes or clear names in the Zoo legend so color alone never carries the meaning. The surrounding controls follow the site theme. Maintain sufficient contrast over the three different worlds.

## 4. Choreograph the motion

- As the section enters view, reveal the heading and stats with a restrained 12px upward movement over 350–450ms. Trigger the board entrance only when it is visible and ready. Give the weeks a left-to-right rise, roughly 12–14ms apart, with 450–500ms cubic ease-out per column. Keep each piece anchored at its base. Finish in about 1.2 seconds. Avoid replaying on ordinary scroll, hover or resize.
- On hover, lift and brighten just the picked piece over 140–180ms. Lower the previous one smoothly. Show the exact count even for zero. A tap or click pins the day. Tapping empty space or pressing Escape clears it. Distinguish a drag from a tap with a small movement threshold. Avoid flickering tooltips or changing the panel height.
- Switch worlds in about 350–450ms once ready. Move the selected pill immediately, fade the outgoing pieces down briefly, swap scene groups under cover of the fade and ease the incoming world up. Blend the background too. Keep the previous scene visible until the next is ready. Preserve the camera, selected ISO date, total and stats. Rapid switching must finish on the last requested theme with no white frame, duplicate canvas or stale model callbacks.
- Use gentle damping for rotation and an eased 300ms reset. Keep Beach waves slow. Leave Porcelain and Zoo still after motion settles. No forced orbit, scroll hijacking, full-page pinning or constant camera drift. Respect reduced motion with immediate state changes, stationary water and no entrance or count animation.

## 5. Make it usable from 320px phones to large desktops

- On desktop, fit the full date range with a three-quarter camera view. Measure the real scene including its tallest pieces, trees and margins. Keep labels and the far corners in frame. Use drag to orbit, hover to inspect, buttons to zoom and modified wheel zoom only while engaged. Ordinary wheel scrolling must keep moving the portfolio. Handle the actual OrbitControls wheel listener, not just the wrapper.
- On tablets, wrap the heading and controls naturally. On phones, stack the total, full-width theme switch and a 2×2 stats grid. Keep text labels visible. Make every interactive target at least 44×44 CSS pixels. No page-level horizontal overflow or clipped controls at 320px. Refit on resize, orientation changes and expanded mode.
- Give phones a full-range overview with an **Explore 3D** button. The default preview allows normal vertical swipes. OrbitControls can override touch-action, so disconnect or gate gesture handlers in preview mode. In expanded mode, use an accessible viewport-sized dialog with safe-area padding, close control, focus containment, Escape and focus restoration. Reuse the same scene. Allow drag, pinch and pan, plus visible zoom/reset buttons. Offer a closer view of recent weeks with previous/next range controls so individual days are large enough to select. Keep the whole-period stats and let users return to the full range. Never require device rotation.
- Support keyboard date navigation. Left/right move a week, up/down move one day, Home/End jump to the bounds, Shift+arrows rotate, +/− zoom and 0 resets. Only intercept keys while the viewer has focus. Announce a selected date and count without flooding screen readers on hover. Offer a compact accessible date list or calendar equivalent.

## 6. Keep the portfolio fast and resilient

- Load Three.js, OrbitControls and GLTFLoader only near the viewport, using the existing framework's client-only lazy loading pattern. Reserve space to avoid layout shifts. Render the heading, real stats and profile link independently. Avoid putting the whole portfolio in a client component.
- Separate renderer lifetime from theme state. Preserve one renderer, one camera and one control instance while switching worlds. Load the GLB once, keep pristine shared geometry, and avoid translating the same geometry repeatedly. Build or reuse variant groups safely. Dispose shared resources only when no longer referenced. Keep stable days and use instanced meshes by activity level as in the supplied code.
- Use requestAnimationFrame on demand. Stop offscreen and in hidden tabs. During Beach waves update the shader time without recomputing every static instance matrix or color. Throttle picking to one raycast per frame. Cap pixel ratio near 1–1.5 on modest phones and 2 on desktop, with smaller shadow maps or simplified shadows on slow hardware.
- On unmount cancel frames, remove listeners, disconnect observers and dispose controls, renderer, owned geometry, materials, textures and shadows. Check React Strict Mode remounts. If the GLB fails, WebGL is missing or the rendering context is lost, show a usable 2D calendar from the same real days with the same stats and date inspection. A 3D failure must never be reported as missing GitHub data.

## 7. Verify before finishing

1. Run the repository's typecheck, lint, relevant tests and production build. Fix introduced failures. Preserve unrelated work.
2. Test UTC rollover, leap day, empty today, all-zero data, tied busiest dates, partial weeks, failed authentication, an HTTP 200 containing GraphQL errors and a missing model. Use fixtures only in tests.
3. With valid credentials, compare several selected dates and the total against the raw GitHub calendar for the exact UTC range. Confirm that switching themes never changes those figures. Check the browser network panel and built public output for exposed credentials without printing secrets. If a token is unavailable, finish the integration and identify the unverified live check honestly.
4. Inspect 320, 375, 430, 768, 1024, 1440 and 1920px widths, portrait and landscape, both site color modes, reduced motion and keyboard-only use. Try rapid theme changes, repeated expand/close, page scrolling over the board and offscreen pause. Use mobile emulation if necessary and say which devices were actually tested.
5. Return a brief summary of changed files, setup needed, cache behavior, checks performed and any remaining limitations. Include desktop and mobile screenshots if your environment supports them. Keep changes scoped to this section. Do not deploy or push.

Technical references — [GitHub user and contribution fields](https://docs.github.com/en/graphql/reference/users) · [Authenticated GraphQL calls](https://docs.github.com/en/graphql/guides/forming-calls-with-graphql)
