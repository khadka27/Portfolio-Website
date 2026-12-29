import { GITHUB_LOGIN } from "@/lib/github-calendar-core";
import { getGitHubContributionCalendar } from "@/lib/github-calendar";
import GitHubSkylineClient from "./github-skyline-client";

/**
 * Server Component boundary for the 3D Contribution Skyline section.
 * Fetches verified GitHub GraphQL calendar data strictly on the server so GITHUB_TOKEN
 * is never exposed to the browser, and renders real stats immediately before WebGL loads.
 */
export default async function GitHubSkyline() {
  const result = await getGitHubContributionCalendar(GITHUB_LOGIN);
  return <GitHubSkylineClient initialResult={result} />;
}
