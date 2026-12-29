import { NextRequest, NextResponse } from "next/server";

const DEFAULT_TIMEZONE = "Asia/Kathmandu";
const FETCH_TIMEOUT_MS = 4500;

export type WakaRange = "7d" | "30d";

interface RawLanguage {
  name: string;
  percent: number;
  total_seconds: number;
  color?: string;
}

interface RawEditor {
  name: string;
  percent: number;
  total_seconds?: number;
}

interface DailyPoint {
  date: string;
  total_seconds: number | null;
}

// Preserved repository demo dataset (no invented daily curves or 30-day fixtures).
const MOCK_DATA = {
  total_seconds_last_7_days: 198540,
  daily_average: 198540 / 7,
  languages: [
    { name: "TypeScript", percent: 42.5, total_seconds: 84380, color: "#ef7034" },
    { name: "TSX", percent: 23.1, total_seconds: 45860, color: "#4488cc" },
    { name: "CSS", percent: 12.8, total_seconds: 25420, color: "#8370cd" },
    { name: "JSON", percent: 8.4, total_seconds: 16670, color: "#29988a" },
    { name: "Markdown", percent: 7.2, total_seconds: 14295, color: "#cc5770" },
    { name: "JavaScript", percent: 6.0, total_seconds: 11915, color: "#d9a434" },
  ],
  editors: [
    { name: "VS Code", percent: 97 },
    { name: "Vim", percent: 3 },
  ],
  streak_days: 365 as number | null,
  best_day_seconds: 52380,
  best_day: "2026-05-26",
};

const LANG_COLORS: Record<string, string> = {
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
};

function formatRoundedHours(seconds: number): string {
  const totalMinutes = Math.round(Math.max(0, seconds) / 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function getDateInTimezone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return utc.toISOString().slice(0, 10);
}

async function fetchWithTimeout(url: string, headers: Record<string, string>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
  } finally {
    clearTimeout(timer);
  }
}

function computeStreak(daily: DailyPoint[]): number | null {
  if (daily.length === 0) return null;
  let streak = 0;
  for (let i = daily.length - 1; i >= 0; i--) {
    const secs = daily[i].total_seconds;
    if (secs === null) {
      // Missing record ends known uninterrupted streak
      break;
    }
    if (secs > 0) {
      streak += 1;
    } else if (i < daily.length - 1) {
      // Zero on a prior completed day ends streak; zero today may simply be early in the day
      break;
    }
  }
  return streak;
}

