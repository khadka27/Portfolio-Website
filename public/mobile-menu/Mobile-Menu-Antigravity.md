# Antigravity prompt · khadka27 mobile navigation

Redesign and implement the **mobile navigation** in my existing portfolio. Use the attached Mobile-Menu-Motion.mp4 for opening and closing timing, light.png and dark.png for layout, and MobileMenu.tsx, Wordmark.tsx and mobile-menu.css as the working starting point. This replaces the mobile navigation in my screenshot. Leave the desktop layout and unrelated features intact. Implement, run, inspect and fix the integration locally. Do not deploy or push.

## Connect the supplied component

Find the existing navbar, mobile trigger, navigation data, active-section tracking, smooth scrolling, search palette, Dev Playground settings, achievements and résumé download. Reuse real destinations, actions, analytics and theme state. Preserve the existing public interface where practical. Replace the old mobile button and sheet together so two menus cannot open. Keep a single visible brand and trigger in the collapsed mobile header.

Copy the three source files into the same component folder. Adapt the stylesheet import if this Next.js project requires global CSS imports at the root. The component uses React, TypeScript, a native modal dialog, the Web Animations API and react-icons. Reuse matching existing icons or add react-icons with the repository’s package manager if necessary. No other animation dependency is required. Keep the client boundary in the navbar. Keep the screenshots and MP4 out of the production bundle.

Wire the props in the existing client-side header. Adapt these identifiers to the actual project.

```tsx
<MobileMenu
  links={navigationLinks}
  activeHref={currentSectionHref}
  homeHref={homeHref}
  resumeHref={resumeUrl}
  openSearch={showSearch}
  openSettings={showDevPlayground}
  openAchievements={showAchievements}
  navigate={navigateToPortfolioSection}
/>
```

- Pass the real ordered { label, href } values for Home, About, Experience, Skills, Projects, Writing and Contact. Use real URLs from inner pages as well as the homepage. Keep activeHref synchronized with the existing router and section observer. The video highlights Writing because the example page shows Writing. My screenshot highlights Projects. Never hardcode either one.
- The optional navigate callback takes the selected href after dismissal. Use it to preserve the project's router, sticky-header offset, focus and scrolling behavior. The component includes a same-page anchor fallback. Do not initiate navigation twice. Keep the current page position when the menu is dismissed without a selection.
- Wire Search site, Settings and Achievements to the existing controllers, passing callbacks that open the intended overlay. Ensure the menu has closed, released its scroll lock and restored focus before a second modal opens. Focus the search input on handoff. Test virtual keyboard activation on an actual phone if possible. Do not create copies of these panels. Connect the résumé action to the existing real PDF. If it currently opens in a new tab, preserve that behavior and replace the download attribute and icon accordingly.
- The sample uses a 900px breakpoint. If this project switches between desktop and mobile at a different width, change the CSS media query and the TypeScript matchMedia query together. Account for tablets and short landscape screens.

## Design

Keep the khadka27 wordmark in the same position whether the menu is open or closed. Use the supplied theme-aware vector. The button stays aligned to the top-right. Its two strokes morph into an X in the same circular hit area. Use warm ivory in light mode and near-black graphite in dark mode. Avoid a second header, stacked decorative cards and heavy blur.

Put Search site directly under the header with a search icon and arrow. Open the real search palette from this button. Hide desktop keyboard shortcut hints on small screens. Use seven generous, numbered rows with fine horizontal rules, bold sans-serif labels and small diagonal arrows. Highlight the current destination with an italic accent label, a contrasting round arrow and aria-current. Never rely on color alone.

Keep Settings and Achievements side by side below the links. Allow wrapping or stacking for large text. Use a full-width accent résumé button with a small PDF label, line-art mountain and download icon. Keep the line art clear of the text. Match the portfolio's existing fonts. The reference uses DM Sans, Playfair Display Italic and DM Mono.

## Opening and closing choreography

Use the timing built into the supplied component. The goal is one continuous gesture with the logo staying still.

| Element | Opening | Closing |
| --- | --- | --- |
| Page behind menu | Fade in a light dimming layer over 320ms | Fade it away over 315ms |
| Panel | Accent layer sweeps down, followed 34ms later by the menu surface | Surface moves up after 44ms, accent follows after 74ms |
| Toggle | Two lines meet and rotate into an X in 305ms | Strokes return to the hamburger position over 240ms |
| Links | Rise 14px with a 27ms stagger | Fade upward from bottom to top with a 13ms stagger |
| Tools and résumé | Settle after the links begin to appear | Leave first, slightly before the links |

All seven rows settle within about 575ms. Closing takes about 320ms. Capture the current pose before cancelling entry if the user dismisses early. No flash of the fully open panel, stranded backdrop or duplicate destination action. Use transforms and opacity. Never animate document height, scale the whole page, or start a continuous animation loop. Honor reduced motion with immediate state changes and the same navigation behavior.

## Dev Playground and accessibility

Map the menu’s local tokens to the site's actual global tokens. The supplied CSS reads --pg-accent, --pg-accent-text, --pg-on-accent, --pg-radius, --font-sans, --font-serif and --font-mono. Adapt these names if necessary. Match the real developer-font data attribute. Use the root dark class or pass the resolved light/dark theme once available. Keep the site's existing session preferences.

Changing hue should update the wordmark accent, active link, circle, edge and résumé action, with readable contrast. Radius should affect fields, action buttons and sheet corners. Preserve circular controls and icon geometry. Apply the developer font without clipping. Keep the blueprint grid behind the modal and ensure it never intercepts taps.

Respect safe areas and dynamic viewport height. Keep the close button available while the link list scrolls independently on small screens. Use at least 44px touch targets. Maintain visible keyboard focus, native modal isolation, Escape, outside-tap dismissal, focus restoration and focus transfer to selected sections. Coordinate with existing scroll locks and any smooth-scroll library. Releasing a modal must not unlock another active overlay or jump the underlying page.

## Acceptance tests

1. Test 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, tablet and landscape sizes. Check light/dark, larger text, reduced motion and real Dev Playground changes. Ensure the final action remains reachable even when scrolling is needed.
2. Open and dismiss repeatedly, including during entry. Test the X, Escape, background tap, selection, rotation, unmount and resizing to desktop. Check that no body lock or stale focus trap remains.
3. Check every destination from both the homepage and an inner route. Verify active highlighting and scroll offsets. Open each secondary overlay separately and confirm only one modal remains active. Confirm the résumé points to a working PDF.
4. Run the project’s typecheck, lint and build. Inspect for hydration warnings and horizontal overflow. Report files changed, what was tested on physical devices versus emulation, and any routes or actions still unverified.
