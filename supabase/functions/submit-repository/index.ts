import {
  HttpError,
  authenticate,
  errorResponse,
  handleOptions,
  isUuid,
  jsonResponse,
  readJsonBody,
  requirePost,
  toHttpError,
} from '../_shared/http.ts';
import {
  isMetadata,
  parseGitHubRepoUrl,
  validateGitHubRepository,
  type GitHubRepoMetadata,
} from '../_shared/github.ts';

const MAX_KEY_LOGS = Number.POSITIVE_INFINITY;
const MAX_KEY_LOG_BYTES = 131_072;
const CACHE_TTL_MS = 10 * 60 * 1000;
const utf8 = new TextEncoder();

interface NewLogInput {
  name?: unknown;
  content?: unknown;
}

interface SubmitBody {
  studentId?: unknown;
  rawUrl?: unknown;
  keepLogIds?: unknown;
  newLogs?: unknown;
}

interface StudentRow {
  id: string;
  name: string;
  team_id: string;
  role: string;
  github_username: string;
  user_id: string | null;
}

interface SubmissionRow {
  id: string;
  status: string;
  locked: boolean;
}

interface UploadedLog {
  name: string;
  size: number;
  path: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    requirePost(req);
    const ctx = await authenticate(req);
    const body = await readJsonBody<SubmitBody>(req);

    // Per-student rate limit: at most 5 attempts per rolling minute.
    const { data: allowed, error: attemptError } = await ctx.client.rpc('app_take_submit_attempt');
    if (attemptError) throw toHttpError(attemptError);
    if (allowed !== true) {
      throw new HttpError(429, 'Too many submission attempts. Wait a minute, then try again.');
    }

    const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
    if (!studentId) throw new HttpError(400, 'Student record is missing. Refresh the page and try again.');

    const { data: studentData, error: studentError } = await ctx.service
      .from('students')
      .select('id, name, team_id, role, github_username, user_id')
      .eq('id', studentId)
      .maybeSingle();
    if (studentError) throw toHttpError(studentError);
    const student = studentData as StudentRow | null;
    if (!student || student.user_id !== ctx.user.id) {
      throw new HttpError(403, 'You can only submit a repository for your own student account.');
    }

    const { data: teamData, error: teamError } = await ctx.service
      .from('teams')
      .select('id, team_code')
      .eq('id', student.team_id)
      .maybeSingle();
    if (teamError) throw toHttpError(teamError);
    const team = teamData as { id: string; team_code: string } | null;
    if (!team) throw new HttpError(404, 'Team not found.');

    const { data: existingData, error: existingError } = await ctx.service
      .from('submissions')
      .select('id, status, locked')
      .eq('student_id', studentId)
      .maybeSingle();
    if (existingError) throw toHttpError(existingError);
    const existing = existingData as SubmissionRow | null;
    if (existing?.status === 'verified') {
      throw new HttpError(
        400,
        'Your repository is already verified. Ask an organizer to reopen it if something needs to change.',
      );
    }
    if (existing?.locked) {
      throw new HttpError(
        400,
        'Your submission is locked by the event team. Ask an organizer to unlock it before resubmitting.',
      );
    }

    // ---- Validate the key-log selection and files --------------------------------
    if (body.keepLogIds !== undefined && !Array.isArray(body.keepLogIds)) {
      throw new HttpError(400, 'Invalid key log selection.');
    }
    const rawKeepIds = (body.keepLogIds ?? []) as unknown[];
    if (rawKeepIds.length > MAX_KEY_LOGS) {
      throw new HttpError(400, `You can attach up to ${MAX_KEY_LOGS} key log files per submission.`);
    }
    const keepLogIds: string[] = [];
    for (const value of rawKeepIds) {
      if (typeof value !== 'string' || !isUuid(value)) {
        throw new HttpError(400, 'Invalid key log selection.');
      }
      if (keepLogIds.includes(value)) throw new HttpError(400, 'Invalid key log selection.');
      keepLogIds.push(value);
    }