export async function GET(request: NextRequest) {
  const rangeParam = request.nextUrl.searchParams.get("range");
  const range: WakaRange = rangeParam === "30d" ? "30d" : "7d";
  const daysCount = range === "30d" ? 30 : 7;
  const oauthToken = process.env.WAKATIME_ACCESS_TOKEN?.trim();
  const legacyKey = process.env.WAKATIME_API_KEY?.trim();
  const credential = oauthToken || legacyKey;

  if (credential) {
    // WakaTime requires OAuth Bearer tokens (waka_tok_...) for reading stats/summaries;
    // plugin API keys (waka_<uuid>) are restricted to editor heartbeats.
    const useBearer = Boolean(oauthToken) || credential.startsWith("waka_tok_");
    const authHeader: Record<string, string> = {
      Authorization: useBearer
        ? `Bearer ${credential}`
        : `Basic ${Buffer.from(`${credential}:`).toString("base64")}`,
    };
    const endDate = getDateInTimezone(new Date(), DEFAULT_TIMEZONE);
    const startDate = shiftIsoDate(endDate, -(daysCount - 1));
    let authRejected = false;

    // 1. Prefer summaries endpoint for exact daily time-series in Asia/Kathmandu
    try {
      const summariesUrl = `https://wakatime.com/api/v1/users/current/summaries?start=${startDate}&end=${endDate}&timezone=${encodeURIComponent(DEFAULT_TIMEZONE)}`;
      const res = await fetchWithTimeout(summariesUrl, authHeader);

      if (res.status === 401 || res.status === 403) {
        authRejected = true;
      } else if (res.ok) {
        const json = await res.json();
        const rows: any[] = Array.isArray(json?.data) ? json.data : [];

        if (rows.length > 0) {
          const langTotals = new Map<string, number>();
          const editorTotals = new Map<string, number>();
          const byDate = new Map<string, number>();
          let totalSeconds = 0;
          let bestDay = "";
          let bestDaySeconds = 0;

          for (const row of rows) {
            const dateStr: string | undefined = row?.range?.date;
            const secs = Number(row?.grand_total?.total_seconds);
            if (dateStr && Number.isFinite(secs)) {
              byDate.set(dateStr, secs);
              totalSeconds += secs;
              if (secs > bestDaySeconds) {
                bestDaySeconds = secs;
                bestDay = dateStr;
              }
            }

            if (Array.isArray(row?.languages)) {
              for (const l of row.languages) {
                const name = typeof l?.name === "string" ? l.name : null;
                const ls = Number(l?.total_seconds);
                if (name && Number.isFinite(ls) && ls > 0) {
                  langTotals.set(name, (langTotals.get(name) || 0) + ls);
                }
              }
            }

            if (Array.isArray(row?.editors)) {
              for (const e of row.editors) {
                const name = typeof e?.name === "string" ? e.name : null;
                const es = Number(e?.total_seconds);
                if (name && Number.isFinite(es) && es > 0) {
                  editorTotals.set(name, (editorTotals.get(name) || 0) + es);
                }
              }
            }
          }

          // Preserve null for missing records vs 0 for recorded zero days
          const daily: DailyPoint[] = Array.from({ length: daysCount }, (_, i) => {
            const d = shiftIsoDate(startDate, i);
            return {
              date: d,
              total_seconds: byDate.has(d) ? byDate.get(d)! : null,
            };
          });

          const recordedDays = daily.filter((d) => d.total_seconds !== null).length;
          const denominator = recordedDays === daysCount ? daysCount : Math.max(1, recordedDays);
          const dailyAverage = totalSeconds / denominator;

          const langSum = Array.from(langTotals.values()).reduce((a, b) => a + b, 0);
          const languages = Array.from(langTotals.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([name, secs]) => ({
              name,
              total_seconds: secs,
              percent: langSum > 0 ? Number(((secs / langSum) * 100).toFixed(1)) : 0,
              color: LANG_COLORS[name] || "#8b929f",
            }));

          const edSum = Array.from(editorTotals.values()).reduce((a, b) => a + b, 0);
          const editors = Array.from(editorTotals.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([name, secs]) => ({
              name,
              percent: edSum > 0 ? Math.round((secs / edSum) * 100) : 0,
            }));

          const tz: string = json?.data?.[0]?.range?.timezone || DEFAULT_TIMEZONE;

          return NextResponse.json({
            range,
            supported_ranges: ["7d", "30d"] as WakaRange[],
            timezone: tz,
            start_date: startDate,
            end_date: endDate,
            updated_at: new Date().toISOString(),
            total_seconds: totalSeconds,
            total_seconds_last_7_days: totalSeconds,
            daily_average: dailyAverage,
            daily,
            languages,
            editors,
            streak_days: computeStreak(daily),
            best_day_seconds: bestDaySeconds,
            best_day: bestDay,
            formatted: {
              total: formatRoundedHours(totalSeconds),
              daily: formatRoundedHours(dailyAverage),
            },
            isMock: false,
            isPartial: recordedDays < daysCount,
          });
        }
      }
    } catch {
      // Fall through to stats endpoint
    }

    // 2. Fallback to WakaTime aggregate stats endpoint (omits daily line honestly)
    if (!authRejected) {
      try {
        const statsSlug = range === "30d" ? "last_30_days" : "last_7_days";
        const res = await fetchWithTimeout(
          `https://wakatime.com/api/v1/users/current/stats/${statsSlug}`,
          authHeader
        );
        if (res.status === 401 || res.status === 403) {
          authRejected = true;
        } else if (res.ok) {
          const data = await res.json();
          const stats = data?.data;
          if (stats) {
            const totalSeconds = Number(stats.total_seconds || 0);
            const dailyAverage = Number(
              stats.daily_average != null ? stats.daily_average : totalSeconds / daysCount
            );
            const rawLangs: RawLanguage[] = Array.isArray(stats.languages) ? stats.languages : [];
            const rawEditors: RawEditor[] = Array.isArray(stats.editors) ? stats.editors : [];

            return NextResponse.json({
              range,
              supported_ranges: ["7d", "30d"] as WakaRange[],
              timezone: stats.timezone || DEFAULT_TIMEZONE,
              start_date: stats.start ? String(stats.start).slice(0, 10) : null,
              end_date: stats.end ? String(stats.end).slice(0, 10) : null,
              updated_at: new Date().toISOString(),
              total_seconds: totalSeconds,
              total_seconds_last_7_days: totalSeconds,
              daily_average: dailyAverage,
              daily: [] as DailyPoint[],
              languages: rawLangs.map((l) => ({
                name: l.name,
                percent: Number(l.percent || 0),
                total_seconds: Number(l.total_seconds || 0),
                color: l.color || LANG_COLORS[l.name] || "#8b929f",
              })),
              editors: rawEditors.slice(0, 3).map((e) => ({
                name: e.name,
                percent: Math.round(Number(e.percent || 0)),
              })),
              streak_days: null,
              best_day_seconds: Number(stats.best_day?.total_seconds || 0),
              best_day: stats.best_day?.date || "",
              formatted: {
                total: formatRoundedHours(totalSeconds),
                daily: formatRoundedHours(dailyAverage),
              },
              isMock: false,
              isPartial: false,
            });
          }
        }
      } catch {
        // Fall through to unavailable response below
      }
    }

    if (authRejected) {
      console.warn(
        "[wakatime] Request rejected (401/403). Use a Personal OAuth Token (WAKATIME_ACCESS_TOKEN) from https://wakatime.com/oauth instead of a plugin API key."
      );
    }

    // Live credential configured but WakaTime failed or rejected the request → return unavailable instead of silent demo data
    return NextResponse.json(
      { error: "unavailable", supported_ranges: ["7d", "30d"] },
      { status: 503 }
    );
  }

  // Demo mode when no server API key is configured:
  // Preserves ONLY the repository's existing 7-day summary sample (no fabricated daily line or 30d data).
  return NextResponse.json({
    ...MOCK_DATA,
    range: "7d" as WakaRange,
    supported_ranges: ["7d"] as WakaRange[],
    timezone: DEFAULT_TIMEZONE,
    start_date: null,
    end_date: null,
    updated_at: null,
    total_seconds: MOCK_DATA.total_seconds_last_7_days,
    daily: [] as DailyPoint[],
    formatted: {
      total: formatRoundedHours(MOCK_DATA.total_seconds_last_7_days),
      daily: formatRoundedHours(MOCK_DATA.daily_average),
    },
    isMock: true,
    isPartial: false,
  });
}
