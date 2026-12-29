"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

const TRAIL_PATH = "M4 48C17 57 61 58 61 34C61 15 33 32 54 46Q72 56 102 31";
const REST_X = 117;
const REST_Y = 25;

interface ContactPaperPlaneProps {
  /** Trigger flight 500ms after the section enters view. */
  revealed: boolean;
  className?: string;
}

/**
 * Small orange origami plane flying along a dashed loop above the form.
 * Uses a solid animated SVG mask for the dashed trail and gently banks along the curve tangent.
 */
export default function ContactPaperPlane({ revealed, className }: ContactPaperPlaneProps) {
  const uid = React.useId().replace(/:/g, "");
  const reduce = !!useReducedMotion();
  const pathRef = React.useRef<SVGPathElement>(null);
  const maskPathRef = React.useRef<SVGPathElement>(null);
  const planeRef = React.useRef<SVGGElement>(null);
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    const plane = planeRef.current;
    const maskPath = maskPathRef.current;
    const curve = pathRef.current;
    if (!plane || !maskPath || !curve) return;

    const totalLen = curve.getTotalLength();
    maskPath.style.strokeDasharray = `${totalLen}`;

    const setRest = () => {
      maskPath.style.strokeDashoffset = "0";
      plane.setAttribute("transform", `translate(${REST_X} ${REST_Y}) rotate(0)`);
      plane.style.opacity = "1";
    };

    if (reduce) {
      setRest();
      return;
    }

    if (!revealed) {
      maskPath.style.strokeDashoffset = `${totalLen}`;
      plane.style.opacity = "0";
      return;
    }

    if (startedRef.current) return;
    startedRef.current = true;

    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const duration = 1300;

    timer = setTimeout(() => {
      const start = performance.now();
      plane.style.opacity = "1";

      const tick = (now: number) => {
        const raw = Math.min(1, (now - start) / duration);
        // Smooth ease-out curve.
        const t = 1 - (1 - raw) ** 3;
        const dist = t * totalLen;
        const pt = curve.getPointAtLength(dist);
        const ahead = curve.getPointAtLength(Math.min(totalLen, dist + 2));
        const angle = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;

        // Blend smoothly from tangent orientation into final resting pose at (117, 25).
        const blend = raw > 0.8 ? (raw - 0.8) / 0.2 : 0;
        const x = pt.x + (REST_X - pt.x) * blend;
        const y = pt.y + (REST_Y - pt.y) * blend;
        const bank = Math.max(-28, Math.min(28, angle * 0.65)) * (1 - blend);

        maskPath.style.strokeDashoffset = `${totalLen * (1 - t)}`;
        plane.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${bank.toFixed(2)})`);

        if (raw < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          setRest();
        }
      };

      raf = requestAnimationFrame(tick);
    }, 500);

    return () => {
      if (timer) clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [revealed, reduce]);

  const maskId = `plane-mask-${uid}`;

  return (
    <svg
      viewBox="0 0 142 74"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <mask id={maskId}>
          <path
            ref={maskPathRef}
            d={TRAIL_PATH}
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </mask>
      </defs>

      {/* Hidden geometry sampler */}
      <path ref={pathRef} d={TRAIL_PATH} fill="none" stroke="none" />

      {/* Dashed trail revealed by solid animated mask */}
      <path
        d={TRAIL_PATH}
        fill="none"
        stroke="#FF9459"
        strokeWidth="1.6"
        strokeDasharray="3 5"
        strokeLinecap="round"
        mask={`url(#${maskId})`}
      />

      {/* Folded origami paper plane */}
      <g
        ref={planeRef}
        transform={`translate(${REST_X} ${REST_Y})`}
        style={{ opacity: reduce ? 1 : 0 }}
      >
        <path fill="var(--primary, #FF8C45)" d="M-17 -2L19 -16 7 18 -2 6 -9 12 -9 2Z" />
        <path fill="#FFD4A4" d="M-17 -2L19 -16 -9 2Z" />
        <path fill="#AF470E" d="M-9 2L19 -16 -4 5 -9 12Z" />
      </g>
    </svg>
  );
}
