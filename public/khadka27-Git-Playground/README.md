# Branch explorer for khadka27

Extract this folder and open **Open-me.html** in a modern browser. It runs offline. Click Play demo or select any commit, then try both merge buttons. Reset restores the sample history. The portfolio label, commit IDs, dates, and messages in the demo are illustrative.

## React integration

Copy GitPlayground.tsx and git-playground.css into the same component folder. The source uses React, TypeScript and react-icons/fi. If needed, run `pnpm add react-icons` or use your existing Feather equivalents.

```tsx
import GitPlayground from "./GitPlayground";

export default function PlaygroundSection() {
  return <GitPlayground id="git-playground" />;
}
```

Use your existing anchor as the id. If your framework restricts global stylesheet imports, move the CSS import to the app’s global stylesheet entry. The styles are scoped to .ak-git. Default dark mode switches to light under a .light ancestor. You can instead pass theme="light" or theme="dark". Add the third theme’s token values from your site as directed in the Antigravity prompt. The demo embeds DM Sans, DM Mono and Playfair Display Italic. The component uses your font variables or system fallbacks.

Use the included Markdown prompt for integration into the existing portfolio. See previews for motion and phone layouts. Third-party-notices.txt covers bundled libraries, icons and fonts.
