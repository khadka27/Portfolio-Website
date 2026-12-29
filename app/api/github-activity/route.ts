import { NextResponse } from "next/server";

export interface GitHubActivityEvent {
  id: string;
  type: string;
  repo: string;
  message: string;
  branch: string;
  created_at: string;
  url: string | null;
  time: string;
}

function formatRelative(iso: string): string {
  const created = new Date(iso);
  if (Number.isNaN(created.getTime())) return "";
  const diff = Math.max(0, Date.now() - created.getTime());
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) return `${days}d ago`;
  if (hrs > 0) return `${hrs}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return "just now";
}

function eventUrl(e: any): string | null {
  const repoName: string = e?.repo?.name || "";
  if (!repoName) return null;
  const base = `https://github.com/${repoName}`;
  if (e.type === "PullRequestEvent" && e.payload?.pull_request?.html_url) {
    return e.payload.pull_request.html_url;
  }
  if (e.type === "ReleaseEvent" && e.payload?.release?.html_url) {
    return e.payload.release.html_url;
  }
  if (e.type === "PushEvent") {
    const branch = e.payload?.ref?.replace("refs/heads/", "");
    return branch ? `${base}/tree/${encodeURIComponent(branch)}` : base;
  }
  return base;
}

const ALLOWED_TYPES = new Set([
  "PushEvent",
  "CreateEvent",
  "PullRequestEvent",
  "ReleaseEvent",
  "WatchEvent",
  "ForkEvent",
]);

export async function GET() {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };
  if (token) headers.Authorization = `token ${token}`;

  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), 4500);

  try {
    const res = await fetch(
      "https://api.github.com/users/khadka27/events/public?per_page=30",
      {
        headers,
        next: { revalidate: 300 },
        signal: ctrl.signal,
      }
    );

    if (res.ok) {
      const rawEvents = await res.json();
      if (Array.isArray(rawEvents)) {
        const seen = new Set<string>();
        const mapped: GitHubActivityEvent[] = [];

        for (const e of rawEvents) {
          const eid = String(e?.id || "");
          if (!eid || seen.has(eid)) continue;
          if (!ALLOWED_TYPES.has(e?.type)) continue;
          seen.add(eid);

          let message = "";
          let branch = "";

          if (e.type === "PushEvent") {
            const commits = Array.isArray(e.payload?.commits) ? e.payload.commits : [];
            message = commits[0]?.message?.split("\n")[0] || "Pushed updates";
            branch = (e.payload?.ref || "").replace("refs/heads/", "");
          } else if (e.type === "CreateEvent") {
            const refType = e.payload?.ref_type || "branch";
            const ref = e.payload?.ref || "";
            message = ref ? `Created ${refType} ${ref}` : `Created ${refType}`;
            branch = refType === "branch" ? ref : "";
          } else if (e.type === "PullRequestEvent") {
            const pr = e.payload?.pull_request;
            const action =
              e.payload?.action === "closed" && pr?.merged
                ? "Merged"
                : e.payload?.action === "opened"
                ? "Opened"
                : "Updated";
            message = `${action} PR${pr?.title ? `: ${pr.title}` : ""}`;
            branch = pr?.head?.ref || "";
          } else if (e.type === "ReleaseEvent") {
            const rel = e.payload?.release;
            message = `Published release ${rel?.tag_name || rel?.name || ""}`.trim();
          } else if (e.type === "WatchEvent") {
            message = `Starred ${e.repo?.name || "repository"}`;
          } else if (e.type === "ForkEvent") {
            message = `Forked ${e.repo?.name || "repository"}`;
          }

          const createdAt: string = e.created_at || "";
          mapped.push({
            id: eid,
            type: e.type,
            repo: e.repo?.name || "",
            message,
            branch,
            created_at: createdAt,
            url: eventUrl(e),
            time: formatRelative(createdAt),
          });

          if (mapped.length >= 20) break;
        }

        return NextResponse.json({
          events: mapped,
          updated_at: new Date().toISOString(),
          isMock: false,
        });
      }
    }

    if (res.status === 403 || res.status === 429) {
      return NextResponse.json(
        { events: [], error: "rate_limited", isMock: false },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { events: [], error: "unavailable", isMock: false },
      { status: 503 }
    );
  } catch {
    return NextResponse.json(
      { events: [], error: "unavailable", isMock: false },
      { status: 503 }
    );
  } finally {
    clearTimeout(tid);
  }
}
