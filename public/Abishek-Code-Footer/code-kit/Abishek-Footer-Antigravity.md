# Antigravity implementation prompt · Abishek Khadka’s animated portfolio footer

If my portfolio already uses the earlier footer kit, update only the icon and its CSS, preserving any project customizations. Replace both Sunburst instances with CodeBrackets. Otherwise implement the whole footer from this kit. Use the React source in this kit as your starting point, the MP4 for motion and the screenshots for desktop, mobile and light mode. I want a working replacement for the existing footer, integrated with the actual routes, theme, social profiles, view count and back-to-top behavior. Inspect the repository first, make the edits, run the project, test it and fix any issues you introduce. Keep changes local. Do not deploy or push.

## 1. Use the supplied implementation

- Locate the real footer by searching for “Navigation Map”, “Connect Channels”, the current outlined slogan or the visitor counter. Inspect its public props, layout imports, profile data, route configuration, shared smooth scrolling, fonts and analytics. Preserve the public interface or adapt callers carefully. Replace the old markup in place. Render one footer.
- Copy **PortfolioFooter.tsx**, **RidgeWord.tsx** and **PortfolioFooter.css** together into the appropriate component directory. The large SVG paths in RidgeWord are the custom letterforms and landscape artwork. Preserve them intact. The PNGs and MP4 are visual references only. Do not put them in the production bundle.
- The source uses React hooks, scoped CSS selectors and icons from react-icons/fi and react-icons/fa6. Reuse equivalent existing icons if practical. Otherwise install react-icons with the repository’s package manager, e.g. `pnpm add react-icons`. Follow existing CSS import conventions. If the router requires global CSS at the root, move the single stylesheet import accordingly. Preserve server-side rendering of links and profile copy. Keep the hook boundary local to this component.
- Use existing typography variables where possible. The demo uses DM Sans regular and bold, Playfair Display Italic and DM Mono. Set --font-sans, --font-serif and --font-mono locally if needed. Avoid importing duplicate fonts or changing the entire site's styles.

## 2. Match the visual composition

The footer closes the Pokhara landscape theme from my contact section. Use orange sunset artwork inside the lettering as the focal point. Give the upper half a quiet, flat surface. Keep the real links easy to scan.

1. **Moving line of text.** Replace the old blue outline and overlapping symbols with full-bleed typography on a charcoal strip. Alternate bold, warm-white sans-serif text with orange italic serif text. Separate phrases with animated orange `</>` brackets. Use the site's actual slogans if available. The kit supplies fallback wording, “First, solve the problem.”, “Then, write the code.” and “Eat. Sleep. Code. Repeat.” Preserve proper attribution if the original text includes a quote credit. Do not invent a credit for Abishek.
2. **Identity.** Use my existing avatar if appropriate or the supplied orange AK monogram. Keep Abishek Khadka and the short copy “I build full-stack web apps, from the first sketch to the final deployment.” Include a small orange map pin with Pokhara, Nepal.
3. **Explore.** Show Home, About, Experience, Skills, Projects, Writing and Contact in two columns where space permits. Match each real anchor or page route and support links from inner pages. Retain any additional live destinations. Keep the footer's navigation distinct from the main navigation for screen readers.
4. **Connect.** Show readable labels and icons for GitHub, LinkedIn, X, Instagram, Facebook, YouTube and Email where configured. The screenshot’s isolated icon circles become text links. Preserve existing handles. Known GitHub URL is https://github.com/khadka27. Read the actual contact address and other destinations from the project. Omit missing accounts. Never create placeholder links or guess a profile.
5. **Return to the top.** Keep one highly visible circular orange button with a black up arrow. The old screenshot had two controls. If another floating control is shared across the site, hide it only while the footer action is visible. If the existing scroll manager is required, connect this component to it while keeping focus transfer and a valid anchor fallback.
6. **Signature.** Show ABISHEK and KHADKA in the supplied custom vector lettering. Keep the tiny birds, four warm ridge layers, pale sun and animated orange `</>` symbol in the middle. Mountains move inside the letter shapes. Keep the letters stationary after entry. Do not use a large background photo or add a second landscape behind the text.
7. **Bottom row.** Use a fine rule, dynamic copyright year and the real page-view count with the eye icon. The reference shows 19 views from a screenshot. Never hardcode 19. Preserve the current definition of a view and existing counting mechanism. Read existing data once. Theme changes, animation ticks and scrolling must not generate new page views. If unavailable, omit the counter gracefully. Keep zero as a valid result.

