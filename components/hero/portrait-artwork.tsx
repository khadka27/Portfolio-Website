"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

interface PortraitArtworkProps {
  scrollY: MotionValue<number>;
}

export default function PortraitArtwork({ scrollY }: PortraitArtworkProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [canTilt, setCanTilt] = useState(false);

  // Fine pointer only — never tilt on touch devices or reduced motion
  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) {
      setCanTilt(false);
      return;
    }
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanTilt(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [reducedMotion]);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 180, damping: 24, mass: 0.6 });
  const springY = useSpring(rawY, { stiffness: 180, damping: 24, mass: 0.6 });

  const rotateX = useTransform(springY, [-0.5, 0.5], [3, -3]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-3, 3]);
  const depthX = useTransform(springX, [-0.5, 0.5], [-6, 6]);
  const depthY = useTransform(springY, [-0.5, 0.5], [-6, 6]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt || e.pointerType !== "mouse") return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set(Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5)));
    rawY.set(Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5)));
  };

  const resetTilt = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div className="relative flex w-full justify-center lg:justify-end">
      {/* Wrapper 1: Scroll-linked vertical lift (up to -20px) */}
      <motion.div
        style={{ y: reducedMotion ? 0 : scrollY }}
        className="relative w-full max-w-[320px] sm:max-w-[360px] lg:max-w-[430px] xl:max-w-[465px]"
      >
        {/* Background decorative contour echoes + copper arc (outside silhouette) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 500 620"
          fill="none"
          className="pointer-events-none absolute -inset-x-[10%] -inset-y-[6%] w-[120%] h-[112%] overflow-visible"
        >
          {/* Three faint Machapuchare-inspired contour echoes behind the portrait */}
          <path
            d="M-30 390 C 45 340, 95 255, 148 210 L 182 248 C 215 215, 255 155, 292 128 C 325 162, 360 225, 420 295 C 455 335, 495 360, 535 375"
            stroke="var(--arc-echo)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M-15 430 C 55 385, 110 300, 162 252 L 195 288 C 228 258, 268 198, 305 170 C 338 205, 376 266, 432 332 C 468 370, 502 392, 535 408"
            stroke="var(--arc-echo)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M0 472 C 70 428, 125 348, 176 300 L 208 332 C 242 302, 282 244, 318 218 C 350 250, 390 310, 444 374 C 478 412, 510 434, 535 446"
            stroke="var(--arc-echo)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Wrapper 2: Fine-pointer subtle 3D tilt (max ±3deg, ±6px depth) */}
        <div
          ref={containerRef}
          onPointerMove={onPointerMove}
          onPointerLeave={resetTilt}
          onBlur={resetTilt}
          style={{ perspective: 1100 }}
          className="relative"
        >
          <motion.div
            style={
              canTilt
                ? { rotateX, rotateY, x: depthX, y: depthY }
                : undefined
            }
            className="relative"
          >
            {/* Wrapper 3: Bottom-mask entrance reveal */}
            <div className="hero-anim-portrait relative aspect-[4/5] w-full">
              {/*
                Genuine 1080×1080 transparent cutout of Abishek Khadka.
                Hair extends cleanly above the muted copper disc & contour echoes
                in both dark and light modes, with a soft bottom fade mask.
              */}
              <div className="absolute inset-x-0 bottom-0 flex h-[96%] items-end justify-center">
                <div className="relative aspect-square w-[110%] max-w-none sm:w-[106%]">
                  <Image
                    src="/portrait.png"
                    alt="Monochrome portrait of Abishek Khadka looking upward and slightly to the right"
                    fill
                    priority
                    sizes="(max-width: 640px) 360px, (max-width: 1024px) 420px, 540px"
                    className="portrait-image-blend object-contain object-bottom select-none"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
