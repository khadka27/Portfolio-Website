import { unstable_cache } from "next/cache";
import {
  CALENDAR_REVALIDATE_SECONDS,
  CalendarParseError,
  GITHUB_LOGIN,
  PORTFOLIO_CALENDAR_QUERY,
  type CalendarFailureReason,
  type GitHubCalendarData,
  type GitHubCalendarResult,
  formatUtcDate,
  getRollingUtcRange,
  mapContributionCalendar,
} from "./github-calendar-core";

if (typeof window !== "undefined") {
  throw new Error("lib/github-calendar.ts is server-only and must not be imported in the browser.");
}

const REQUEST_TIMEOUT_MS = 5000;
const UNAVAILABLE_MESSAGE = "GitHub activity is temporarily unavailable.";

interface GlobalCacheState {
  snapshots: Map<string, GitHubCalendarData>;
  inflight: Map<string, Promise<GitHubCalendarResult>>;
}

const globalForCalendar = globalThis as unknown as {
  __portfolioGithubCalendar?: GlobalCacheState;
};

function getState(): GlobalCacheState {
  if (!globalForCalendar.__portfolioGithubCalendar) {
    globalForCalendar.__portfolioGithubCalendar = {
      snapshots: new Map(),
      inflight: new Map(),
    };
  }
  return globalForCalendar.__portfolioGithubCalendar;
}

/**
 * Raw authenticated POST to GitHub GraphQL API.
 * Throws CalendarParseError (or Error on timeout/network) when response cannot be verified.
 * Never logs or returns secrets.
 */
async function fetchGitHubCalendarOnce(
  login: string,
  token: string,
  now: Date = new Date()
): Promise<GitHubCalendarData> {
  const range = getRollingUtcRange(now);
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/vnd.github+json",
      },
      body: JSON.stringify({
        query: PORTFOLIO_CALENDAR_QUERY,
        variables: {
          login,
          from: range.fromIso,
          to: range.toIso,
        },
      }),
      // Caching is handled by unstable_cache keyed on (login, utcDate).
      cache: "no-store",
      signal: ctrl.signal,
    });

    if (res.status === 401 || res.status === 403) {
      throw new CalendarParseError("auth_failed", `GitHub authentication failed (${res.status}).`);
    }
    if (!res.ok) {
      throw new CalendarParseError("http_error", `GitHub GraphQL returned HTTP ${res.status}.`);
    }

    const json: unknown = await res.json();
    return mapContributionCalendar(json, login, range, new Date().toISOString());
  } finally {
    clearTimeout(tid);
  }
}

/**
 * Server-cached fetch (~1 hour per account & UTC date).
 * Timestamps are computed INSIDE the cached callback so changing request times never bust the cache.
 */
function createCachedFetcher(login: string, utcDateKey: string) {
  return unstable_cache(
    async (): Promise<GitHubCalendarData> => {
      const token = process.env.GITHUB_TOKEN?.trim();
      if (!token) {
        throw new CalendarParseError("missing_token", "GITHUB_TOKEN is not configured.");
      }
      // Compute `now` inside the cached function to avoid busting cache per request.
      return fetchGitHubCalendarOnce(login, token, new Date());
    },
    ["github-calendar", login.toLowerCase(), utcDateKey],
    {
      revalidate: CALENDAR_REVALIDATE_SECONDS,
      tags: [`github-calendar-${login.toLowerCase()}`],
    }
  );
}

/**
 * Retrieve verified rolling 364-day UTC contribution calendar for `khadka27`.
 * Deduplicates concurrent requests and falls back to the last verified snapshot (if any) on error.
 */
export async function getGitHubContributionCalendar(
  login: string = GITHUB_LOGIN
): Promise<GitHubCalendarResult> {
  const token = process.env.GITHUB_TOKEN?.trim();
  const state = getState();
  const cacheKey = `${login.toLowerCase()}:${formatUtcDate(new Date())}`;

  if (!token) {
    const previous = state.snapshots.get(login.toLowerCase()) ?? null;
    return {
      ok: false,
      reason: "missing_token",
      message: UNAVAILABLE_MESSAGE,
      data: previous,
      stale: Boolean(previous),
    };
  }

  const existing = state.inflight.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<GitHubCalendarResult> => {
    try {
      const utcDateKey = formatUtcDate(new Date());
      const data = await createCachedFetcher(login, utcDateKey)();
      state.snapshots.set(login.toLowerCase(), data);
      return { ok: true, data, stale: false };
    } catch (err) {
      const reason: CalendarFailureReason =
        err instanceof CalendarParseError ? err.reason : "network_error";
      const previous = state.snapshots.get(login.toLowerCase()) ?? null;
      return {
        ok: false,
        reason,
        message: UNAVAILABLE_MESSAGE,
        data: previous,
        stale: Boolean(previous),
      };
    } finally {
      state.inflight.delete(cacheKey);
    }
  })();

  state.inflight.set(cacheKey, task);
  return task;
}
