import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { DB_VERSION } from './constants';
import type {
  ActionResult,
  Admin,
  AuditLog,
  AuditRole,
  Db,
  EventSettings,
  KeyLogFile,
  KeyLogMeta,
  PublicStats,
  SessionUser,
  Student,
  StudentRole,
  Submission,
  SubmissionStatus,
  Team,
  ValidationChecks,
  YesNo,
} from '../types';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** True when the app is configured to talk to a real Supabase project. */
export const isProduction = SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    if (!isProduction) {
      throw new Error('Supabase is not configured for this build.');
    }
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'repotrack_auth_v1',
      },
    });
  }
  return client;
}

const NETWORK_MESSAGE =
  'Couldn’t reach the server. Check your connection and try again in a moment.';
const SESSION_MESSAGE = 'Your session has expired. Sign in again to continue.';
const GENERIC_MESSAGE = 'Something went wrong on our side. Please try again.';

function looksLikeNetworkError(message: string): boolean {
  return /failed to fetch|failed to send a request|networkerror|network request failed|load failed|fetch failed|err_internet/i.test(
    message,
  );
}

function looksLikeSessionError(message: string): boolean {
  return /jwt expired|invalid jwt|refresh token|not authenticated|session.*(missing|expired)/i.test(
    message,
  );
}

interface DbErrorLike {
  code?: string | null;
  message?: string | null;
}

/** Turns a Postgres/PostgREST error into a message that is safe to show in a toast. */
export function friendlyDbError(error: DbErrorLike | null | undefined): string {
  if (!error) return GENERIC_MESSAGE;
  const code = error.code ?? '';
  const message = (error.message ?? '').trim();
  const lower = message.toLowerCase();

  if (looksLikeNetworkError(lower)) return NETWORK_MESSAGE;
  if (looksLikeSessionError(lower)) return SESSION_MESSAGE;

  if (code === '42501') return message || 'You do not have permission to do that.';
  if (code === 'P0002') return message || 'That record could not be found.';
  if (code === 'P0001') return message || GENERIC_MESSAGE;
  if (code === '23505') return 'That record already exists. Refresh and try again.';
  if (code === '23503') return 'That record is still in use. Refresh and try again.';
  if (code === '23514' || code === '23502' || code === '22P02' || code === '22001') {
    return message && message.length <= 220 ? message : 'Some details are not valid. Check the form and try again.';
  }

  // Plain `raise exception '...'` messages should reach the user even when a proxy drops the code.
  if (
    message &&
    message.length <= 220 &&
    /^[A-Z]/.test(message) &&
    !/violates|constraint|relation|syntax|column|row-level|permission denied for table/i.test(message)
  ) {
    return message;
  }

  console.error('Unexpected database error', error);
  return GENERIC_MESSAGE;
}

/** Calls a Postgres RPC and unwraps the jsonb result. */
export async function callRpc<T>(
  fn: string,
  args: Record<string, unknown> = {},
): Promise<ActionResult<T>> {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc(fn, args);
    if (error) return { ok: false, error: friendlyDbError(error) };
    return { ok: true, data: data as T };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (looksLikeNetworkError(message.toLowerCase())) return { ok: false, error: NETWORK_MESSAGE };
    console.error(`RPC ${fn} failed`, error);
    return { ok: false, error: GENERIC_MESSAGE };
  }
}

interface FunctionErrorLike {
  message?: string;
  context?: Response;
}

