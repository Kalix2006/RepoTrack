import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import {
  callFunction,
  callRpc,
  fetchPublicStats,
  fetchWorkspace,
  friendlyDbError,
  getSupabase,
  isProduction,
  resolveSessionUser,
} from '../lib/backend';
import { DEFAULT_STUDENT_PASSWORD, KEY_LOG_MAX_FILES, STORAGE_KEYS } from '../lib/constants';
import { parseGitHubRepoUrl, validateGitHubRepository } from '../lib/github';
import { hashPassword } from '../lib/hash';
import { validateKeyLog } from '../lib/keyLog';
import { createSeedDb } from '../lib/seed';
import { planTeamImport, type RawImportRow, type TeamImportResult } from '../lib/teamImport';
import {
  loadDb,
  readJson,
  removeKey,
  saveDb,
  writeJson,
} from '../lib/storage';
import {
  emailForEnrollment,
  isValidEmail,
  isValidEnrollmentNumber,
  isValidGitHubUsername,
  nextNumberValue,
  normalizeEnrollment,
  normalizeWhitespace,
  shortSha,
  submissionOwnerId,
} from '../lib/utils';
import type {
  AdjudicatorAccount,
  ActionResult,
  AuditActor,
  AuditLog,
  Db,
  KeyLogFile,
  KeyLogMeta,
  PublicStats,
  SessionUser,
  Student,
  StudentRole,
  Submission,
  Team,
  TeamAdjudication,
  YesNo,
} from '../types';

const SUBMISSION_WINDOW_MS = 60_000;
const SUBMISSION_LIMIT = 5;
const POLL_INTERVAL_MS = 90_000;
const IMPORT_CHUNK_SIZE = 25;

interface CreateTeamInput {
  teamName: string;
  venue?: string;
  actor: AuditActor;
  timestamp?: string;
}

interface UpdateTeamInput {
  teamId: string;
  teamName: string;
  venue: string;
  startTime: string;
  completionTime: string;
  totalDuration: string;
  adjudication: TeamAdjudication;
  actor: AuditActor;
}

interface DeleteTeamInput {
  teamId: string;
  actor: AuditActor;
}

interface AddStudentInput {
  teamId: string;
  name: string;
  enrollmentNumber: string;
  /** Optional; derived from the enrollment number when blank. */
  email?: string;
  department?: string;
  /** Optional; the next free chest number is assigned when blank. */
  chestNumber?: string;
  appTitle?: string;
  appDescription?: string;
  certificateRequired?: YesNo;
  paid?: YesNo;
  /** Optional; empty means the GitHub account is linked on first submission. */
  githubUsername?: string;
  makeLeader?: boolean;
  actor: AuditActor;
}

interface StudentActionInput {
  studentId: string;
  actor: AuditActor;
}

interface ImportTeamsInput {
  rows: RawImportRow[];
  actor: AuditActor;
}

interface SubmitRepositoryInput {
  /** The student who owns the project being submitted. */
  studentId: string;
  rawUrl: string;
  /** Existing key logs to keep on a resubmission (by id). */
  keepLogIds?: string[];
  /** Newly attached key logs (up to 4 total per submission). */
  newLogs?: KeyLogFile[];
  actor: AuditActor;
}

interface ReviewInput {
  submissionId: string;
  actor: AuditActor;
}

interface RequestChangesInput extends ReviewInput {
  note: string;
}

interface LockInput extends ReviewInput {
  locked: boolean;
}

export interface RefreshOptions {
  silent?: boolean;
}

export interface DataContextValue {
  db: Db | null;
  isLoading: boolean;
  /** True once the initial auth check (and workspace load, when signed in) has settled. */
  authResolved: boolean;
  /** Signed-in identity in production; `null` in the offline demo (AuthContext owns demo sessions). */
  sessionUser: SessionUser | null;
  /** Live public totals for the sign-in page (production only). */
  publicStats: PublicStats | null;
  /** Set when the workspace could not be loaded or refreshed in production. */
  workspaceError: string | null;
  refreshWorkspace: (options?: RefreshOptions) => Promise<void>;
  resetDemo: () => Promise<void>;
  logAudit: (actor: AuditActor, action: string, target: string, detail?: string) => void;
  createTeam: (input: CreateTeamInput) => Promise<ActionResult<Team>>;
  updateTeam: (input: UpdateTeamInput) => Promise<ActionResult<Team>>;
  deleteTeam: (input: DeleteTeamInput) => Promise<ActionResult>;
  addStudent: (input: AddStudentInput) => Promise<ActionResult<Student>>;
  importTeams: (input: ImportTeamsInput) => Promise<ActionResult<TeamImportResult>>;
  removeStudent: (input: StudentActionInput) => Promise<ActionResult>;
  promoteToLeader: (input: StudentActionInput) => Promise<ActionResult>;
  submitRepository: (input: SubmitRepositoryInput) => Promise<ActionResult<Submission>>;
  verifySubmission: (input: ReviewInput) => Promise<ActionResult<Submission>>;
  requestChanges: (input: RequestChangesInput) => Promise<ActionResult<Submission>>;
  setSubmissionLock: (input: LockInput) => Promise<ActionResult<Submission>>;
  clearSubmission: (submissionId: string, actor: LockInput['actor']) => Promise<ActionResult<{ deletedId: string }>>;
  listAdjudicators: () => Promise<ActionResult<AdjudicatorAccount[]>>;
  createAdjudicator: (input: { name: string; email: string; password: string; assignedVenue: string }) => Promise<ActionResult<AdjudicatorAccount>>;
  updateAdjudicator: (input: { id: string; name: string; email: string; assignedVenue: string }) => Promise<ActionResult<AdjudicatorAccount>>;
  removeAdjudicator: (id: string) => Promise<ActionResult<{ deletedId: string }>>;
}

const DataContext = createContext<DataContextValue | null>(null);

function newId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

function makeLog(
  actor: AuditActor,
  action: string,
  target: string,
  detail?: string,
  timestamp = new Date().toISOString(),
): AuditLog {
  return {
    id: newId('log'),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    target,
    detail,
    timestamp,
  };
}

function appendLog(db: Db, log: AuditLog): Db {
  return { ...db, auditLogs: [log, ...db.auditLogs] };
}

function isAdmin(actor: AuditActor): boolean {
  return actor.role === 'admin';
}

function readSubmitAttempts(): Record<string, number[]> {
  return readJson<Record<string, number[]>>(STORAGE_KEYS.submitAttempts) ?? {};
}

function takeSubmitAttempt(studentId: string): boolean {
  const now = Date.now();
  const attempts = readSubmitAttempts();
  const recent = (attempts[studentId] ?? []).filter((time) => now - time < SUBMISSION_WINDOW_MS);
  if (recent.length >= SUBMISSION_LIMIT) {
    attempts[studentId] = recent;
    writeJson(STORAGE_KEYS.submitAttempts, attempts);
    return false;
  }
  recent.push(now);
  attempts[studentId] = recent;
  writeJson(STORAGE_KEYS.submitAttempts, attempts);
  return true;
}

function duplicateRepoOwner(db: Db, duplicate: Submission): string {
  const owner = db.students.find((student) => student.id === submissionOwnerId(duplicate));
  const team = db.teams.find((item) => item.id === duplicate.teamId);
  if (owner) return `${owner.name} · ${team?.teamCode ?? 'another team'}`;
  return team?.teamCode ?? 'another student';
}