## 3. Integrate with real data

Adapt this wiring example to the codebase. The identifiers represent existing project data you need to locate, not extra variables to leave undefined.

```tsx
<PortfolioFooter
  navigation={footerLinks}
  profiles={socialDestinations}
  views={existingPageViewCount}
  topHref="#top"
/>
```

- navigation accepts an array of { label, href }. profiles accepts optional string destinations keyed by GitHub, LinkedIn, X, Instagram, Facebook, YouTube and Email. Email must use a mailto URL. Map differently named keys from the existing configuration. Link destinations must be trusted project values.
- Make topHref point to the real top anchor. Add a unique focusable top target if needed. Keep the page URL consistent with the site's navigation when scrolling back. If the app changes routes, use the router's own link behavior wherever appropriate.
- Optional avatarSrc, phrases, year and theme props are available. Supply a stable year if server rendering around New Year could mismatch. Use the existing theme provider or map the scoped CSS to the actual root theme selector. Support both warm ivory and charcoal. Avoid a wrong-theme flash. Keep the text readable if custom fonts are unavailable.
- Preserve accessible link names. Keep the duplicated scrolling track hidden from assistive technology. Expose each phrase once as static text. The decorative wordmark remains hidden because my name already appears in the identity block.

## 4. Motion and interaction

- Preserve the two identical phrase groups. Animate the track linearly by exactly one group width for a seamless loop. Keep the pause/play control outside the moving area. Allow pointer hover to pause the text. Manual pause must hold the marquee, animated code icons, birds, hills and sun until resumed. On resume continue from the same position.
- Use a staggered 0.8-second entry with 23px of upward motion and a gentle ease-out. Reveal identity, navigation, social links and the return button in order. Let the two words follow about 110ms apart. Do not keep replaying on ordinary scrolling. Ensure no flash of hidden content when hydrating an already visible footer.
- Move each mountain layer about 13 SVG units in each direction over different 6–10 second intervals. Let the sun move vertically. Use the inline CodeBrackets component for the signature and both marquee copies. Every 3.2 seconds, the chevrons close in, the slash becomes a vertical caret, dims once and tilts back as the brackets open. Keep the existing pause, offscreen and reduced-motion behavior. The separate Code-Brackets.svg is available for reuse outside this component. No letter distortion. Keep the mask edges clean at all times. Preserve independent SVG IDs for multiple component instances.
- On hover or keyboard focus, tint the link orange and move the small arrow diagonally. Animate the up arrow exiting and returning inside its circle. Use a visible focus ring. Never move the actual hit target away from the pointer.
- Retain IntersectionObserver and document visibility handling to pause idle work offscreen. Use CSS transforms and opacity. No scrolling libraries or WebGL are needed. Under reduced motion, show each phrase once in a wrapping row, disable decorative motion and use instant return-to-top.

## 5. Responsive acceptance criteria

- Desktop — wide layout with the identity, Explore, Connect and back-to-top action aligned in one row. Keep the signature on one line. Use the site's real container rhythm. Keep the marquee full width and the action unobstructed.
- Tablet — at roughly 980px, put the identity and up arrow above two navigation groups. Give the arrow its own space. Keep generous text sizes and visible focus.
- Mobile — at 620px or below, place Explore and Connect side by side with one link per row in each. Stack the two name words and center the small animated code icon between them. Maintain 44px minimum targets, safe-area spacing and no sideways page overflow. Let long labels wrap and the copyright row reflow. No fixed viewport height.
- Inspect 320, 390, 620, 621, 768, 980, 981, 1024, 1440 and 1920px. Test dark and light modes, enlarged text, keyboard-only controls, hover, touch and reduced motion. Check the marquee seam after one whole cycle. Verify the footer on a homepage and an inner page. Test focus restoration, existing analytics behavior and absent profile data. Confirm only one back-to-top action is visible at a time.
- Run the repository's actual typecheck, lint, relevant tests and production build. Report edited files, preview route, checks performed and remaining issues. Distinguish local verification from external profile or analytics checks. The old screenshot's developer overlay and scrollbars are browser UI and should never be drawn into the footer.
