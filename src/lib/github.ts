import type { GitHubRepoMetadata } from '../types';

export interface ParsedRepoUrl {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

export type GitHubErrorCode =
  | 'not_found'
  | 'private'
  | 'empty'
  | 'rate_limited'
  | 'network'
  | 'unknown';

export type GitHubValidationResult =
  | { ok: true; data: GitHubRepoMetadata }
  | { ok: false; code: GitHubErrorCode; error: string };

/**
 * Accepts a public GitHub repository link, with or without the protocol,
 * an optional `.git` suffix, trailing slash, or query string.
 */
export function parseGitHubRepoUrl(input: string): ParsedRepoUrl | null {
  let raw = input.trim();
  if (!raw) return null;

  raw = raw.replace(/^git\+/i, '');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') return null;

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 2) return null;

  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');

  // GitHub usernames: alphanumeric or single hyphens, no leading/trailing hyphen.
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner)) return null;
  // Repository names allow letters, numbers, dot, underscore and hyphen.
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo)) return null;
  if (repo === '.' || repo === '..') return null;

  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}

async function githubFetch(url: string, signal: AbortSignal): Promise<Response> {
  return fetch(url, {
    signal,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
}

function rateLimitMessage(response: Response): string {
  const reset = Number(response.headers.get('x-ratelimit-reset'));
  if (Number.isFinite(reset) && reset > 0) {
    const minutes = Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60_000));
    return `GitHub's public API limit was reached from this network. Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;
  }
  return "GitHub's public API limit was reached from this network. Wait a few minutes and try again.";
}

/**
 * Validates a public repository using the unauthenticated GitHub REST API.
 * Reads metadata and the latest commit only — never clones or executes code.
 */
export async function validateGitHubRepository(
  parsed: ParsedRepoUrl,
): Promise<GitHubValidationResult> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15_000);

  try {
    const repoUrl = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
    const repoResponse = await githubFetch(repoUrl, controller.signal);

    if (repoResponse.status === 404) {
      return {
        ok: false,
        code: 'not_found',
        error:
          "We couldn't find that public repository. Check the link and make sure the repository is public.",
      };
    }

    const remaining = repoResponse.headers.get('x-ratelimit-remaining');
    if (
      (repoResponse.status === 403 || repoResponse.status === 429) &&
      (remaining === '0' || repoResponse.status === 429)
    ) {
      return { ok: false, code: 'rate_limited', error: rateLimitMessage(repoResponse) };
    }

    if (repoResponse.status === 403) {
      return {
        ok: false,
        code: 'unknown',
        error: 'GitHub refused the lookup (HTTP 403). Wait a moment and try again.',
      };
    }

    if (!repoResponse.ok) {
      return {
        ok: false,
        code: 'unknown',
        error: `GitHub returned an unexpected response (HTTP ${repoResponse.status}). Try again shortly.`,
      };
    }

    const repo = (await repoResponse.json()) as {
      name?: string;
      full_name?: string;
      private?: boolean;
      description?: string | null;
      default_branch?: string;
      language?: string | null;
      stargazers_count?: number;
      forks_count?: number;
      open_issues_count?: number;
      html_url?: string;
      owner?: { login?: string };
    };

    if (repo.private) {
      return {
        ok: false,
        code: 'private',
        error:
          'This repository is private. RepoTrack currently accepts public repositories only.',
      };
    }

    const owner = repo.owner?.login ?? parsed.owner;
    const name = repo.name ?? parsed.repo;
    const defaultBranch = repo.default_branch ?? 'main';

    const commitsUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`;
    const commitsResponse = await githubFetch(commitsUrl, controller.signal);

    if (commitsResponse.status === 409) {
      return {
        ok: false,
        code: 'empty',
        error: 'This repository is empty. Push your code to GitHub, then submit the link again.',
      };
    }

    if (commitsResponse.status === 404) {
      return {
        ok: false,
        code: 'empty',
        error:
          'No commits were found on the default branch. Push your code to GitHub, then try again.',
      };
    }

    if (commitsResponse.status === 403 || commitsResponse.status === 429) {
      return { ok: false, code: 'rate_limited', error: rateLimitMessage(commitsResponse) };
    }

    if (!commitsResponse.ok) {
      return {
        ok: false,
        code: 'unknown',
        error: `GitHub returned an unexpected response while reading commits (HTTP ${commitsResponse.status}).`,
      };
    }

    const commits = (await commitsResponse.json()) as Array<{
      sha?: string;
      html_url?: string;
      commit?: {
        message?: string;
        author?: { name?: string; date?: string };
        committer?: { name?: string; date?: string };
      };
    }>;

    const latest = Array.isArray(commits) ? commits[0] : undefined;
    if (!latest?.sha) {
      return {
        ok: false,
        code: 'empty',
        error: 'This repository has no commits yet. Push your code first, then submit the link.',
      };
    }

    const message = (latest.commit?.message ?? '').split('\n')[0]?.trim() || 'Initial commit';
    const author = latest.commit?.author?.name ?? latest.commit?.committer?.name ?? 'Unknown author';
    const commitDate =
      latest.commit?.author?.date ??
      latest.commit?.committer?.date ??
      new Date().toISOString();

    return {
      ok: true,
      data: {
        owner,
        name,
        fullName: repo.full_name ?? `${owner}/${name}`,
        description: repo.description?.trim() || null,
        defaultBranch,
        commitSha: latest.sha,
        commitMessage: message,
        commitAuthor: author,
        commitDate,
        language: repo.language ?? null,
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        openIssues: repo.open_issues_count ?? 0,
        htmlUrl: repo.html_url ?? parsed.canonicalUrl,
      },
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        ok: false,
        code: 'network',
        error: 'GitHub took too long to respond. Check your connection and try again.',
      };
    }
    return {
      ok: false,
      code: 'network',
      error: "Couldn't reach GitHub from this browser. Check your connection and try again.",
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
