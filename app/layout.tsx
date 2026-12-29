import type React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/motion-provider";
import { PlaygroundProvider } from "@/components/playground-provider";
import { PLAYGROUND_INIT_SCRIPT } from "@/lib/playground-settings";
import Header from "@/components/header";
import Footer from "@/components/footer";
import MobileBottomNav from "@/components/mobile-bottom-nav";
import { Toaster } from "@/components/ui/toaster";
import JsonLd from "@/components/json-ld";
import ScrollToTopButton from "@/components/scroll-to-top-button";
import SkipToContent from "@/components/skip-to-content";
import ScrollProgress from "@/components/scroll-progress";
import { getRootMetadata, getSiteJsonLdGraph } from "@/lib/site";
import dynamic from "next/dynamic";

// Dynamically import heavy offscreen UI overlays & widgets
const CommandMenu = dynamic(() => import("@/components/command-menu"));
const TerminalConsole = dynamic(() => import("@/components/terminal-console"));
const AchievementsTracker = dynamic(() => import("@/components/achievements-tracker"));
const ThemeConfigurator = dynamic(() => import("@/components/theme-configurator"));
const RetroArcade = dynamic(() => import("@/components/retro-arcade"));
const KonamiEasterEgg = dynamic(() => import("@/components/konami-easter-egg"));
const SpotifyWidget = dynamic(() => import("@/components/spotify-widget"));

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = getRootMetadata();

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F4" },
    { media: "(prefers-color-scheme: dark)", color: "#101113" },
  ],
};

const siteJsonLdGraph = getSiteJsonLdGraph();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Preserve intentional hash deep links while keeping reload tidy */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('scrollRestoration' in history && !window.location.hash) {
                history.scrollRestoration = 'manual';
              }
            `,
          }}
        />
        {/* Apply saved Dev Playground preferences before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: PLAYGROUND_INIT_SCRIPT,
          }}
        />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <MotionProvider>
            <PlaygroundProvider>
              <JsonLd data={siteJsonLdGraph} />
              <SkipToContent />
              <ScrollProgress />
              <div className="relative flex min-h-screen flex-col w-full">
                <Header />
                <div className="flex-1 pb-20 md:pb-0">{children}</div>
                <Footer />
              </div>
              <MobileBottomNav />
              <ScrollToTopButton />
              <CommandMenu />
              <Toaster />
              <TerminalConsole />
              <AchievementsTracker />
              <ThemeConfigurator />
              <RetroArcade />
              <KonamiEasterEgg />
              <SpotifyWidget />
            </PlaygroundProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