    if (body.newLogs !== undefined && !Array.isArray(body.newLogs)) {
      throw new HttpError(400, 'Invalid key log upload.');
    }
    const rawNewLogs = (body.newLogs ?? []) as NewLogInput[];
    if (keepLogIds.length + rawNewLogs.length > MAX_KEY_LOGS) {
      throw new HttpError(400, `You can attach up to ${MAX_KEY_LOGS} key log files per submission.`);
    }
    const newLogs: Array<{ name: string; content: string; size: number }> = [];
    for (const item of rawNewLogs) {
      if (!item || typeof item !== 'object' || typeof item.name !== 'string' || typeof item.content !== 'string') {
        throw new HttpError(400, 'Invalid key log upload.');
      }
      const name = item.name.trim().replace(/\s+/g, ' ');
      if (!name || name.length > 200 || !name.toLowerCase().endsWith('.log')) {
        throw new HttpError(400, 'Only .log files are accepted as key logs.');
      }
      if (item.content.includes('\u0000')) {
        throw new HttpError(400, 'This doesn’t look like a text log file. Upload a plain-text .log file.');
      }
      const size = utf8.encode(item.content).length;
      if (size < 1) {
        throw new HttpError(400, 'That .log file is empty. Upload a log with the key lines from your run.');
      }
      if (size > MAX_KEY_LOG_BYTES) {
        throw new HttpError(400, 'Keep each .log file under 128 KB.');
      }
      newLogs.push({ name, content: item.content, size });
    }

    // ---- Validate the repository link --------------------------------------------
    const rawUrl = typeof body.rawUrl === 'string' ? body.rawUrl.trim() : '';
    if (!rawUrl || rawUrl.length > 500) {
      throw new HttpError(
        400,
        'That doesn’t look like a GitHub repository link. Use the format https://github.com/owner/repository.',
      );
    }
    const parsed = parseGitHubRepoUrl(rawUrl);
    if (!parsed) {
      throw new HttpError(
        400,
        'That doesn’t look like a GitHub repository link. Use the format https://github.com/owner/repository.',
      );
    }
    const candidateFullName = `${parsed.owner}/${parsed.repo}`;
    const candidateLower = candidateFullName.toLowerCase();

    // ---- Duplicate repository pre-check (audited) --------------------------------
    const { data: duplicateRows, error: duplicateError } = await ctx.service
      .from('submissions')
      .select('repo_full_name, student_id, team_id')
      .ilike('repo_full_name', candidateFullName)
      .neq('student_id', studentId);
    if (duplicateError) throw toHttpError(duplicateError);
    const duplicate = ((duplicateRows ?? []) as Array<{ repo_full_name: string; student_id: string; team_id: string }>).find(
      (row) => row.repo_full_name.toLowerCase() === candidateLower,
    );
    if (duplicate) {
      const [{ data: dupOwner }, { data: dupTeam }] = await Promise.all([
        ctx.service.from('students').select('name').eq('id', duplicate.student_id).maybeSingle(),
        ctx.service.from('teams').select('team_code').eq('id', duplicate.team_id).maybeSingle(),
      ]);
      const ownerName = (dupOwner as { name?: string } | null)?.name ?? 'another student';
      const teamCode = (dupTeam as { team_code?: string } | null)?.team_code ?? 'another team';
      const ownerLabel = `${ownerName} · ${teamCode}`;
      const { error: auditError } = await ctx.service.from('audit_logs').insert({
        actor_id: ctx.user.id,
        actor_name: student.name.slice(0, 120),
        actor_role: student.role === 'leader' ? 'student_leader' : 'student',
        action: 'submission.duplicate_blocked',
        target: `${team.team_code} · ${candidateFullName}`.slice(0, 200),
        detail: `Repository is already registered to ${ownerLabel}`.slice(0, 600),
      });
      if (auditError) console.error('Could not write duplicate-blocked audit entry', auditError);
      throw new HttpError(
        409,
        `This repository is already registered to ${ownerLabel}. Every student needs their own repository.`,
      );
    }

    // ---- First submission links the student's GitHub account ---------------------
    if (!student.github_username) {
      const { data: githubTaken, error: githubError } = await ctx.service
        .from('students')
        .select('id')
        .ilike('github_username', parsed.owner)
        .neq('id', studentId)
        .limit(1);
      if (githubError) throw toHttpError(githubError);
      if ((githubTaken ?? []).length > 0) {
        throw new HttpError(400, `The GitHub account @${parsed.owner} is already linked to another student.`);
      }
    }