/** Calls an Edge Function and unwraps the `{ ok, data | error }` envelope. */
export async function callFunction<T>(
  name: string,
  body: Record<string, unknown>,
): Promise<ActionResult<T>> {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) {
      const functionError = error as FunctionErrorLike;
      let message = '';
      const context = functionError.context;
      if (context && typeof context.json === 'function') {
        try {
          const parsed = (await context.clone().json()) as { error?: unknown };
          if (typeof parsed?.error === 'string' && parsed.error.trim()) {
            message = parsed.error.trim();
          }
        } catch {
          // Response body was not JSON; fall back to status-based copy.
        }
        if (!message && context.status === 401) message = SESSION_MESSAGE;
        if (!message && context.status === 429) {
          message = 'Too many attempts right now. Wait a minute, then try again.';
        }
        if (!message && context.status === 413) message = 'That upload is too large.';
        if (!message && context.status === 404) message = 'That record could not be found.';
      }
      if (!message) {
        const raw = functionError.message ?? '';
        if (looksLikeNetworkError(raw.toLowerCase())) message = NETWORK_MESSAGE;
        else if (raw.trim()) message = raw.trim();
        else message = GENERIC_MESSAGE;
      }
      return { ok: false, error: message };
    }

    let payload: unknown = data;
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload);
      } catch {
        return { ok: false, error: GENERIC_MESSAGE };
      }
    }
    if (payload && typeof payload === 'object') {
      const record = payload as { ok?: unknown; data?: unknown; error?: unknown };
      if (record.ok === true) return { ok: true, data: record.data as T };
      if (typeof record.error === 'string' && record.error.trim()) {
        return { ok: false, error: record.error.trim() };
      }
    }
    console.error(`Unexpected response from ${name}`, data);
    return { ok: false, error: GENERIC_MESSAGE };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (looksLikeNetworkError(message.toLowerCase())) return { ok: false, error: NETWORK_MESSAGE };
    console.error(`Function ${name} failed`, error);
    return { ok: false, error: GENERIC_MESSAGE };
  }
}

/** Maps an enrollment number (or email) to the sign-in email without revealing accounts. */
export async function resolveLoginEmail(
  identifier: string,
): Promise<ActionResult<string | null>> {
  return callRpc<string | null>('resolve_login_email', { p_identifier: identifier });
}

export async function fetchPublicStats(): Promise<ActionResult<PublicStats>> {
  return callRpc<PublicStats>('public_stats');
}

export async function fetchKeyLog(id: string): Promise<ActionResult<KeyLogFile>> {
  const result = await callFunction<KeyLogFile>('key-log', { id });
  if (!result.ok) return result;
  const data = result.data;
  return {
    ok: true,
    data: {
      id: data.id,
      name: data.name,
      size: data.size,
      uploadedAt: data.uploadedAt,
      content: data.content,
    },
  };
}

interface ProfileRow {
  role?: string | null;
  name?: string | null;
  email?: string | null;
}

/** Resolves the signed-in auth user into an organizer or student workspace identity. */
export async function resolveSessionUser(authUser: User): Promise<SessionUser | null> {
  const supabase = getSupabase();
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('role, name, email, assigned_venue')
    .eq('id', authUser.id)
    .maybeSingle();
  if (profileError) throw profileError;
  const profile = profileData as (ProfileRow & { assigned_venue?: string | null }) | null;
  const fallbackEmail = authUser.email ?? '';

  if (profile?.role === 'admin') {
    return {
      kind: 'admin',
      id: authUser.id,
      name: profile.name || fallbackEmail.split('@')[0] || 'Organizer',
      email: profile.email || fallbackEmail,
      role: 'Event Administrator',
    };
  }

  if (profile?.role === 'adjudicator') {
    return {
      kind: 'admin',
      id: authUser.id,
      name: profile.name || fallbackEmail.split('@')[0] || 'Adjudicator',
      email: profile.email || fallbackEmail,
      role: profile.assigned_venue ? `Adjudicator · ${profile.assigned_venue}` : 'Adjudicator',
    };
  }

  const { data: studentData, error: studentError } = await supabase
    .from('students')
    .select('id, name, email, role, team_id, github_username')
    .eq('user_id', authUser.id)
    .maybeSingle();
  if (studentError) throw studentError;
  const student = studentData as {
    id: string;
    name: string;
    email: string;
    role: string;
    team_id: string;
    github_username: string | null;
  } | null;
  if (!student) return null;
  return {
    kind: 'student',
    id: student.id,
    name: student.name,
    email: student.email || fallbackEmail,
    role: student.role === 'leader' ? 'leader' : 'member',
    teamId: student.team_id,
    githubUsername: student.github_username ?? '',
  };
}

const DEFAULT_SETTINGS: EventSettings = {
  eventName: 'Most Mobile Applications Developed with AI Assistance by a Team in 12 Hours',
  shortName: 'World Record Attempt',
  organiser: 'School of Computing Sciences',
  edition: 'Official Log Book · 2026',
  maxTeams: 300,
  maxMembersPerTeam: 4,
  maxStudents: 1200,
};

const PAGE_SIZE = 1000;

