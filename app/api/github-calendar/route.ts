import { NextResponse } from "next/server";
import { GITHUB_LOGIN } from "@/lib/github-calendar-core";
import { getGitHubContributionCalendar } from "@/lib/github-calendar";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await getGitHubContributionCalendar(GITHUB_LOGIN);
  const status = result.ok || result.data ? 200 : 503;

  return NextResponse.json(result, {
    status,
    headers: {
      "Cache-Control": result.ok
        ? "public, s-maxage=3600, stale-while-revalidate=600"
        : "no-store",
    },
  });
}
