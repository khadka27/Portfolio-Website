export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface ContributionDay {
  /** UTC ISO calendar date, YYYY-MM-DD */
  date: string;
  count: number;
  level: ContributionLevel;
}

export interface ContributionSummary {
  total: number;
  activeDays: number;
  totalDays: number;
  currentStreak: number;
  longestStreak: number;
  busiestDay: ContributionDay | null;
}

export interface UtcDateRange {
  /** Inclusive start date, YYYY-MM-DD (363 days before today) */
  fromDate: string;
  /** Inclusive end date, YYYY-MM-DD (today in UTC) */
  toDate: string;
  /** ISO datetime at UTC midnight for fromDate */
  fromIso: string;
  /** ISO datetime instant for GraphQL `to` */
  toIso: string;
  /** Expected 364 YYYY-MM-DD keys, ascending */
  expectedDates: string[];
}

export interface GitHubCalendarData {
  login: string;
  fromDate: string;
  toDate: string;
  fetchedAt: string;
  days: ContributionDay[];
  summary: ContributionSummary;
}

export type CalendarFailureReason =
  | "missing_token"
  | "auth_failed"
  | "http_error"
  | "graphql_error"
  | "invalid_payload"
  | "incomplete_data"
  | "network_error";

export type GitHubCalendarResult =
  | {
      ok: true;
      data: GitHubCalendarData;
      stale: false;
    }
  | {
      ok: false;
      reason: CalendarFailureReason;
      message: string;
      /** Verified previous snapshot if available; never fabricated. */
      data: GitHubCalendarData | null;
      stale: boolean;
    };

export const GITHUB_LOGIN = "khadka27";
export const CALENDAR_DAY_COUNT = 364;
export const CALENDAR_REVALIDATE_SECONDS = 3600;

export const PORTFOLIO_CALENDAR_QUERY = `query PortfolioCalendar($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}`;

const LEVEL_MAP: Record<string, ContributionLevel> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Format a UTC Date as YYYY-MM-DD. */
export function formatUtcDate(d: Date): string {
  const y = String(d.getUTCFullYear()).padStart(4, "0");
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Add whole UTC calendar days to a YYYY-MM-DD string. */
export function addUtcDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return formatUtcDate(dt);
}

/** Validate that a string is a real YYYY-MM-DD calendar date (e.g. rejects 2025-02-29). */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return formatUtcDate(dt) === value;
}

/**
 * Rolling 364 UTC calendar dates ending on `now`'s UTC date, inclusive.
 * Handles leap years and year boundaries purely in UTC.
 */
export function getRollingUtcRange(now: Date = new Date()): UtcDateRange {
  const toDate = formatUtcDate(now);
  const fromDate = addUtcDays(toDate, -(CALENDAR_DAY_COUNT - 1));
  const expectedDates: string[] = [];
  for (let i = 0; i < CALENDAR_DAY_COUNT; i++) {
    expectedDates.push(addUtcDays(fromDate, i));
  }
  return {
    fromDate,
    toDate,
    fromIso: `${fromDate}T00:00:00.000Z`,
    toIso: now.toISOString(),
    expectedDates,
  };
}

/**
 * Validate and normalize a raw GitHub GraphQL PortfolioCalendar response.
 * Throws a tagged Error with `.reason` when payload is invalid, incomplete, or has GraphQL errors.
 */
export class CalendarParseError extends Error {
  constructor(
    public readonly reason: CalendarFailureReason,
    message: string
  ) {
    super(message);
    this.name = "CalendarParseError";
  }
}

interface RawContributionDay {
  date?: unknown;
  contributionCount?: unknown;
  contributionLevel?: unknown;
}

interface RawGraphQLResponse {
  errors?: unknown;
  data?: {
    user?: {
      login?: unknown;
      contributionsCollection?: {
        contributionCalendar?: {
          weeks?: Array<{
            contributionDays?: RawContributionDay[];
          }>;
        };
      };
    } | null;
  } | null;
}