function emptyAdjudication(): TeamAdjudication {
  return {
    appRunsProperly: null,
    workLogVerified: null,
    teamQualified: null,
    remarks: '',
    signature: '',
  };
}

function normalizeChestNumbers(students: Student[]): Array<number | null> {
  return students.map((student) => {
    const numeric = Number.parseInt(student.chestNumber, 10);
    return Number.isFinite(numeric) ? numeric : null;
  });
}

function findDuplicateRepo(db: Db, studentId: string, fullName: string): Submission | undefined {
  const candidate = fullName.toLowerCase();
  return db.submissions.find(
    (submission) =>
      submissionOwnerId(submission) !== studentId &&
      submission.repoFullName.toLowerCase() === candidate,
  );
}

function keyLogCountLabel(count: number): string {
  return `${count} key log${count === 1 ? '' : 's'}`;
}

function workspaceErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const candidate = error as { code?: unknown; message?: unknown };
    if (typeof candidate.code === 'string' && candidate.code) {
      return friendlyDbError({ code: candidate.code, message: typeof candidate.message === 'string' ? candidate.message : '' });
    }
    if (typeof candidate.message === 'string' && /failed to fetch|network|load failed/i.test(candidate.message)) {
      return 'Couldn’t reach the server. Check your connection and try again.';
    }
    if (typeof candidate.message === 'string' && /jwt|session/i.test(candidate.message)) {
      return 'Your session has expired. Sign in again to continue.';
    }
  }
  return fallback;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [authResolved, setAuthResolved] = useState(!isProduction);
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const dbRef = useRef<Db | null>(null);
  const sessionUserRef = useRef<SessionUser | null>(null);
  const refreshSeq = useRef(0);

  const isLoading = isProduction ? !authResolved : db === null;

  const commit = useCallback((updater: (current: Db) => Db): Db | null => {
    const current = dbRef.current;
    if (!current) return null;
    const next = updater(current);
    dbRef.current = next;
    saveDb(next);
    setDb(next);
    return next;
  }, []);

  // ---- Boot: offline demo seeds localStorage; production resolves the Supabase session ----
  useEffect(() => {
    let cancelled = false;

    if (!isProduction) {
      async function boot() {
        const saved = loadDb();
        if (saved) {
          if (!cancelled) {
            dbRef.current = saved;
            setDb(saved);
          }
          return;
        }
        const seeded = await createSeedDb();
        saveDb(seeded);
        if (!cancelled) {
          dbRef.current = seeded;
          setDb(seeded);
        }
      }
      void boot();
      return () => {
        cancelled = true;
      };
    }

    void fetchPublicStats().then((result) => {
      if (!cancelled && result.ok) setPublicStats(result.data);
    });

    const supabase = getSupabase();

    const applyAuth = async (authUser: User | null): Promise<void> => {
      const seq = refreshSeq.current + 1;
      refreshSeq.current = seq;

      if (!authUser) {
        sessionUserRef.current = null;
        dbRef.current = null;
        setSessionUser(null);
        setDb(null);
        setWorkspaceError(null);
        setAuthResolved(true);
        return;
      }

      setAuthResolved(false);

      let resolved: SessionUser | null = null;
      try {
        resolved = await resolveSessionUser(authUser);
      } catch (error) {
        if (cancelled || seq !== refreshSeq.current) return;
        sessionUserRef.current = null;
        dbRef.current = null;
        setSessionUser(null);
        setDb(null);
        setWorkspaceError(
          workspaceErrorMessage(error, 'Could not load your account. Check your connection and try again.'),
        );
        setAuthResolved(true);
        return;
      }
      if (cancelled || seq !== refreshSeq.current) return;

      if (!resolved) {
        // The sign-in account is not linked to any student or organizer record.
        sessionUserRef.current = null;
        dbRef.current = null;
        setSessionUser(null);
        setDb(null);
        setWorkspaceError(null);
        try {
          await supabase.auth.signOut();
        } catch {
          // Ignore sign-out failures for an unlinked account.
        }
        if (!cancelled && seq === refreshSeq.current) setAuthResolved(true);
        return;
      }

      try {
        const workspace = await fetchWorkspace(resolved);
        if (cancelled || seq !== refreshSeq.current) return;
        sessionUserRef.current = resolved;
        dbRef.current = workspace;
        setSessionUser(resolved);
        setDb(workspace);
        setWorkspaceError(null);
        setAuthResolved(true);
      } catch (error) {
        if (cancelled || seq !== refreshSeq.current) return;
        // Keep the resolved user so the shell can show a retry screen instead of bouncing to sign-in.
        sessionUserRef.current = resolved;
        dbRef.current = null;
        setSessionUser(resolved);
        setDb(null);
        setWorkspaceError(
          workspaceErrorMessage(error, 'Could not load your workspace. Check your connection and try again.'),
        );
        setAuthResolved(true);
      }
    };

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) void applyAuth(data.session?.user ?? null);
      })
      .catch(() => {
        if (!cancelled) void applyAuth(null);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      const nextUser = session?.user ?? null;
      // Defer so Supabase finishes its internal auth lock before we query tables.
      window.setTimeout(() => {
        if (!cancelled) void applyAuth(nextUser);
      }, 0);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  const refreshWorkspace = useCallback(async (options?: RefreshOptions): Promise<void> => {
    if (!isProduction) return;
    const user = sessionUserRef.current;
    if (!user) return;
    const seq = refreshSeq.current;
    try {
      const workspace = await fetchWorkspace(user);
      if (seq !== refreshSeq.current) return;
      dbRef.current = workspace;
      setDb(workspace);
      setWorkspaceError(null);
    } catch (error) {
      if (seq !== refreshSeq.current) return;
      if (!options?.silent) {
        setWorkspaceError(
          workspaceErrorMessage(error, 'Could not refresh your workspace. Check your connection and try again.'),
        );
      }
    }
  }, []);

  // Light polling for the live event: every 90 s while the tab is visible, plus on focus.
  useEffect(() => {
    if (!isProduction || !sessionUser) return;
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshWorkspace({ silent: true });
      }
    };
    const timer = window.setInterval(refreshIfVisible, POLL_INTERVAL_MS);
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [sessionUser, refreshWorkspace]);

  const resetDemo = useCallback(async () => {
    if (isProduction) return;
    const fresh = await createSeedDb();
    saveDb(fresh);
    dbRef.current = fresh;
    setDb(fresh);
    removeKey(STORAGE_KEYS.session);
    removeKey(STORAGE_KEYS.loginAttempts);
    removeKey(STORAGE_KEYS.submitAttempts);
  }, []);

  const logAudit = useCallback(
    (actor: AuditActor, action: string, target: string, detail?: string) => {
      if (isProduction) {
        // Only auth.login / auth.logout / report.exported are accepted by app_log_audit.
        void callRpc('app_log_audit', {
          p_action: action,
          p_target: target,
          p_detail: detail ?? null,
        });
        return;
      }
      commit((current) => appendLog(current, makeLog(actor, action, target, detail)));
    },
    [commit],
  );

  // ---------------------------------------------------------------------------------------
  // Teams
  // ---------------------------------------------------------------------------------------

  const createTeam = useCallback(
    async ({ teamName, venue = '', actor, timestamp }: CreateTeamInput): Promise<ActionResult<Team>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can create teams.' };

      if (isProduction) {
        const result = await callRpc<Team>('app_create_team', {
          p_team_name: teamName,
          p_venue: venue,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest && !latest.teams.some((team) => team.id === result.data.id)) {
          dbRef.current = { ...latest, teams: [...latest.teams, result.data] };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const cleanName = normalizeWhitespace(teamName);
      const cleanVenue = normalizeWhitespace(venue);
      if (cleanName.length < 2) return { ok: false, error: 'Enter a team name with at least 2 characters.' };
      if (cleanName.length > 60) return { ok: false, error: 'Keep the team name under 60 characters.' };
      if (cleanVenue.length > 60) return { ok: false, error: 'Keep the venue under 60 characters.' };
      if (current.teams.length >= current.settings.maxTeams) {
        return {
          ok: false,
          error: `All ${current.settings.maxTeams} team slots are filled. Delete an empty team before adding another.`,
        };
      }
      if (current.teams.some((team) => team.teamName.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: 'A team with this name already exists.' };
      }

      const highest = current.teams.reduce((max, team) => {
        const digits = Number.parseInt(team.teamCode.replace(/\D/g, ''), 10);
        return Number.isFinite(digits) ? Math.max(max, digits) : max;
      }, 0);
      const teamNumber = nextNumberValue(current.teams.map((item) => item.teamNumber));
      const team: Team = {
        id: newId('team'),
        teamCode: `TEAM-${String(highest + 1).padStart(3, '0')}`,
        teamNumber,
        teamName: cleanName,
        venue: cleanVenue,
        startTime: '',
        completionTime: '',
        totalDuration: '',
        adjudication: emptyAdjudication(),
        createdAt: timestamp ?? new Date().toISOString(),
      };

      commit((latest) =>
        appendLog(
          { ...latest, teams: [...latest.teams, team] },
          makeLog(
            actor,
            'team.created',
            `${team.teamCode} · ${team.teamName}`,
            `Team ID ${team.teamCode} assigned${team.venue ? ` · venue ${team.venue}` : ''}`,
          ),
        ),
      );
      return { ok: true, data: team };
    },
    [commit, refreshWorkspace],
  );

  const updateTeam = useCallback(
    async (input: UpdateTeamInput): Promise<ActionResult<Team>> => {
      const { teamId, actor } = input;
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can edit teams.' };

      if (isProduction) {
        const result = await callRpc<Team>('app_update_team', {
          p_team_id: teamId,
          p_team_name: input.teamName,
          p_venue: input.venue,
          p_start_time: input.startTime,
          p_completion_time: input.completionTime,
          p_total_duration: input.totalDuration,
          p_app_runs_properly: input.adjudication.appRunsProperly ?? null,
          p_work_log_verified: input.adjudication.workLogVerified ?? null,
          p_team_qualified: input.adjudication.teamQualified ?? null,
          p_remarks: input.adjudication.remarks,
          p_signature: input.adjudication.signature,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            teams: latest.teams.map((team) => (team.id === teamId ? result.data : team)),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const team = current.teams.find((item) => item.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };

      const cleanName = normalizeWhitespace(input.teamName);
      const venue = normalizeWhitespace(input.venue);
      const startTime = normalizeWhitespace(input.startTime);
      const completionTime = normalizeWhitespace(input.completionTime);
      const totalDuration = normalizeWhitespace(input.totalDuration);
      const remarks = normalizeWhitespace(input.adjudication.remarks);
      const signature = normalizeWhitespace(input.adjudication.signature);

      if (cleanName.length < 2) return { ok: false, error: 'Enter a team name with at least 2 characters.' };
      if (cleanName.length > 60) return { ok: false, error: 'Keep the team name under 60 characters.' };
      if (
        current.teams.some(
          (item) => item.id !== teamId && item.teamName.toLowerCase() === cleanName.toLowerCase(),
        )
      ) {
        return { ok: false, error: 'A team with this name already exists.' };
      }
      if (venue.length > 60) return { ok: false, error: 'Keep the venue under 60 characters.' };
      if (startTime.length > 20) return { ok: false, error: 'Keep the start time under 20 characters (e.g. 09:00).' };
      if (completionTime.length > 20) {
        return { ok: false, error: 'Keep the completion time under 20 characters (e.g. 21:00).' };
      }
      if (totalDuration.length > 30) {
        return { ok: false, error: 'Keep the total duration under 30 characters (e.g. 12h 00m).' };
      }
      if (remarks.length > 400) return { ok: false, error: 'Keep the adjudicator remarks under 400 characters.' };
      if (signature.length > 80) return { ok: false, error: 'Keep the signature under 80 characters.' };

      const adjudication: TeamAdjudication = {
        appRunsProperly: input.adjudication.appRunsProperly ?? null,
        workLogVerified: input.adjudication.workLogVerified ?? null,
        teamQualified: input.adjudication.teamQualified ?? null,
        remarks,
        signature,
      };

      const changes: string[] = [];
      if (cleanName !== team.teamName) changes.push(`Renamed from “${team.teamName}”`);
      if (venue !== team.venue) changes.push(venue ? `Venue set to ${venue}` : 'Venue cleared');
      if (
        startTime !== team.startTime ||
        completionTime !== team.completionTime ||
        totalDuration !== team.totalDuration
      ) {
        changes.push('Schedule updated');
      }
      if (
        adjudication.appRunsProperly !== team.adjudication.appRunsProperly ||
        adjudication.workLogVerified !== team.adjudication.workLogVerified ||
        adjudication.teamQualified !== team.adjudication.teamQualified ||
        adjudication.remarks !== team.adjudication.remarks ||
        adjudication.signature !== team.adjudication.signature
      ) {
        changes.push('Adjudication updated');
      }
      if (changes.length === 0) return { ok: true, data: team };

      const updated: Team = {
        ...team,
        teamName: cleanName,
        venue,
        startTime,
        completionTime,
        totalDuration,
        adjudication,
      };
      commit((latest) =>
        appendLog(
          {
            ...latest,
            teams: latest.teams.map((item) => (item.id === teamId ? updated : item)),
          },
          makeLog(
            actor,
            'team.updated',
            `${team.teamCode} · ${updated.teamName}`,
            changes.join(' · '),
          ),
        ),
      );
      return { ok: true, data: updated };
    },
    [commit, refreshWorkspace],
  );


  const deleteTeam = useCallback(
    async ({ teamId, actor }: DeleteTeamInput): Promise<ActionResult> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can delete teams.' };

      if (isProduction) {
        const result = await callRpc<{ ok: boolean }>('app_delete_team', { p_team_id: teamId });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            teams: latest.teams.filter((item) => item.id !== teamId),
            students: latest.students.filter((student) => student.teamId !== teamId),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: undefined };
      }

      const team = current.teams.find((item) => item.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      if (current.submissions.some((submission) => submission.teamId === teamId)) {
        return {
          ok: false,
          error:
            'This team already has a repository submission. Delete is disabled to preserve verification records.',
        };
      }
      const removedCount = current.students.filter((student) => student.teamId === teamId).length;

      commit((latest) =>
        appendLog(
          {
            ...latest,
            teams: latest.teams.filter((item) => item.id !== teamId),
            students: latest.students.filter((student) => student.teamId !== teamId),
          },
          makeLog(
            actor,
            'team.deleted',
            `${team.teamCode} · ${team.teamName}`,
            `${removedCount} student record${removedCount === 1 ? '' : 's'} removed`,
          ),
        ),
      );
      return { ok: true, data: undefined };
    },
    [commit, refreshWorkspace],
  );

  // ---------------------------------------------------------------------------------------
  // Students
  // ---------------------------------------------------------------------------------------

  const addStudent = useCallback(
    async (input: AddStudentInput): Promise<ActionResult<Student>> => {
      const { teamId, actor } = input;
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can register students.' };

      if (isProduction) {
        const result = await callFunction<Student>('admin-students', {
          action: 'add',
          teamId,
          name: input.name,
          enrollmentNumber: input.enrollmentNumber,
          email: input.email ?? '',
          department: input.department ?? '',
          chestNumber: input.chestNumber ?? '',
          appTitle: input.appTitle ?? '',
          appDescription: input.appDescription ?? '',
          certificateRequired: input.certificateRequired ?? null,
          paid: input.paid ?? null,
          githubUsername: input.githubUsername ?? '',
          makeLeader: input.makeLeader === true,
        });
        if (!result.ok) return result;
        const student = result.data;
        const latest = dbRef.current;
        if (latest) {
          const nextStudents = latest.students.map((member) =>
            student.role === 'leader' && member.teamId === teamId && member.role === 'leader'
              ? { ...member, role: 'member' as StudentRole }
              : member,
          );
          if (!nextStudents.some((member) => member.id === student.id)) {
            nextStudents.push(student);
          }
          dbRef.current = { ...latest, students: nextStudents };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: student };
      }

      const team = current.teams.find((item) => item.id === teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      const roster = current.students.filter((student) => student.teamId === teamId);
      if (roster.length >= current.settings.maxMembersPerTeam) {
        return {
          ok: false,
          error: `${team.teamCode} already has ${current.settings.maxMembersPerTeam} students. Remove a member before adding another.`,
        };
      }

      const name = normalizeWhitespace(input.name);
      const enrollmentNumber = normalizeEnrollment(input.enrollmentNumber);
      const rawEmail = (input.email ?? '').trim().toLowerCase();
      const email = rawEmail || (enrollmentNumber ? emailForEnrollment(enrollmentNumber) : '');
      const department = normalizeWhitespace(input.department ?? '');
      const chestInput = normalizeWhitespace(input.chestNumber ?? '');
      const appTitle = normalizeWhitespace(input.appTitle ?? '');
      const appDescription = normalizeWhitespace(input.appDescription ?? '');
      const github = (input.githubUsername ?? '').trim().replace(/^@+/, '');

      if (name.length < 2) return { ok: false, error: 'Enter the student’s full name.' };
      if (name.length > 70) return { ok: false, error: 'Keep the student name under 70 characters.' };
      if (!enrollmentNumber) return { ok: false, error: 'Enter the student’s enrollment number.' };
      if (!isValidEnrollmentNumber(enrollmentNumber)) {
        return {
          ok: false,
          error: 'Enter a valid enrollment number (3–20 letters, numbers, or single hyphens).',
        };
      }
      if (
        current.students.some(
          (student) => normalizeEnrollment(student.enrollmentNumber) === enrollmentNumber,
        )
      ) {
        return { ok: false, error: 'This enrollment number is already registered to another student.' };
      }
      if (!isValidEmail(email)) return { ok: false, error: 'Enter a valid email address, like name@campus.edu.' };
      if (current.students.some((student) => student.email.toLowerCase() === email)) {
        return { ok: false, error: 'This email is already registered to another student.' };
      }
      if (current.admins.some((admin) => admin.email.toLowerCase() === email)) {
        return { ok: false, error: 'That email belongs to an organizer account.' };
      }
      if (department.length > 60) return { ok: false, error: 'Keep the department under 60 characters.' };
      if (appTitle.length > 80) return { ok: false, error: 'Keep the app title under 80 characters.' };
      if (appDescription.length > 200) {
        return { ok: false, error: 'Keep the app description under 200 characters.' };
      }
      if (chestInput.length > 16) return { ok: false, error: 'Keep the chest number under 16 characters.' };
      if (
        chestInput &&
        current.students.some(
          (student) => student.chestNumber.trim().toLowerCase() === chestInput.toLowerCase(),
        )
      ) {
        return { ok: false, error: 'This chest number is already assigned to another student.' };
      }
      if (github) {
        if (!isValidGitHubUsername(github)) {
          return {
            ok: false,
            error: 'Enter a valid GitHub username (letters, numbers, and single hyphens), or leave it blank.',
          };
        }
        if (
          current.students.some(
            (student) => student.githubUsername.toLowerCase() === github.toLowerCase(),
          )
        ) {
          return { ok: false, error: 'This GitHub username is already registered to another student.' };
        }
      }

      const passwordHash = await hashPassword(DEFAULT_STUDENT_PASSWORD);
      const latest = dbRef.current;
      if (!latest) return { ok: false, error: 'Workspace is still loading. Try again.' };
      const latestRoster = latest.students.filter((student) => student.teamId === teamId);
      if (latestRoster.length >= latest.settings.maxMembersPerTeam) {
        return { ok: false, error: `${team.teamCode} is already at full roster.` };
      }
      if (
        latest.students.some(
          (student) => normalizeEnrollment(student.enrollmentNumber) === enrollmentNumber,
        )
      ) {
        return { ok: false, error: 'This enrollment number is already registered to another student.' };
      }
      if (latest.students.some((student) => student.email.toLowerCase() === email)) {
        return { ok: false, error: 'This email is already registered to another student.' };
      }
      if (
        github &&
        latest.students.some((student) => student.githubUsername.toLowerCase() === github.toLowerCase())
      ) {
        return { ok: false, error: 'This GitHub username is already registered to another student.' };
      }

      const chestNumber =
        chestInput ||
        String(nextNumberValue(normalizeChestNumbers(latest.students))).padStart(3, '0');
      const serialNumber = nextNumberValue(latest.students.map((student) => student.serialNumber));
      const makeLeader = input.makeLeader === true || latestRoster.length === 0;
      const student: Student = {
        id: newId('student'),
        teamId,
        serialNumber,
        name,
        enrollmentNumber,
        email,
        department,
        chestNumber,
        appTitle,
        appDescription,
        certificateRequired: input.certificateRequired ?? null,
        paid: input.paid ?? null,
        githubUsername: github,
        role: makeLeader ? 'leader' : 'member',
        passwordHash,
        createdAt: new Date().toISOString(),
      };

      const previousLeader = makeLeader
        ? latestRoster.find((member) => member.role === 'leader')
        : undefined;

      commit((state) => {
        const updatedStudents = state.students.map((member) => {
          if (student.role === 'leader' && member.teamId === teamId && member.role === 'leader') {
            return { ...member, role: 'member' as StudentRole };
          }
          return member;
        });
        let next: Db = { ...state, students: [...updatedStudents, student] };
        next = appendLog(
          next,
          makeLog(
            actor,
            'student.registered',
            `${team.teamCode} · ${student.name}`,
            `SL ${student.serialNumber} · ${student.enrollmentNumber} · ${
              student.department || 'No department'
            } · chest ${student.chestNumber}${student.githubUsername ? ` · @${student.githubUsername}` : ''}${
              makeLeader ? ' · Team leader' : ''
            }`,
          ),
        );
        if (previousLeader) {
          next = appendLog(
            next,
            makeLog(
              actor,
              'student.leader_changed',
              `${team.teamCode} · ${student.name}`,
              `${student.name} is now team leader; ${previousLeader.name} became a member`,
            ),
          );
        }
        return next;
      });

      return { ok: true, data: student };
    },
    [commit, refreshWorkspace],
  );

  const removeStudent = useCallback(
    async ({ studentId, actor }: StudentActionInput): Promise<ActionResult> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can remove students.' };

      if (isProduction) {
        const result = await callFunction<{ userId: string | null; teamId: string; name: string }>(
          'admin-students',
          { action: 'remove', studentId },
        );
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            students: latest.students.filter((item) => item.id !== studentId),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: undefined };
      }

      const student = current.students.find((item) => item.id === studentId);
      if (!student) return { ok: false, error: 'Student not found.' };
      const team = current.teams.find((item) => item.id === student.teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      const roster = current.students.filter((item) => item.teamId === student.teamId);
      if (student.role === 'leader' && roster.length > 1) {
        return {
          ok: false,
          error: 'Promote another student to team leader before removing the current leader.',
        };
      }
      if (
        current.submissions.some(
          (submission) => submissionOwnerId(submission) === student.id,
        )
      ) {
        return {
          ok: false,
          error:
            'This student already has a repository submission. Remove is disabled to preserve verification records.',
        };
      }

      commit((latest) =>
        appendLog(
          {
            ...latest,
            students: latest.students.filter((item) => item.id !== studentId),
          },
          makeLog(
            actor,
            'student.removed',
            `${team.teamCode} · ${student.name}`,
            `${student.enrollmentNumber} · ${student.email}`,
          ),
        ),
      );
      return { ok: true, data: undefined };
    },
    [commit, refreshWorkspace],
  );

  const promoteToLeader = useCallback(
    async ({ studentId, actor }: StudentActionInput): Promise<ActionResult> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can change team leadership.' };

      if (isProduction) {
        const result = await callRpc<{ ok: boolean }>('app_promote_leader', {
          p_student_id: studentId,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        const target = latest?.students.find((item) => item.id === studentId);
        if (latest && target) {
          dbRef.current = {
            ...latest,
            students: latest.students.map((item) => {
              if (item.teamId !== target.teamId) return item;
              return { ...item, role: item.id === studentId ? 'leader' : 'member' };
            }),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: undefined };
      }

      const student = current.students.find((item) => item.id === studentId);
      if (!student) return { ok: false, error: 'Student not found.' };
      if (student.role === 'leader') return { ok: true, data: undefined };
      const team = current.teams.find((item) => item.id === student.teamId);
      if (!team) return { ok: false, error: 'Team not found.' };
      const previousLeader = current.students.find(
        (item) => item.teamId === student.teamId && item.role === 'leader',
      );

      commit((latest) =>
        appendLog(
          {
            ...latest,
            students: latest.students.map((item) => {
              if (item.teamId !== student.teamId) return item;
              return { ...item, role: item.id === studentId ? 'leader' : 'member' };
            }),
          },
          makeLog(
            actor,
            'student.leader_changed',
            `${team.teamCode} · ${student.name}`,
            previousLeader
              ? `${student.name} is now team leader; ${previousLeader.name} became a member`
              : `${student.name} is now team leader`,
          ),
        ),
      );
      return { ok: true, data: undefined };
    },
    [commit, refreshWorkspace],
  );

  // ---------------------------------------------------------------------------------------
  // Excel import
  // ---------------------------------------------------------------------------------------

  const importTeams = useCallback(
    async ({ rows, actor }: ImportTeamsInput): Promise<ActionResult<TeamImportResult>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can import teams.' };
      if (rows.length === 0) return { ok: false, error: 'There are no student rows to import.' };

      if (isProduction) {
        const plan = planTeamImport(current, rows);
        const readyRows = plan.rows.filter((item) => item.issues.length === 0);
        if (readyRows.length === 0) {
          return {
            ok: false,
            error:
              'No valid rows are ready to import. Fix the issues listed in the preview and try again.',
          };
        }

        const now = Date.now();
        const newTeams = plan.newTeams.map((item, index) => ({
          id: newId('team'),
          key: item.key,
          teamCode: item.code,
          teamNumber: item.teamNumber,
          teamName: item.name,
          createdAt: new Date(now + index).toISOString(),
        }));
        const teamIdByKey = new Map(newTeams.map((team) => [team.key, team.id]));
        const createdTeamKeys = new Set<string>();
        const existingTeamsUpdated = new Set<string>();
        let studentsAdded = 0;
        let firstError: string | null = null;

        for (let start = 0; start < readyRows.length; start += IMPORT_CHUNK_SIZE) {
          const chunk = readyRows.slice(start, start + IMPORT_CHUNK_SIZE);
          const payloadRows: Array<Record<string, unknown>> = [];
          const referencedTeamKeys = new Set<string>();

          for (const item of chunk) {
            const teamId = item.teamIsNew ? teamIdByKey.get(item.teamKey) : item.teamId;
            if (!teamId) continue;
            if (item.teamIsNew) referencedTeamKeys.add(item.teamKey);
            payloadRows.push({
              teamId,
              name: normalizeWhitespace(item.row.name),
              enrollmentNumber: item.enrollmentNumber,
              email: item.email,
              department: item.department,
              chestNumber: item.chestNumber,
              appTitle: item.appTitle,
              appDescription: item.appDescription,
              certificateRequired: item.certificateRequired,
              paid: item.paid,
              githubUsername: item.github,
              role: item.effectiveRole,
            });
          }
          if (payloadRows.length === 0) continue;

          // Only send new teams that have not been created by an earlier chunk yet.
          const pendingTeams = newTeams.filter(
            (team) => referencedTeamKeys.has(team.key) && !createdTeamKeys.has(team.key),
          );
          const payloadTeams = pendingTeams.map((team) => ({
            id: team.id,
            teamCode: team.teamCode,
            teamNumber: team.teamNumber,
            teamName: team.teamName,
          }));

          const result = await callFunction<{ teamsCreated: number; studentsAdded: number }>(
            'admin-import',
            { teams: payloadTeams, rows: payloadRows },
          );
          if (!result.ok) {
            firstError = result.error;
            break;
          }
          for (const team of pendingTeams) createdTeamKeys.add(team.key);
          for (const item of chunk) {
            if (!item.teamIsNew && item.teamId) existingTeamsUpdated.add(item.teamId);
          }
          studentsAdded += result.data.studentsAdded;
        }

        await refreshWorkspace({ silent: true });

        if (firstError) {
          const saved = studentsAdded > 0 || createdTeamKeys.size > 0;
          return {
            ok: false,
            error: saved
              ? `Import stopped partway: ${studentsAdded} student${studentsAdded === 1 ? '' : 's'} and ${createdTeamKeys.size} team${createdTeamKeys.size === 1 ? '' : 's'} were saved before the error. ${firstError}`
              : firstError,
          };
        }

        return {
          ok: true,
          data: {
            teamsCreated: createdTeamKeys.size,
            existingTeamsUpdated: existingTeamsUpdated.size,
            studentsAdded,
            skippedRows: rows.length - studentsAdded,
          },
        };
      }

      // Hash once: every imported student starts with the same default password.
      const passwordHash = await hashPassword(DEFAULT_STUDENT_PASSWORD);
      const latest = dbRef.current;
      if (!latest) return { ok: false, error: 'Workspace is still loading. Try again.' };

      // Validate against the latest workspace at commit time, not just in the preview.
      const plan = planTeamImport(latest, rows);
      const readyRows = plan.rows.filter((item) => item.issues.length === 0);
      if (readyRows.length === 0) {
        return {
          ok: false,
          error:
            'No valid rows are ready to import. Fix the issues listed in the preview and try again.',
        };
      }

      const now = new Date().toISOString();
      const teamIdByKey = new Map<string, string>();
      const createdTeams: Team[] = plan.newTeams.map((item) => {
        const team: Team = {
          id: newId('team'),
          teamCode: item.code,
          teamNumber: item.teamNumber,
          teamName: item.name,
          venue: '',
          startTime: '',
          completionTime: '',
          totalDuration: '',
          adjudication: emptyAdjudication(),
          createdAt: now,
        };
        teamIdByKey.set(item.key, team.id);
        return team;
      });

      const leaderTeamIds = new Set<string>();
      const updatedExistingTeamIds = new Set<string>();
      const newStudents: Student[] = [];
      let nextSerial = nextNumberValue(latest.students.map((student) => student.serialNumber));

      for (const item of readyRows) {
        const teamId = item.teamIsNew ? teamIdByKey.get(item.teamKey) : item.teamId;
        if (!teamId) continue;
        if (!item.teamIsNew) updatedExistingTeamIds.add(teamId);
        if (item.effectiveRole === 'leader') leaderTeamIds.add(teamId);
        newStudents.push({
          id: newId('student'),
          teamId,
          serialNumber: nextSerial,
          name: normalizeWhitespace(item.row.name),
          enrollmentNumber: item.enrollmentNumber,
          email: item.email,
          department: item.department,
          chestNumber: item.chestNumber,
          appTitle: item.appTitle,
          appDescription: item.appDescription,
          certificateRequired: item.certificateRequired,
          paid: item.paid,
          githubUsername: item.github,
          role: item.effectiveRole,
          passwordHash,
          createdAt: now,
        });
        nextSerial += 1;
      }

      const skippedRows = rows.length - newStudents.length;
      const summary = [
        ...(createdTeams.length > 0
          ? [`${createdTeams.length} team${createdTeams.length === 1 ? '' : 's'} created`]
          : []),
        ...(updatedExistingTeamIds.size > 0
          ? [
              `${updatedExistingTeamIds.size} existing team${updatedExistingTeamIds.size === 1 ? '' : 's'} updated`,
            ]
          : []),
        `${newStudents.length} student${newStudents.length === 1 ? '' : 's'} registered`,
        ...(skippedRows > 0 ? [`${skippedRows} row${skippedRows === 1 ? '' : 's'} skipped`] : []),
      ];
      const firstCode = createdTeams[0]?.teamCode;
      const lastCode = createdTeams[createdTeams.length - 1]?.teamCode;
      const target =
        firstCode && lastCode
          ? `Excel import · ${firstCode}${createdTeams.length > 1 ? `–${lastCode}` : ''}`
          : 'Excel import · existing teams';

      commit((state) => {
        // A new leader added to an existing team replaces whoever led it before.
        const students = state.students.map((student) =>
          student.role === 'leader' && leaderTeamIds.has(student.teamId)
            ? { ...student, role: 'member' as StudentRole }
            : student,
        );
        return appendLog(
          {
            ...state,
            teams: [...state.teams, ...createdTeams],
            students: [...students, ...newStudents],
          },
          makeLog(actor, 'teams.imported', target, summary.join(' · ')),
        );
      });

      return {
        ok: true,
        data: {
          teamsCreated: createdTeams.length,
          existingTeamsUpdated: updatedExistingTeamIds.size,
          studentsAdded: newStudents.length,
          skippedRows,
        },
      };
    },
    [commit, refreshWorkspace],
  );

  // ---------------------------------------------------------------------------------------
  // Student repository submission
  // ---------------------------------------------------------------------------------------

  const submitRepository = useCallback(
    async (input: SubmitRepositoryInput): Promise<ActionResult<Submission>> => {
      const { studentId, rawUrl, actor } = input;
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };

      const student = current.students.find((item) => item.id === studentId);
      if (!student) return { ok: false, error: 'Student not found.' };
      if (actor.id !== student.id || (actor.role !== 'student' && actor.role !== 'student_leader')) {
        return { ok: false, error: 'You can only submit a repository for your own student account.' };
      }
      const team = current.teams.find((item) => item.id === student.teamId);
      if (!team) return { ok: false, error: 'Team not found.' };

      const existing = current.submissions.find(
        (submission) => submissionOwnerId(submission) === studentId,
      );
      if (existing?.status === 'verified') {
        return {
          ok: false,
          error: 'Your repository is already verified. Ask an organizer to reopen it if something needs to change.',
        };
      }
      if (existing?.locked) {
        return {
          ok: false,
          error: 'Your submission is locked by the event team. Ask an organizer to unlock it before resubmitting.',
        };
      }

      const keepLogIds = input.keepLogIds ?? [];
      const validatedNewLogs: KeyLogFile[] = [];
      for (const log of input.newLogs ?? []) {
        const checked = validateKeyLog(log);
        if (!checked.ok) return { ok: false, error: checked.error };
        validatedNewLogs.push(checked.data);
      }
      if (new Set(keepLogIds).size !== keepLogIds.length) {
        return { ok: false, error: 'Invalid key log selection.' };
      }
      if (keepLogIds.length + validatedNewLogs.length > KEY_LOG_MAX_FILES) {
        return {
          ok: false,
          error: `You can attach up to ${KEY_LOG_MAX_FILES} key log files per submission.`,
        };
      }

      if (isProduction) {
        const result = await callFunction<{ submission: Submission }>('submit-repository', {
          studentId,
          rawUrl,
          keepLogIds,
          newLogs: validatedNewLogs.map((log) => ({ name: log.name, content: log.content })),
        });
        if (!result.ok) return result;
        const submission = result.data.submission;
        const latest = dbRef.current;
        if (latest) {
          const others = latest.submissions.filter(
            (item) => submissionOwnerId(item) !== studentId && item.id !== submission.id,
          );
          const nextStudents = latest.students.map((item) =>
            item.id === studentId && !item.githubUsername
              ? { ...item, githubUsername: submission.repoOwner }
              : item,
          );
          dbRef.current = {
            ...latest,
            students: nextStudents,
            submissions: [...others, submission],
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: submission };
      }

      // ---- Offline demo path -----------------------------------------------------------
      const existingLogs = existing?.keyLogs ?? [];
      for (const keepId of keepLogIds) {
        if (!existingLogs.some((log) => log.id === keepId)) {
          return { ok: false, error: 'Invalid key log selection.' };
        }
      }
      const keptLogs: KeyLogMeta[] = existingLogs
        .filter((log) => keepLogIds.includes(log.id))
        .map((log) => {
          const checked = validateKeyLog({
            id: log.id,
            name: log.name,
            size: log.size,
            uploadedAt: log.uploadedAt,
            content: log.content ?? '',
          });
          return checked.ok ? checked.data : log;
        });
      const keyLogs: KeyLogMeta[] = [...keptLogs, ...validatedNewLogs];

      if (!takeSubmitAttempt(studentId)) {
        return {
          ok: false,
          error: 'Too many submission attempts. Wait a minute, then try again.',
        };
      }

      const parsed = parseGitHubRepoUrl(rawUrl);
      if (!parsed) {
        return {
          ok: false,
          error:
            'That doesn’t look like a GitHub repository link. Use the format https://github.com/owner/repository.',
        };
      }

      const duplicate = findDuplicateRepo(
        current,
        studentId,
        `${parsed.owner}/${parsed.repo}`,
      );
      if (duplicate) {
        const ownerLabel = duplicateRepoOwner(current, duplicate);
        commit((latest) =>
          appendLog(
            latest,
            makeLog(
              actor,
              'submission.duplicate_blocked',
              `${team.teamCode} · ${parsed.owner}/${parsed.repo}`,
              `Repository is already registered to ${ownerLabel}`,
            ),
          ),
        );
        return {
          ok: false,
          error: `This repository is already registered to ${ownerLabel}. Every student needs their own repository.`,
        };
      }

      const validation = await validateGitHubRepository(parsed);
      if (!validation.ok) return { ok: false, error: validation.error };

      const latest = dbRef.current;
      if (!latest) return { ok: false, error: 'Workspace is still loading. Try again.' };
      const latestStudent = latest.students.find((item) => item.id === studentId);
      const latestTeam = latestStudent
        ? latest.teams.find((item) => item.id === latestStudent.teamId)
        : undefined;
      if (!latestTeam || !latestStudent) {
        return {
          ok: false,
          error: 'Your student record changed while you were submitting. Refresh and try again.',
        };
      }
      const latestExisting = latest.submissions.find(
        (submission) => submissionOwnerId(submission) === studentId,
      );
      if (latestExisting?.status === 'verified') {
        return { ok: false, error: 'Your repository was just verified and can no longer be changed.' };
      }
      if (latestExisting?.locked) {
        return { ok: false, error: 'Your submission was just locked by an organizer.' };
      }
      const data = validation.data;
      const takenNow = findDuplicateRepo(latest, studentId, data.fullName);
      if (takenNow) {
        return {
          ok: false,
          error: `This repository is already registered to ${duplicateRepoOwner(latest, takenNow)}. Every student needs their own repository.`,
        };
      }

      const now = new Date().toISOString();
      const submission: Submission = {
        id: latestExisting?.id ?? `submission-${latestTeam.teamCode}-${latestStudent.id}`,
        teamId: latestTeam.id,
        studentId: latestStudent.id,
        repositoryUrl: data.htmlUrl,
        repoOwner: data.owner,
        repoName: data.name,
        repoFullName: data.fullName,
        description: data.description,
        defaultBranch: data.defaultBranch,
        commitSha: data.commitSha,
        commitMessage: data.commitMessage,
        commitAuthor: data.commitAuthor,
        commitDate: data.commitDate,
        language: data.language,
        stars: data.stars,
        forks: data.forks,
        openIssues: data.openIssues,
        htmlUrl: data.htmlUrl,
        status: 'pending',
        locked: false,
        submittedBy: latestStudent.id,
        submittedAt: now,
        updatedAt: now,
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: null,
        verifiedBy: null,
        verifiedAt: null,
        checks: {
          urlFormat: true,
          repoFound: true,
          publicAccess: true,
          defaultBranchFound: Boolean(data.defaultBranch),
          latestCommitFound: Boolean(data.commitSha),
          uniqueRepo: true,
        },
        keyLogs,
      };

      const linksGithub = !latestStudent.githubUsername;
      commit((state) => {
        const nextSubmissions = latestExisting
          ? state.submissions.map((item) => (item.id === latestExisting.id ? submission : item))
          : [...state.submissions, submission];
        // First submission links the student's profile to the GitHub account that owns the repo.
        const nextStudents = linksGithub
          ? state.students.map((item) =>
              item.id === latestStudent.id && !item.githubUsername
                ? { ...item, githubUsername: data.owner }
                : item,
            )
          : state.students;
        return appendLog(
          { ...state, students: nextStudents, submissions: nextSubmissions },
          makeLog(
            actor,
            latestExisting ? 'submission.resubmitted' : 'submission.submitted',
            `${latestTeam.teamCode} · ${data.fullName}`,
            `${latestExisting ? 'Previous link replaced' : 'GitHub checks passed'} · ${data.defaultBranch} @ ${shortSha(data.commitSha)}${
              linksGithub ? ` · @${data.owner} linked to profile` : ''
            }${keyLogs.length > 0 ? ` · ${keyLogCountLabel(keyLogs.length)}` : ''}`,
          ),
        );
      });

      return { ok: true, data: submission };
    },
    [commit, refreshWorkspace],
  );

  // ---------------------------------------------------------------------------------------
  // Organizer review actions
  // ---------------------------------------------------------------------------------------

  const verifySubmission = useCallback(
    async ({ submissionId, actor }: ReviewInput): Promise<ActionResult<Submission>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can verify submissions.' };

      if (isProduction) {
        const result = await callRpc<Submission>('app_verify_submission', {
          p_submission_id: submissionId,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            submissions: latest.submissions.map((item) =>
              item.id === submissionId ? result.data : item,
            ),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const submission = current.submissions.find((item) => item.id === submissionId);
      if (!submission) return { ok: false, error: 'Submission not found.' };
      if (submission.status === 'verified') {
        return { ok: false, error: 'This submission is already verified.' };
      }
      const team = current.teams.find((item) => item.id === submission.teamId);
      const owner = current.students.find((item) => item.id === submissionOwnerId(submission));
      const now = new Date().toISOString();
      const updated: Submission = {
        ...submission,
        status: 'verified',
        verifiedAt: now,
        verifiedBy: actor.id,
        reviewedAt: now,
        reviewedBy: actor.id,
        reviewNote: null,
        updatedAt: now,
      };

      commit((state) =>
        appendLog(
          {
            ...state,
            submissions: state.submissions.map((item) =>
              item.id === submission.id ? updated : item,
            ),
          },
          makeLog(
            actor,
            'submission.verified',
            `${team?.teamCode ?? 'Team'} · ${submission.repoFullName}`,
            `Commit ${shortSha(submission.commitSha)} verified on ${submission.defaultBranch}${
              owner ? ` · ${owner.name}` : ''
            }`,
          ),
        ),
      );
      return { ok: true, data: updated };
    },
    [commit, refreshWorkspace],
  );


  const requestChanges = useCallback(
    async ({ submissionId, actor, note }: RequestChangesInput): Promise<ActionResult<Submission>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can request changes.' };

      if (isProduction) {
        const result = await callRpc<Submission>('app_request_changes', {
          p_submission_id: submissionId,
          p_note: note,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            submissions: latest.submissions.map((item) =>
              item.id === submissionId ? result.data : item,
            ),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const submission = current.submissions.find((item) => item.id === submissionId);
      if (!submission) return { ok: false, error: 'Submission not found.' };
      const cleanNote = normalizeWhitespace(note);
      if (cleanNote.length < 8) {
        return { ok: false, error: 'Add a short note so the student knows what to fix.' };
      }
      if (cleanNote.length > 500) {
        return { ok: false, error: 'Keep the note under 500 characters.' };
      }
      const team = current.teams.find((item) => item.id === submission.teamId);
      const owner = current.students.find((item) => item.id === submissionOwnerId(submission));
      const now = new Date().toISOString();
      const updated: Submission = {
        ...submission,
        status: 'changes_requested',
        reviewNote: cleanNote,
        reviewedAt: now,
        reviewedBy: actor.id,
        verifiedAt: null,
        verifiedBy: null,
        updatedAt: now,
      };

      commit((state) =>
        appendLog(
          {
            ...state,
            submissions: state.submissions.map((item) =>
              item.id === submission.id ? updated : item,
            ),
          },
          makeLog(
            actor,
            'submission.changes_requested',
            `${team?.teamCode ?? 'Team'} · ${submission.repoFullName}`,
            `${owner ? `${owner.name}: ` : ''}${cleanNote}`,
          ),
        ),
      );
      return { ok: true, data: updated };
    },
    [commit, refreshWorkspace],
  );


  const setSubmissionLock = useCallback(
    async ({ submissionId, actor, locked }: LockInput): Promise<ActionResult<Submission>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can lock submissions.' };

      if (isProduction) {
        const result = await callRpc<Submission>('app_set_submission_lock', {
          p_submission_id: submissionId,
          p_locked: locked,
        });
        if (!result.ok) return result;
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            submissions: latest.submissions.map((item) =>
              item.id === submissionId ? result.data : item,
            ),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const submission = current.submissions.find((item) => item.id === submissionId);
      if (!submission) return { ok: false, error: 'Submission not found.' };
      if (submission.locked === locked) return { ok: true, data: submission };
      const team = current.teams.find((item) => item.id === submission.teamId);
      const updated: Submission = {
        ...submission,
        locked,
        updatedAt: new Date().toISOString(),
      };

      commit((state) =>
        appendLog(
          {
            ...state,
            submissions: state.submissions.map((item) =>
              item.id === submission.id ? updated : item,
            ),
          },
          makeLog(
            actor,
            locked ? 'submission.locked' : 'submission.unlocked',
            `${team?.teamCode ?? 'Team'} · ${submission.repoFullName}`,
            locked
              ? 'Student can no longer change this repository link'
              : 'Student can update the repository link again',
          ),
        ),
      );
      return { ok: true, data: updated };
    },
    [commit, refreshWorkspace],
  );


  const clearSubmission = useCallback(
    async (
      submissionId: string,
      actor: LockInput['actor'],
    ): Promise<ActionResult<{ deletedId: string }>> => {
      const current = dbRef.current;
      if (!current) return { ok: false, error: 'Workspace is still loading. Try again.' };
      if (!isAdmin(actor)) return { ok: false, error: 'Only organizers can clear submissions.' };

      if (isProduction) {
        const result = await callRpc<{ deletedId: string; removedPaths?: string[] }>(
          'app_clear_submission',
          { p_submission_id: submissionId },
        );
        if (!result.ok) return result;
        if (result.data.removedPaths && result.data.removedPaths.length > 0) {
          await getSupabase().storage.from('key-logs').remove(result.data.removedPaths);
        }
        const latest = dbRef.current;
        if (latest) {
          dbRef.current = {
            ...latest,
            submissions: latest.submissions.filter((item) => item.id !== submissionId),
          };
          setDb(dbRef.current);
        }
        await refreshWorkspace({ silent: true });
        return { ok: true, data: result.data };
      }

      const submission = current.submissions.find((item) => item.id === submissionId);
      if (!submission) return { ok: false, error: 'Submission not found.' };
      const team = current.teams.find((item) => item.id === submission.teamId);

      commit((state) =>
        appendLog(
          {
            ...state,
            submissions: state.submissions.filter((item) => item.id !== submissionId),
          },
          makeLog(
            actor,
            'submission.cleared',
            `${team?.teamCode ?? 'Team'} · ${submission.repoFullName}`,
            'Cleared student submission',
          ),
        ),
      );
      return { ok: true, data: { deletedId: submissionId } };
    },
    [commit, refreshWorkspace],
  );

  const listAdjudicators = useCallback(async (): Promise<ActionResult<AdjudicatorAccount[]>> => {
    if (!isProduction) {
      return { ok: true, data: [] };
    }
    return callRpc<AdjudicatorAccount[]>('app_list_adjudicators', {});
  }, []);

  const createAdjudicator = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      assignedVenue: string;
    }): Promise<ActionResult<AdjudicatorAccount>> => {
      if (!isProduction) {
        return {
          ok: true,
          data: {
            id: `adj-${Date.now()}`,
            name: input.name,
            email: input.email,
            assignedVenue: input.assignedVenue,
            createdAt: new Date().toISOString(),
          },
        };
      }
      const res = await callFunction<AdjudicatorAccount>('admin-adjudicators', {
        action: 'create',
        ...input,
      });
      if (res.ok) await refreshWorkspace({ silent: true });
      return res;
    },
    [refreshWorkspace],
  );

  const updateAdjudicator = useCallback(
    async (input: {
      id: string;
      name: string;
      email: string;
      assignedVenue: string;
    }): Promise<ActionResult<AdjudicatorAccount>> => {
      if (!isProduction) {
        return {
          ok: true,
          data: { ...input, createdAt: new Date().toISOString() },
        };
      }
      const res = await callFunction<AdjudicatorAccount>('admin-adjudicators', {
        action: 'update',
        ...input,
      });
      if (res.ok) await refreshWorkspace({ silent: true });
      return res;
    },
    [refreshWorkspace],
  );

  const removeAdjudicator = useCallback(
    async (id: string): Promise<ActionResult<{ deletedId: string }>> => {
      if (!isProduction) {
        return { ok: true, data: { deletedId: id } };
      }
      const res = await callFunction<{ deletedId: string }>('admin-adjudicators', {
        action: 'remove',
        id,
      });
      if (res.ok) await refreshWorkspace({ silent: true });
      return res;
    },
    [refreshWorkspace],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      db,
      isLoading,
      authResolved,
      sessionUser,
      publicStats,
      workspaceError,
      refreshWorkspace,
      resetDemo,
      logAudit,
      createTeam,
      updateTeam,
      deleteTeam,
      addStudent,
      importTeams,
      removeStudent,
      promoteToLeader,
      submitRepository,
      verifySubmission,
      requestChanges,
      setSubmissionLock,
      clearSubmission,
      listAdjudicators,
      createAdjudicator,
      updateAdjudicator,
      removeAdjudicator,
    }),
    [
      db,
      isLoading,
      authResolved,
      sessionUser,
      publicStats,
      workspaceError,
      refreshWorkspace,
      resetDemo,
      logAudit,
      createTeam,
      updateTeam,
      deleteTeam,
      addStudent,
      importTeams,
      removeStudent,
      promoteToLeader,
      submitRepository,
      verifySubmission,
      requestChanges,
      setSubmissionLock,
      clearSubmission,
      listAdjudicators,
      createAdjudicator,
      updateAdjudicator,
      removeAdjudicator,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used inside <DataProvider>.');
  return context;
}
