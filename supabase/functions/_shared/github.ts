/**
 * Server-side GitHub repository validation for the submit-repository Edge Function.
 * Uses a server-only GitHub PAT (5,000 requests/hour) and never clones or executes code.
 */

export interface ParsedRepoUrl {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

export interface GitHubRepoMetadata {
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  defaultBranch: string;
  commitSha: string;
  commitMessage: string;
  commitAuthor: string;
  commitDate: string;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  htmlUrl: string;
}

export type GitHubErrorCode = 'not_found' | 'private' | 'empty' | 'rate_limited' | 'network' | 'unknown';

export type GitHubValidationResult =
  | { ok: true; data: GitHubRepoMetadata }
  | { ok: false; code: GitHubErrorCode; error: string; retryable: boolean };

const GITHUB_TIMEOUT_MS = 8_000;
const GITHUB_RETRY_DELAY_MS = 350;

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function githubFetchOnce(url: string, token: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'RepoTrack-Event-App',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    return await fetch(url, { signal: controller.signal, headers });
  } finally {
    clearTimeout(timer);
  }
}

/** One retry with a short backoff for network errors and transient 5xx responses. */
async function githubGet(url: string, token: string): Promise<Response> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await githubFetchOnce(url, token);
      if (response.status >= 500 && attempt === 0) {
        await sleep(GITHUB_RETRY_DELAY_MS);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await sleep(GITHUB_RETRY_DELAY_MS);
        continue;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('GitHub request failed');
}

function isRateLimited(response: Response): boolean {
  if (response.status === 429) return true;
  if (response.status !== 403) return false;
  const remaining = response.headers.get('x-ratelimit-remaining');
  return remaining === '0' || response.headers.has('retry-after');
}

const RATE_LIMITED_MESSAGE =
  'GitHub is receiving too many validation checks right now. Wait a few minutes and submit again.';

function failure(code: GitHubErrorCode, error: string, retryable: boolean): GitHubValidationResult {
  return { ok: false, code, error, retryable };
}

function isMetadata(value: unknown): value is GitHubRepoMetadata {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GitHubRepoMetadata>;
  return (
    typeof candidate.owner === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.fullName === 'string' &&
    typeof candidate.defaultBranch === 'string' &&
    typeof candidate.commitSha === 'string' &&
    typeof candidate.commitDate === 'string' &&
    typeof candidate.htmlUrl === 'string'
  );
}

export { isMetadata };

/**
 * Validates a public repository using the GitHub REST API with a server PAT.
 * Reads metadata and the latest commit only — never clones or executes code.
 */
export async function validateGitHubRepository(
  parsed: ParsedRepoUrl,
  token: string,
): Promise<GitHubValidationResult> {
  if (!token) {
    console.error('GITHUB_TOKEN is not set; GitHub validation cannot run.');
  }
  try {
    const repoUrl = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`;
    const repoResponse = await githubGet(repoUrl, token);

    if (repoResponse.status === 404) {
      return failure(
        'not_found',
        'We couldn’t find that public repository. Check the link and make sure the repository is public.',
        false,
      );
    }
    if (isRateLimited(repoResponse)) {
      return failure('rate_limited', RATE_LIMITED_MESSAGE, true);
    }
    if (repoResponse.status === 403) {
      return failure('unknown', 'GitHub refused the lookup (HTTP 403). Wait a moment and try again.', true);
    }
    if (!repoResponse.ok) {
      return failure(
        'unknown',
        `GitHub returned an unexpected response (HTTP ${repoResponse.status}). Try again shortly.`,
        repoResponse.status >= 500,
      );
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
      return failure(
        'private',
        'This repository is private. RepoTrack accepts public repositories only.',
        false,
      );
    }

    const owner = repo.owner?.login ?? parsed.owner;
    const name = repo.name ?? parsed.repo;
    const defaultBranch = repo.default_branch ?? 'main';

    const commitsUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`;
    const commitsResponse = await githubGet(commitsUrl, token);

    if (commitsResponse.status === 409) {
      return failure('empty', 'This repository is empty. Push your code to GitHub, then submit the link again.', false);
    }
    if (commitsResponse.status === 404) {
      return failure(
        'empty',
        'No commits were found on the default branch. Push your code to GitHub, then try again.',
        false,
      );
    }
    if (isRateLimited(commitsResponse)) {
      return failure('rate_limited', RATE_LIMITED_MESSAGE, true);
    }
    if (!commitsResponse.ok) {
      return failure(
        'unknown',
        `GitHub returned an unexpected response while reading commits (HTTP ${commitsResponse.status}).`,
        commitsResponse.status >= 500,
      );
    }

    const commits = (await commitsResponse.json()) as Array<{
      sha?: string;
      commit?: {
        message?: string;
        author?: { name?: string; date?: string };
        committer?: { name?: string; date?: string };
      };
    }>;

    const latest = Array.isArray(commits) ? commits[0] : undefined;
    if (!latest?.sha) {
      return failure('empty', 'This repository has no commits yet. Push your code first, then submit the link.', false);
    }

    const message = (latest.commit?.message ?? '').split('\n')[0]?.trim() || 'Initial commit';
    const author = latest.commit?.author?.name ?? latest.commit?.committer?.name ?? 'Unknown author';
    const commitDate =
      latest.commit?.author?.date ?? latest.commit?.committer?.date ?? new Date().toISOString();

    const data: GitHubRepoMetadata = {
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
    };
    return { ok: true, data };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return failure('network', 'GitHub took too long to respond. Check your connection and try again.', true);
    }
    console.error('GitHub validation request failed', error);
    return failure('network', 'Couldn’t reach GitHub from the server. Try again in a moment.', true);
  }
}
