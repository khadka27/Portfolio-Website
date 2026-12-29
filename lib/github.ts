export interface GitHubUser {
  login: string
  id: number
  avatar_url: string
  html_url: string
  name: string | null
  company: string | null
  blog: string | null
  location: string | null
  email: string | null
  bio: string | null
  hireable?: boolean | null
  public_repos: number
  followers: number
  following: number
  created_at: string
}

export interface GitHubRepo {
  id: number
  name: string
  description: string
  html_url: string
  stargazers_count: number
  forks_count: number
  language: string
  homepage: string | null
  topics: string[]
}

export async function getGithubUserProfile(username: string): Promise<GitHubUser | null> {
  try {
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN
    if (!GITHUB_TOKEN) console.warn("GitHub API token (GITHUB_TOKEN) not found for user profile fetch.")

    const headers: HeadersInit = { Accept: "application/vnd.github.v3+json" }
    if (GITHUB_TOKEN) headers["Authorization"] = `token ${GITHUB_TOKEN}`

    const fetchProfile = async (token?: string) => {
      const requestHeaders = { ...headers }
      if (token) requestHeaders["Authorization"] = `token ${token}`

      const ctrl = new AbortController()
      const tid = setTimeout(() => ctrl.abort(), 4000)
      try {
        return await fetch(`https://api.github.com/users/${username}`, {
          headers: requestHeaders,
          next: { revalidate: 3600 },
          signal: ctrl.signal,
        })
      } finally {
        clearTimeout(tid)
      }
    }

    let res = await fetchProfile(GITHUB_TOKEN)

    if (res.status === 401 && GITHUB_TOKEN) {
      console.warn("GitHub token appears invalid (401). Retrying without token...")
      res = await fetchProfile(undefined)
    }

    const contentType = res.headers.get("content-type")
    if (!res.ok) {
      console.warn(
        `GitHub profile fetch returned ${res.status} ${res.statusText} for ${username}. Using local fallback.`,
      )
      return null
    }
    if (contentType && contentType.includes("application/json")) return res.json()
    else {
      console.warn(
        `Unexpected response type (${contentType}) from GitHub API for ${username}. Using local fallback.`,
      )
      return null
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    console.warn(`GitHub profile fetch unavailable for ${username} (${msg}). Using local fallback.`)
    return null
  }
}

export async function getGithubRepos(username = "khadka27", limit = 6): Promise<GitHubRepo[]> {
  try {
    const token = process.env.GITHUB_TOKEN
    const headers: Record<string, string> = {
      Accept: "application/vnd.github.v3+json",
    }
    if (token) headers["Authorization"] = `token ${token}`

    const ctrl = new AbortController()
    const tid = setTimeout(() => ctrl.abort(), 4000)
    try {
      const res = await fetch(
        `https://api.github.com/users/${username}/repos?sort=updated&direction=desc&per_page=${limit}`,
        { headers, next: { revalidate: 3600 }, signal: ctrl.signal },
      )
      if (!res.ok) return []
      const data = await res.json()
      if (!Array.isArray(data)) return []
      return data.map((r: any) => ({
        id: r.id,
        name: r.name,
        description: r.description || "",
        html_url: r.html_url,
        stargazers_count: r.stargazers_count || 0,
        forks_count: r.forks_count || 0,
        language: r.language || "",
        homepage: r.homepage || null,
        topics: Array.isArray(r.topics) ? r.topics : [],
      }))
    } finally {
      clearTimeout(tid)
    }
  } catch {
    return []
  }
}

export function pickFeaturedRepo(repos: GitHubRepo[]): GitHubRepo | null {
  if (!repos.length) return null
  return (
    repos.find((r) => r.homepage && r.description) ||
    repos.find((r) => r.description && r.description.length > 20) ||
    repos[0]
  )
}
