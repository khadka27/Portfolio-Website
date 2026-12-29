"use client";

import { useEffect, useRef, useState } from "react";
import { useScroll, useTransform } from "framer-motion";
import type { GitHubRepo } from "@/lib/github";
import HeroIntro from "./hero-intro";
import PortraitArtwork from "./portrait-artwork";
import RidgeLine from "./ridge-line";
import FeaturedProjectPreview from "./featured-project-preview";

interface HeroShowcaseProps {
  isAvailable: boolean;
  locationLabel: string;
  featuredRepo: GitHubRepo | null;
}

export default function HeroShowcase({
  isAvailable,
  locationLabel,
  featuredRepo,
}: HeroShowcaseProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Native scroll-linked progress scoped to the featured project preview entrance
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ["start 0.95", "start 0.35"],
  });

  // 0 → 60%: draw Machapuchare ridgeline + lift portrait up to -20px
  const ridgeProgress = useTransform(scrollYProgress, [0, 0.6], [0, 1]);
  const portraitY = useTransform(scrollYProgress, [0, 0.6], [0, -20]);

  // 15 → 100%: settle featured preview frame flat from rotateX(6deg), scale(0.965), y(24px)
  const previewRotateX = useTransform(scrollYProgress, [0.15, 1], [6, 0]);
  const previewScale = useTransform(scrollYProgress, [0.15, 1], [0.965, 1]);
  const previewY = useTransform(scrollYProgress, [0.15, 1], [24, 0]);

  return (
    <>
      <section
        id="home"
        className="relative w-full"
      >
        <div className="page-shell pt-8 sm:pt-10 lg:pt-8 xl:pt-12 pb-2 lg:pb-0">
          {/* 12-column art-directed cover grid (6 copy / 6 portrait) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-10 xl:gap-14 lg:min-h-[520px] xl:min-h-[580px]">
            <div className="lg:col-span-6">
              <HeroIntro
                isAvailable={isAvailable}
                locationLabel={locationLabel}
              />
            </div>

            <div className="lg:col-span-6 lg:pl-2 xl:pl-6">
              <PortraitArtwork scrollY={portraitY} />
            </div>
          </div>

          {/* Signature Machapuchare ridgeline bridging portrait → featured project 01 */}
          <div className="mt-2 lg:-mt-4 xl:-mt-6">
            <RidgeLine progress={ridgeProgress} />
          </div>
        </div>
      </section>

      {/* Immediate first-scroll featured project preview peeking at bottom of 1440×900 */}
      <div ref={previewRef} className="page-shell">
        <FeaturedProjectPreview
          repo={featuredRepo}
          rotateX={previewRotateX}
          scale={previewScale}
          y={previewY}
          isDesktop={isDesktop}
        />
      </div>
    </>
  );
}
