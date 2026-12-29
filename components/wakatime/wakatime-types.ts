export type WakaRange = "7d" | "30d";

export interface WakaLanguage {
  name: string;
  percent: number;
  total_seconds: number;
  color: string;
}

export interface WakaEditor {
  name: string;
  percent: number;
}

export interface WakaDailyPoint {
  date: string; // YYYY-MM-DD in reporting timezone
  total_seconds: number | null; // null = missing record, 0 = recorded zero activity
}

export interface WakaApiData {
  range: WakaRange;
  supported_ranges: WakaRange[];
  timezone: string;
  start_date: string | null;
  end_date: string | null;
  updated_at: string | null;
  total_seconds: number;
  total_seconds_last_7_days: number;
  daily_average: number;
  daily: WakaDailyPoint[];
  languages: WakaLanguage[];
  editors: WakaEditor[];
  streak_days: number | null;
  best_day_seconds: number;
  best_day: string;
  formatted: { total: string; daily: string };
  isMock: boolean;
  isPartial?: boolean;
}

/** Consistent preview-inspired color map keeping TypeScript and TSX distinct. */
export const CONSISTENT_LANG_COLORS: Record<string, string> = {
  TypeScript: "#ef7034",
  TSX: "#4488cc",
  CSS: "#8370cd",
  SCSS: "#b85ea0",
  JSON: "#29988a",
  Markdown: "#cc5770",
  JavaScript: "#d9a434",
  JSX: "#38a3b8",
  HTML: "#e06d44",
  Python: "#4b8bbe",
  Bash: "#4f9a65",
  SQL: "#6c7fd8",
  YAML: "#9a7bd0",
  Other: "#8b929f",
};

export function getLanguageColor(name: string, fallback?: string): string {
  return CONSISTENT_LANG_COLORS[name] || fallback || "#8b929f";
}

/**
 * Formats seconds by rounding to the nearest minute ONLY at display time.
 * Example: 198540 / 7 = 28362.86s → 473m → "7h 53m".
 */
export function splitHoursMinutes(seconds: number): { h: number; m: number } {
  const totalMinutes = Math.round(Math.max(0, seconds) / 60);
  return {
    h: Math.floor(totalMinutes / 60),
    m: totalMinutes % 60,
  };
}

export function formatClockSeconds(seconds: number): string {
  const { h, m } = splitHoursMinutes(seconds);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Formats YYYY-MM-DD cleanly without local browser TZ shifts. */
export function formatIsoDate(
  isoDate: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }
): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}