export function mapContributionCalendar(
  payload: unknown,
  expectedLogin: string,
  range: UtcDateRange,
  fetchedAt: string = range.toIso
): GitHubCalendarData {
  if (!payload || typeof payload !== "object") {
    throw new CalendarParseError("invalid_payload", "Empty or non-object GraphQL response.");
  }

  const body = payload as RawGraphQLResponse;

  // GraphQL can return HTTP 200 with an `errors` array.
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    throw new CalendarParseError("graphql_error", "GitHub GraphQL response included errors.");
  }

  const user = body.data?.user;
  if (!user || typeof user !== "object") {
    throw new CalendarParseError("invalid_payload", "GitHub user record was null or missing.");
  }

  if (
    typeof user.login !== "string" ||
    user.login.toLowerCase() !== expectedLogin.toLowerCase()
  ) {
    throw new CalendarParseError("invalid_payload", "Returned GitHub login did not match expected user.");
  }

  const weeks = user.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) {
    throw new CalendarParseError("invalid_payload", "Contribution calendar weeks missing.");
  }

  const byDate = new Map<string, ContributionDay>();

  for (const week of weeks) {
    const rawDays = week?.contributionDays;
    if (!Array.isArray(rawDays)) {
      throw new CalendarParseError("invalid_payload", "Malformed week entry in calendar.");
    }
    for (const raw of rawDays) {
      if (!isValidIsoDate(raw?.date)) {
        throw new CalendarParseError("invalid_payload", "Invalid calendar date value.");
      }
      // Filter calendar padding outside our rolling 364-day UTC range.
      if (raw.date < range.fromDate || raw.date > range.toDate) continue;

      const count = raw.contributionCount;
      if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
        throw new CalendarParseError("invalid_payload", `Invalid contribution count on ${raw.date}.`);
      }

      if (typeof raw.contributionLevel !== "string" || !(raw.contributionLevel in LEVEL_MAP)) {
        throw new CalendarParseError("invalid_payload", `Invalid contribution level on ${raw.date}.`);
      }
      const level = LEVEL_MAP[raw.contributionLevel];

      const existing = byDate.get(raw.date);
      if (existing) {
        if (existing.count !== count || existing.level !== level) {
          throw new CalendarParseError(
            "incomplete_data",
            `Conflicting duplicate entry for ${raw.date}.`
          );
        }
        continue;
      }

      byDate.set(raw.date, { date: raw.date, count, level });
    }
  }

  // Verify continuous coverage across every single expected UTC date (never fabricate quiet days).
  const days: ContributionDay[] = [];
  for (const date of range.expectedDates) {
    const day = byDate.get(date);
    if (!day) {
      throw new CalendarParseError("incomplete_data", `Missing calendar day ${date}.`);
    }
    days.push(day);
  }

  return {
    login: user.login,
    fromDate: range.fromDate,
    toDate: range.toDate,
    fetchedAt,
    days,
    summary: summariseContributions(days),
  };
}

/**
 * Compute all contribution stats strictly from the displayed ascending dates.
 * - Ties on busiestDay pick the most recent date.
 * - currentStreak starts today when active, or yesterday if today is still empty, bounded to range.
 */
export function summariseContributions(days: ContributionDay[]): ContributionSummary {
  let total = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;
  let prevActiveDate: string | null = null;
  let busiestDay: ContributionDay | null = null;

  for (const d of days) {
    total += d.count;
    if (d.count > 0) {
      activeDays++;
      if (prevActiveDate !== null && addUtcDays(prevActiveDate, 1) === d.date) {
        run++;
      } else {
        run = 1;
      }
      prevActiveDate = d.date;
      if (run > longestStreak) longestStreak = run;
      if (!busiestDay || d.count >= busiestDay.count) {
        busiestDay = d;
      }
    } else {
      run = 0;
      prevActiveDate = null;
    }
  }

  let currentStreak = 0;
  if (days.length > 0) {
    const lastIdx = days.length - 1;
    let idx = days[lastIdx].count > 0 ? lastIdx : lastIdx - 1;
    let expectedDate = idx >= 0 ? days[idx].date : "";
    while (idx >= 0 && days[idx].count > 0 && days[idx].date === expectedDate) {
      currentStreak++;
      expectedDate = addUtcDays(expectedDate, -1);
      idx--;
    }
  }

  return {
    total,
    activeDays,
    totalDays: days.length,
    currentStreak,
    longestStreak,
    busiestDay,
  };
}

/** Build a Sunday–Saturday calendar matrix without cropping partial first/last weeks. */
export function buildWeekColumns(days: ContributionDay[]): {
  offset: number;
  weeks: number;
  cells: Array<{ day: ContributionDay; index: number; week: number; weekday: number }>;
} {
  if (!days.length) return { offset: 0, weeks: 0, cells: [] };
  const [y, m, d] = days[0].date.split("-").map(Number);
  const offset = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const cells = days.map((day, index) => ({
    day,
    index,
    week: Math.floor((index + offset) / 7),
    weekday: (index + offset) % 7,
  }));
  const weeks = cells[cells.length - 1].week + 1;
  return { offset, weeks, cells };
}

/** Format a YYYY-MM-DD date in UTC as "Tue, 29 Dec 2026". */
const FULL_DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const SHORT_DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const RANGE_DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function parseUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatContributionDate(dateStr: string): string {
  return FULL_DATE_FMT.format(parseUtcDate(dateStr));
}

export function formatShortDate(dateStr: string): string {
  return SHORT_DATE_FMT.format(parseUtcDate(dateStr));
}

export function formatDateRange(fromDate: string, toDate: string): string {
  return `${RANGE_DATE_FMT.format(parseUtcDate(fromDate))} – ${RANGE_DATE_FMT.format(parseUtcDate(toDate))}`;
}

export function formatDayCount(count: number): string {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

export function formatContributionCount(count: number): string {
  return `${count} ${count === 1 ? "contribution" : "contributions"}`;
}
