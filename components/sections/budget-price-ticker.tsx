"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { formatUSDRange } from "@/lib/budget-calculator";

interface BudgetPriceTickerProps {
  low: number;
  high: number;
  hasSelection: boolean;
  className?: string;
}

/**
 * Smooth 320ms cubic-out currency range ticker.
 * Keeps animated display values strictly separate from real calculated totals,
 * cancels superseded RAF loops on rapid slider input, and respects reduced motion.
 */
export default function BudgetPriceTicker({
  low,
  high,
  hasSelection,
  className,
}: BudgetPriceTickerProps) {
  const reduce = !!useReducedMotion();
  const [displayed, setDisplayed] = React.useState<[number, number]>([low, high]);
  const lastRef = React.useRef<[number, number]>([low, high]);
  const rafRef = React.useRef<number>(0);

  React.useEffect(() => {
    cancelAnimationFrame(rafRef.current);

    if (!hasSelection) {
      lastRef.current = [0, 0];
      setDisplayed([0, 0]);
      return;
    }

    const from = lastRef.current;
    const to: [number, number] = [low, high];

    if (
      reduce ||
      from[0] === 0 ||
      (from[0] === to[0] && from[1] === to[1])
    ) {
      lastRef.current = to;
      setDisplayed(to);
      return;
    }

    const start = performance.now();
    const duration = 320;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next: [number, number] = [
        Math.round(from[0] + (to[0] - from[0]) * eased),
        Math.round(from[1] + (to[1] - from[1]) * eased),
      ];
      lastRef.current = next;
      setDisplayed(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [low, high, hasSelection, reduce]);

  if (!hasSelection) {
    return (
      <div className={className} aria-label="Pick a project type to see an estimate">
        Pick a project type
      </div>
    );
  }

  return (
    <div className={className} aria-label={`${formatUSDRange(low, high)} USD`}>
      <span aria-hidden="true">{formatUSDRange(displayed[0], displayed[1])}</span>
      <span className="sr-only">{formatUSDRange(low, high)}</span>
    </div>
  );
}
