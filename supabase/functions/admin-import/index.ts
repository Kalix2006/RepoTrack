import {
  HttpError,
  cleanText,
  errorResponse,
  handleOptions,
  jsonResponse,
  mapWithConcurrency,
  readJsonBody,
  requireAdmin,
  requirePost,
  toHttpError,
} from '../_shared/http.ts';

const DEFAULT_STUDENT_PASSWORD = 'student123';
const MAX_ROWS_PER_CALL = 50;
const MAX_TEAMS_PER_CALL = 100;
const ENROLLMENT_RE = /^[A-Z0-9][A-Z0-9/-]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GITHUB_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const TEAM_ID_RE = /^team-[A-Za-z0-9-]+$/;

interface ImportBody {
  teams?: unknown;
  rows?: unknown;
}

interface NewTeamPayload {
  id: string;
  teamCode: string;
  teamNumber: number;
  teamName: string;
}

interface RowPayload {
  teamId: string;
  name: string;
  enrollmentNumber: string;
  email: string;
  department: string;
  chestNumber: string;
  appTitle: string;
  appDescription: string;
  certificateRequired: boolean | null;
  paid: boolean | null;
  githubUsername: string;
  role: 'leader' | 'member';
}

function normalizeEnrollment(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : '';
}

function optionalBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function parseTeams(raw: unknown): NewTeamPayload[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new HttpError(400, 'Invalid teams payload.');
  if (raw.length > MAX_TEAMS_PER_CALL) throw new HttpError(400, 'Too many new teams in one import chunk.');
  return raw.map((item) => {
    if (!item || typeof item !== 'object') throw new HttpError(400, 'Invalid teams payload.');
    const team = item as Record<string, unknown>;
    const id = typeof team.id === 'string' ? team.id.trim() : '';
    const teamCode = cleanText(team.teamCode, 40);
    const teamName = cleanText(team.teamName, 60);
    const teamNumber = typeof team.teamNumber === 'number' ? team.teamNumber : Number(team.teamNumber);
    if (!TEAM_ID_RE.test(id)) throw new HttpError(400, 'Import payload contains an invalid team id.');
    if (!teamCode || !teamName) throw new HttpError(400, 'Import payload contains an incomplete team.');
    if (!Number.isInteger(teamNumber) || teamNumber < 1) {
      throw new HttpError(400, 'Import payload contains an invalid team number.');
    }
    return { id, teamCode, teamNumber, teamName };
  });
}