    // ---- GitHub validation with 10-minute cache + stale fallback -----------------
    const cacheKey = candidateLower;
    const { data: cacheData, error: cacheError } = await ctx.service
      .from('github_repo_cache')
      .select('metadata, checked_at')
      .eq('repo_full_name_lower', cacheKey)
      .maybeSingle();
    if (cacheError) console.error('Could not read GitHub cache', cacheError);
    const cacheRow = cacheData as { metadata: unknown; checked_at: string } | null;
    const cachedMetadata = cacheRow && isMetadata(cacheRow.metadata) ? cacheRow.metadata : null;
    const cacheAgeMs = cacheRow ? Date.now() - new Date(cacheRow.checked_at).getTime() : Number.POSITIVE_INFINITY;
    const cacheFresh = cachedMetadata !== null && Number.isFinite(cacheAgeMs) && cacheAgeMs >= 0 && cacheAgeMs < CACHE_TTL_MS;

    let metadata: GitHubRepoMetadata;
    if (cacheFresh) {
      metadata = cachedMetadata as GitHubRepoMetadata;
    } else {
      const token = Deno.env.get('GITHUB_TOKEN') ?? '';
      const validation = await validateGitHubRepository(parsed, token);
      if (validation.ok) {
        metadata = validation.data;
        const { error: upsertError } = await ctx.service.from('github_repo_cache').upsert(
          {
            repo_full_name_lower: cacheKey,
            repo_full_name: metadata.fullName,
            metadata,
            checked_at: new Date().toISOString(),
          },
          { onConflict: 'repo_full_name_lower' },
        );
        if (upsertError) console.error('Could not update GitHub cache', upsertError);
      } else if (validation.retryable && cachedMetadata) {
        metadata = cachedMetadata;
      } else {
        throw new HttpError(400, validation.error);
      }
    }

    // ---- Upload new key logs, then finalize in Postgres ---------------------------
    const submissionId = existing?.id ?? `submission-${crypto.randomUUID()}`;
    const uploaded: UploadedLog[] = [];
    const removeStorageObjects = async (paths: string[]): Promise<void> => {
      if (paths.length === 0) return;
      const { error } = await ctx.service.storage.from('key-logs').remove(paths);
      if (error) console.error('Could not clean up key-log files', error);
    };

    try {
      for (const log of newLogs) {
        const path = `${studentId}/${submissionId}/${crypto.randomUUID()}.log`;
        const { error: uploadError } = await ctx.service.storage
          .from('key-logs')
          .upload(path, new Blob([log.content], { type: 'text/plain' }), {
            contentType: 'text/plain',
            upsert: false,
          });
        if (uploadError) {
          console.error('Key-log upload failed', uploadError);
          throw new HttpError(500, `Could not store ${log.name}. Try again in a moment.`);
        }
        uploaded.push({ name: log.name, size: log.size, path });
      }
    } catch (error) {
      await removeStorageObjects(uploaded.map((item) => item.path));
      throw error;
    }

    const payload: Record<string, unknown> = {
      repo: {
        repositoryUrl: metadata.htmlUrl,
        repoOwner: metadata.owner,
        repoName: metadata.name,
        repoFullName: metadata.fullName,
        description: metadata.description ?? '',
        defaultBranch: metadata.defaultBranch,
        commitSha: metadata.commitSha,
        commitMessage: metadata.commitMessage,
        commitAuthor: metadata.commitAuthor,
        commitDate: metadata.commitDate,
        language: metadata.language ?? '',
        stars: metadata.stars,
        forks: metadata.forks,
        openIssues: metadata.openIssues,
        htmlUrl: metadata.htmlUrl,
      },
      keepLogIds,
      newLogs: uploaded.map((item) => ({ name: item.name, size: item.size, storagePath: item.path })),
    };
    if (!existing) payload.submissionId = submissionId;

    const { data: resultData, error: finalizeError } = await ctx.client.rpc('app_finalize_submission', {
      p_payload: payload,
    });
    if (finalizeError) {
      await removeStorageObjects(uploaded.map((item) => item.path));
      throw toHttpError(finalizeError);
    }
    const result = (resultData ?? null) as
      | { ok: false; error?: string }
      | { ok: true; data: unknown; removedPaths?: string[] }
      | null;
    if (!result || result.ok !== true) {
      await removeStorageObjects(uploaded.map((item) => item.path));
      throw new HttpError(400, result?.error || 'The submission could not be saved. Try again in a moment.');
    }

    // Logs dropped during a resubmission are deleted after the database commit.
    const removedPaths = Array.isArray(result.removedPaths) ? result.removedPaths.filter((p): p is string => typeof p === 'string') : [];
    await removeStorageObjects(removedPaths);

    return jsonResponse({ ok: true, data: { submission: result.data } });
  } catch (error) {
    return errorResponse(error);
  }
});