async function selectAll<T>(table: string, orderColumn: string): Promise<T[]> {
  const supabase = getSupabase();
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderColumn, { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows;
}

interface SettingsRow {
  event_name: string;
  short_name: string;
  organiser: string;
  edition: string;
  max_teams: number;
  max_members_per_team: number;
  max_students: number;
}

interface ProfileAdminRow {
  id: string;
  role: string;
  name: string;
  email: string;
  created_at: string;
}

interface TeamRow {
  id: string;
  team_code: string;
  team_number: number;
  team_name: string;
  venue: string;
  start_time: string;
  completion_time: string;
  total_duration: string;
  app_runs_properly: boolean | null;
  work_log_verified: boolean | null;
  team_qualified: boolean | null;
  remarks: string;
  signature: string;
  created_at: string;
}

interface StudentRow {
  id: string;
  team_id: string;
  serial_number: number | null;
  name: string;
  enrollment_number: string;
  email: string;
  department: string;
  chest_number: string;
  app_title: string;
  app_description: string;
  certificate_required: boolean | null;
  paid: boolean | null;
  github_username: string;
  role: string;
  created_at: string;
}

interface SubmissionRow {
  id: string;
  team_id: string;
  student_id: string;
  repository_url: string;
  repo_owner: string;
  repo_name: string;
  repo_full_name: string;
  description: string | null;
  default_branch: string;
  commit_sha: string;
  commit_message: string;
  commit_author: string;
  commit_date: string;
  language: string | null;
  stars: number;
  forks: number;
  open_issues: number;
  html_url: string;
  status: string;
  locked: boolean;
  submitted_by: string;
  submitted_at: string;
  updated_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  checks: unknown;
}

interface KeyLogRow {
  id: string;
  student_id: string;
  submission_id: string | null;
  file_name: string;
  size_bytes: number;
  storage_path: string;
  uploaded_at: string;
}

interface AuditRow {
  id: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: string;
  action: string;
  target: string;
  detail: string | null;
  created_at: string;
}

function normalizeChecks(value: unknown): ValidationChecks {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const flag = (key: keyof ValidationChecks): boolean =>
    typeof raw[key] === 'boolean' ? (raw[key] as boolean) : true;
  return {
    urlFormat: flag('urlFormat'),
    repoFound: flag('repoFound'),
    publicAccess: flag('publicAccess'),
    defaultBranchFound: flag('defaultBranchFound'),
    latestCommitFound: flag('latestCommitFound'),
    uniqueRepo: flag('uniqueRepo'),
  };
}

function mapTeamRow(row: TeamRow): Team {
  return {
    id: row.id,
    teamCode: row.team_code,
    teamNumber: row.team_number,
    teamName: row.team_name,
    venue: row.venue ?? '',
    startTime: row.start_time ?? '',
    completionTime: row.completion_time ?? '',
    totalDuration: row.total_duration ?? '',
    adjudication: {
      appRunsProperly: (row.app_runs_properly ?? null) as YesNo,
      workLogVerified: (row.work_log_verified ?? null) as YesNo,
      teamQualified: (row.team_qualified ?? null) as YesNo,
      remarks: row.remarks ?? '',
      signature: row.signature ?? '',
    },
    createdAt: row.created_at,
  };
}

function mapStudentRow(row: StudentRow): Student {
  return {
    id: row.id,
    teamId: row.team_id,
    serialNumber: typeof row.serial_number === 'number' ? row.serial_number : null,
    name: row.name,
    enrollmentNumber: row.enrollment_number,
    email: row.email,
    department: row.department ?? '',
    chestNumber: row.chest_number ?? '',
    appTitle: row.app_title ?? '',
    appDescription: row.app_description ?? '',
    certificateRequired: (row.certificate_required ?? null) as YesNo,
    paid: (row.paid ?? null) as YesNo,
    githubUsername: row.github_username ?? '',
    role: (row.role === 'leader' ? 'leader' : 'member') as StudentRole,
    passwordHash: '',
    createdAt: row.created_at,
  };
}

function mapSubmissionRow(row: SubmissionRow, keyLogs: KeyLogMeta[]): Submission {
  return {
    id: row.id,
    teamId: row.team_id,
    studentId: row.student_id,
    repositoryUrl: row.repository_url,
    repoOwner: row.repo_owner,
    repoName: row.repo_name,
    repoFullName: row.repo_full_name,
    description: row.description ?? null,
    defaultBranch: row.default_branch,
    commitSha: row.commit_sha,
    commitMessage: row.commit_message,
    commitAuthor: row.commit_author,
    commitDate: row.commit_date,
    language: row.language ?? null,
    stars: row.stars ?? 0,
    forks: row.forks ?? 0,
    openIssues: row.open_issues ?? 0,
    htmlUrl: row.html_url,
    status: (['pending', 'verified', 'changes_requested'].includes(row.status)
      ? row.status
      : 'pending') as SubmissionStatus,
    locked: Boolean(row.locked),
    submittedBy: row.submitted_by,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    reviewNote: row.review_note ?? null,
    verifiedBy: row.verified_by ?? null,
    verifiedAt: row.verified_at ?? null,
    checks: normalizeChecks(row.checks),
    keyLogs,
  };
}

function mapAuditRow(row: AuditRow): AuditLog {
  const role = ['admin', 'student_leader', 'student', 'system'].includes(row.actor_role)
    ? (row.actor_role as AuditRole)
    : 'system';
  return {
    id: row.id,
    actorId: row.actor_id ?? '',
    actorName: row.actor_name,
    actorRole: role,
    action: row.action,
    target: row.target,
    detail: row.detail ?? undefined,
    timestamp: row.created_at,
  };
}

/**
 * Loads the signed-in user's workspace. RLS narrows students to their own team and
 * their own key logs; organizers receive the full registry and the latest audit trail.
 */
export async function fetchWorkspace(user: SessionUser): Promise<Db> {
  const supabase = getSupabase();
  const isAdmin = user.kind === 'admin';

  const settingsPromise = supabase
    .from('event_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  const adminsPromise = isAdmin
    ? supabase
        .from('profiles')
        .select('id, role, name, email, created_at')
        .eq('role', 'admin')
        .order('created_at', { ascending: true })
    : Promise.resolve({ data: [] as ProfileAdminRow[], error: null });
  const auditPromise = isAdmin
    ? supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(2000)
    : Promise.resolve({ data: [] as AuditRow[], error: null });

  const [
    settingsResult,
    adminsResult,
    auditResult,
    teamRows,
    studentRows,
    submissionRows,
    keyLogRows,
  ] = await Promise.all([
    settingsPromise,
    adminsPromise,
    auditPromise,
    selectAll<TeamRow>('teams', 'id'),
    selectAll<StudentRow>('students', 'id'),
    selectAll<SubmissionRow>('submissions', 'id'),
    selectAll<KeyLogRow>('key_logs', 'id'),
  ]);

  if (settingsResult.error) throw settingsResult.error;
  if (adminsResult.error) throw adminsResult.error;
  if (auditResult.error) throw auditResult.error;

  const settingsRow = settingsResult.data as SettingsRow | null;
  const settings: EventSettings = settingsRow
    ? {
        eventName: settingsRow.event_name,
        shortName: settingsRow.short_name,
        organiser: settingsRow.organiser,
        edition: settingsRow.edition,
        maxTeams: settingsRow.max_teams,
        maxMembersPerTeam: settingsRow.max_members_per_team,
        maxStudents: settingsRow.max_students,
      }
    : DEFAULT_SETTINGS;

  const admins: Admin[] = ((adminsResult.data ?? []) as ProfileAdminRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === 'admin' ? 'Event Administrator' : row.role,
    passwordHash: '',
    createdAt: row.created_at,
  }));

  const keyLogsBySubmission = new Map<string, KeyLogMeta[]>();
  for (const row of keyLogRows) {
    if (!row.submission_id) continue;
    const list = keyLogsBySubmission.get(row.submission_id) ?? [];
    list.push({
      id: row.id,
      name: row.file_name,
      size: row.size_bytes,
      uploadedAt: row.uploaded_at,
    });
    keyLogsBySubmission.set(row.submission_id, list);
  }
  for (const list of keyLogsBySubmission.values()) {
    list.sort((a, b) => {
      if (a.uploadedAt !== b.uploadedAt) return a.uploadedAt < b.uploadedAt ? -1 : 1;
      if (a.id === b.id) return 0;
      return a.id < b.id ? -1 : 1;
    });
  }

  return {
    version: DB_VERSION,
    settings,
    admins,
    rooms: [],
    adjudicators: [],
    teams: teamRows.map(mapTeamRow),
    students: studentRows.map(mapStudentRow),
    submissions: submissionRows.map((row) =>
      mapSubmissionRow(row, keyLogsBySubmission.get(row.id) ?? []),
    ),
    auditLogs: ((auditResult.data ?? []) as AuditRow[]).map(mapAuditRow),
  };
}