function parseRows(raw: unknown): RowPayload[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new HttpError(400, 'There are no student rows to import.');
  }
  if (raw.length > MAX_ROWS_PER_CALL) {
    throw new HttpError(400, `Send at most ${MAX_ROWS_PER_CALL} rows per import chunk.`);
  }
  return raw.map((item) => {
    if (!item || typeof item !== 'object') throw new HttpError(400, 'Invalid import row.');
    const row = item as Record<string, unknown>;
    const teamId = typeof row.teamId === 'string' ? row.teamId.trim() : '';
    const name = cleanText(row.name, 70);
    const enrollmentNumber = normalizeEnrollment(row.enrollmentNumber);
    const rawEmail = typeof row.email === 'string' ? row.email.trim().toLowerCase() : '';
    const email = rawEmail || (enrollmentNumber ? `${enrollmentNumber.toLowerCase()}@campus.edu` : '');
    const department = cleanText(row.department, 60);
    const chestNumber = cleanText(row.chestNumber, 16);
    const appTitle = cleanText(row.appTitle, 80);
    const appDescription = cleanText(row.appDescription, 200);
    const githubUsername = cleanText(row.githubUsername, 60).replace(/^@+/, '');

    if (!teamId) throw new HttpError(400, 'Import row is missing its team.');
    if (!name) throw new HttpError(400, `Import row for “${enrollmentNumber || email}” is missing the student name.`);
    if (!ENROLLMENT_RE.test(enrollmentNumber)) {
      throw new HttpError(400, `Invalid enrollment number “${enrollmentNumber}” in import.`);
    }
    if (!EMAIL_RE.test(email)) throw new HttpError(400, `Invalid email “${email}” in import.`);
    if (githubUsername && !GITHUB_RE.test(githubUsername)) {
      throw new HttpError(400, `Invalid GitHub username @${githubUsername} in import.`);
    }
    return {
      teamId,
      name,
      enrollmentNumber,
      email,
      department,
      chestNumber,
      appTitle,
      appDescription,
      certificateRequired: optionalBoolean(row.certificateRequired),
      paid: optionalBoolean(row.paid),
      githubUsername,
      role: row.role === 'leader' ? 'leader' : 'member',
    };
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    requirePost(req);
    const ctx = await requireAdmin(req);
    const body = await readJsonBody<ImportBody>(req);
    const teams = parseTeams(body.teams);
    const rows = parseRows(body.rows);

    for (const team of teams) {
      if (teamNameClash(teams, team)) {
        throw new HttpError(400, `Team name “${team.teamName}” appears more than once in the import.`);
      }
    }

    // Which sign-in accounts already exist for these emails?
    const emails = Array.from(new Set(rows.map((row) => row.email)));
    const { data: lookupData, error: lookupError } = await ctx.client.rpc('app_auth_lookup', {
      p_emails: emails,
    });
    if (lookupError) throw toHttpError(lookupError);
    const existing = new Map<string, string>();
    for (const item of (lookupData ?? []) as Array<{ email?: string; userId?: string }>) {
      if (typeof item.email === 'string' && typeof item.userId === 'string') {
        existing.set(item.email.toLowerCase(), item.userId);
      }
    }

    const missingEmails = emails.filter((email) => !existing.has(email));
    const createdIds: string[] = [];
    const createErrors: HttpError[] = [];

    const deleteCreatedUsers = async (): Promise<void> => {
      const results = await Promise.allSettled(
        createdIds.map((id) => ctx.service.auth.admin.deleteUser(id)),
      );
      for (const result of results) {
        if (result.status === 'rejected' || (result.status === 'fulfilled' && result.value?.error)) {
          console.error('Could not roll back a newly created auth user', result);
        }
      }
    };

    const nameByEmail = new Map<string, string>();
    for (const row of rows) {
      if (!nameByEmail.has(row.email)) nameByEmail.set(row.email, row.name);
    }

    await mapWithConcurrency(missingEmails, 6, async (email) => {
      try {
        const { data, error } = await ctx.service.auth.admin.createUser({
          email,
          password: DEFAULT_STUDENT_PASSWORD,
          email_confirm: true,
          user_metadata: { name: nameByEmail.get(email) ?? '', role: 'student' },
          app_metadata: { role: 'student', name: nameByEmail.get(email) ?? '' },
        });
        if (error || !data?.user) {
          console.error('createUser failed for', email, error);
          const code = (error as { code?: string } | null)?.code ?? '';
          const message = (error as { message?: string } | null)?.message ?? '';
          if (code === 'email_exists' || /already been registered|already exists/i.test(message)) {
            createErrors.push(new HttpError(409, `A sign-in account already exists for ${email}.`));
          } else {
            createErrors.push(new HttpError(500, `Could not create a sign-in account for ${email}. Try again.`));
          }
          return;
        }
        createdIds.push(data.user.id);
        existing.set(email, data.user.id);
      } catch (error) {
        console.error('createUser threw for', email, error);
        createErrors.push(new HttpError(500, `Could not create a sign-in account for ${email}. Try again.`));
      }
    });

    if (createErrors.length > 0) {
      await deleteCreatedUsers();
      throw createErrors[0];
    }

    const { data: result, error: commitError } = await ctx.client.rpc('app_admin_commit_import', {
      p_payload: { teams, rows },
    });
    if (commitError) {
      await deleteCreatedUsers();
      throw toHttpError(commitError);
    }
    const summary = (result ?? {}) as { teamsCreated?: number; studentsAdded?: number };
    return jsonResponse({
      ok: true,
      data: {
        teamsCreated: Number(summary.teamsCreated ?? 0),
        studentsAdded: Number(summary.studentsAdded ?? 0),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
});

function teamNameClash(teams: NewTeamPayload[], team: NewTeamPayload): boolean {
  return teams.filter((item) => item.teamName.toLowerCase() === team.teamName.toLowerCase()).length > 1;
}
