"use client";

import * as React from "react";
import {
  type ContributionDay,
  buildWeekColumns,
  formatContributionCount,
  formatContributionDate,
} from "@/lib/github-calendar-core";
import { cn } from "@/lib/utils";
import { CONTRIBUTION_WORLD_META, type ContributionVariant } from "@/lib/contribution-world-meta";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface ContributionCalendar2DProps {
  days: ContributionDay[];
  variant: ContributionVariant;
  selectedIndex: number | null;
  onSelectIndex: (index: number | null) => void;
  className?: string;
}

/**
 * Accessible 2D calendar fallback (and keyboard-friendly date matrix) driven by the exact
 * same verified GitHub days and world color ramps.
 */
export default function ContributionCalendar2D({
  days,
  variant,
  selectedIndex,
  onSelectIndex,
  className,
}: ContributionCalendar2DProps) {
  const { weeks, cells } = React.useMemo(() => buildWeekColumns(days), [days]);
  const meta = CONTRIBUTION_WORLD_META[variant];

  const columns = React.useMemo(() => {
    const cols: Array<Array<{ day: ContributionDay; index: number; weekday: number } | null>> =
      Array.from({ length: weeks }, () => Array(7).fill(null));
    for (const c of cells) {
      cols[c.week][c.weekday] = { day: c.day, index: c.index, weekday: c.weekday };
    }
    return cols;
  }, [cells, weeks]);

  const monthLabels = React.useMemo(() => {
    const labels: Array<{ week: number; text: string }> = [];
    for (let w = 0; w < columns.length; w++) {
      const first = columns[w].find((entry) => entry !== null);
      if (!first) continue;
      const m = MONTHS[Number(first.day.date.slice(5, 7)) - 1];
      if (!labels.length || labels[labels.length - 1].text !== m) {
        if (!labels.length || w - labels[labels.length - 1].week >= 3) {
          labels.push({ week: w, text: m });
        }
      }
    }
    return labels;
  }, [columns]);

  return (
    <div
      className={cn("w-full overflow-x-auto pb-2 pt-1", className)}
      role="region"
      aria-label="Contribution calendar grid"
    >
      <div className="inline-block min-w-full px-4 sm:px-5">
        {/* Month headers */}
        <div
          className="mb-1.5 grid gap-[3px] pl-8 text-[10px] font-mono uppercase tracking-wider"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, weeks)}, minmax(10px, 1fr))`,
            color: meta.mutedText,
          }}
          aria-hidden="true"
        >
          {Array.from({ length: weeks }, (_, w) => {
            const label = monthLabels.find((m) => m.week === w);
            return (
              <span key={w} className="overflow-visible whitespace-nowrap">
                {label ? label.text : ""}
              </span>
            );
          })}
        </div>

        {/* Rows grouped with weekday labels */}
        <div className="flex gap-2">
          <div
            className="grid shrink-0 grid-rows-7 gap-[3px] text-[10px] font-mono leading-none"
            style={{ color: meta.mutedText }}
            aria-hidden="true"
          >
            {WEEKDAYS.map((wd, idx) => (
              <span key={wd} className="flex h-3 items-center">
                {idx === 1 || idx === 3 || idx === 5 ? wd : ""}
              </span>
            ))}
          </div>

          <div
            className="grid flex-1 gap-[3px]"
            style={{
              gridTemplateColumns: `repeat(${Math.max(1, weeks)}, minmax(10px, 1fr))`,
            }}
          >
            {columns.map((col, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                {col.map((entry, wdIdx) => {
                  if (!entry) {
                    return <span key={wdIdx} className="h-3 w-full" aria-hidden="true" />;
                  }
                  const isSelected = selectedIndex === entry.index;
                  const swatch = meta.swatches[entry.day.level];
                  const label = `${formatContributionDate(entry.day.date)} · ${formatContributionCount(entry.day.count)}`;
                  return (
                    <button
                      key={entry.day.date}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-pressed={isSelected}
                      onClick={() => onSelectIndex(isSelected ? null : entry.index)}
                      className={cn(
                        "h-3 w-full min-w-[10px] rounded-[2px] border border-black/15 outline-none transition-transform focus-visible:z-10 focus-visible:scale-125 focus-visible:ring-2 focus-visible:ring-ring",
                        isSelected && "z-10 scale-125 ring-2 ring-ring"
                      )}
                      style={{ backgroundColor: swatch }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
