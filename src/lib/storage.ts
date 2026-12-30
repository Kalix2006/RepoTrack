import { DB_VERSION, STORAGE_KEYS } from './constants';
import type { Db, KeyLogMeta, Student, Submission, Team, TeamAdjudication } from '../types';

export interface StoredSession {
  kind: 'admin' | 'adjudicator' | 'student';
  id: string;
}

export function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing or when the quota is full.
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors.
  }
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

function teamNumberFor(team: { teamCode?: string; teamNumber?: number }): number {
  if (typeof team.teamNumber === 'number' && Number.isFinite(team.teamNumber)) {
    return team.teamNumber;
  }
  const digits = Number.parseInt(String(team.teamCode ?? '').replace(/\D/g, ''), 10);
  return Number.isFinite(digits) ? digits : 0;
}

/**
 * Upgrades an older workspace in place so existing demos keep their teams, students and
 * submissions:
 *   - v1 → v2: one submission per team becomes the project record of the student who
 *     submitted it (or the team leader), and `keyLog` defaults to `null`.
 *   - v2 → v3: teams and students gain the master log-book columns (team number, venue,
 *     schedule, adjudication, SL no., enrollment, department, chest no., app details,
 *     certificate and fee flags), and event capacity is raised to the 300-team / 1,200-seat
 *     ceiling. Values that the old workspace never captured stay empty / `null`.
 */
function migrateDb(raw: Db): Db {
  if (raw.version === DB_VERSION) return raw;

  const needsV2 = raw.version === 1;
  const baseSubmissions: Submission[] = needsV2
    ? raw.submissions.map((item) => {
        const legacy = item as Submission & { studentId?: string };
        const owner =
          legacy.studentId ??
          (raw.students.some((student) => student.id === legacy.submittedBy)
            ? legacy.submittedBy
            : (raw.students.find(
                (student) => student.teamId === legacy.teamId && student.role === 'leader',
              )?.id ?? legacy.submittedBy));
        return {
          ...legacy,
          studentId: owner,
        };
      })
    : raw.submissions;
  const submissions: Submission[] = baseSubmissions.map(
    (item) => normalizeSubmissionKeyLogs(item).submission,
  );

  const usedEmails = new Set<string>();
  const students: Student[] = raw.students.map((item) => {
    const legacy = item as Student & {
      serialNumber?: number | null;
      enrollmentNumber?: string;
      department?: string;
      chestNumber?: string;
      appTitle?: string;
      appDescription?: string;
      certificateRequired?: boolean | null;
      paid?: boolean | null;
    };
    const email = String(legacy.email ?? '').toLowerCase();
    let enrollmentNumber =
      legacy.enrollmentNumber?.trim().toUpperCase() || email.split('@')[0]?.toUpperCase() || '';
    if (!enrollmentNumber) {
      const idTail = legacy.id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
      enrollmentNumber = `STUDENT-${idTail || 'LEGACY'}`;
    }
    let unique = enrollmentNumber;
    let suffix = 2;
    while (usedEmails.has(unique.toLowerCase())) {
      unique = `${enrollmentNumber}-${suffix}`;
      suffix += 1;
    }
    usedEmails.add(unique.toLowerCase());
    return {
      ...legacy,
      serialNumber: legacy.serialNumber ?? null,
      enrollmentNumber: unique,
      department: legacy.department ?? '',
      chestNumber: legacy.chestNumber ?? '',
      appTitle: legacy.appTitle ?? '',
      appDescription: legacy.appDescription ?? '',
      certificateRequired: legacy.certificateRequired ?? null,
      paid: legacy.paid ?? null,
      githubUsername: legacy.githubUsername ?? '',
    };
  });

  const teams: Team[] = raw.teams.map((item) => {
    const legacy = item as Team & {
      teamNumber?: number;
      venue?: string;
      startTime?: string;
      completionTime?: string;
      totalDuration?: string;
      adjudication?: Partial<TeamAdjudication>;
    };
    return {
      ...legacy,
      teamNumber: teamNumberFor(legacy),
      venue: legacy.venue ?? '',
      startTime: legacy.startTime ?? '',
      completionTime: legacy.completionTime ?? '',
      totalDuration: legacy.totalDuration ?? '',
      adjudication: { ...emptyAdjudication(), ...(legacy.adjudication ?? {}) },
    };
  });

  const settings = {
    ...raw.settings,
    eventName:
      'Most Mobile Applications Developed with AI Assistance by a Team in 12 Hours',
    shortName: 'World Record Attempt',
    organiser: 'School of Computing Sciences',
    edition: 'Official Log Book · 2026',
    maxTeams: Math.max(raw.settings.maxTeams ?? 0, 300),
    maxStudents: Math.max(raw.settings.maxStudents ?? 0, 1200),
  };

  return { ...raw, version: DB_VERSION, settings, teams, students, submissions };
}

type LegacySubmission = Submission & {
  keyLog?: { name?: string; size?: number; content?: string; uploadedAt?: string; id?: string } | null;
  keyLogs?: KeyLogMeta[];
};

/**
 * Key logs moved from a single `keyLog` object to a `keyLogs` array (up to 4 files).
 * Older demo snapshots keep their inline content, with a deterministic id so removals
 * stay stable across reloads.
 */
export function normalizeSubmissionKeyLogs(submission: Submission): {
  submission: Submission;
  changed: boolean;
} {
  const legacy = submission as LegacySubmission;
  const hasKeyLogField = Object.prototype.hasOwnProperty.call(legacy, 'keyLog');
  if (Array.isArray(legacy.keyLogs)) {
    if (!hasKeyLogField) {
      return {
        submission: {
          ...legacy,
          keyLogs: legacy.keyLogs.map((log, index) => ({
            ...log,
            id:
              typeof log.id === 'string' && log.id
                ? log.id
                : `log-legacy-${legacy.id}-${index}`,
          })),
        },
        changed: false,
      };
    }
    const { keyLog: _drop, ...rest } = legacy;
    return {
      submission: {
        ...(rest as Submission),
        keyLogs: legacy.keyLogs.map((log, index) => ({
          ...log,
          id:
            typeof log.id === 'string' && log.id
              ? log.id
              : `log-legacy-${legacy.id}-${index}`,
        })),
      },
      changed: true,
    };
  }

  const single = legacy.keyLog ?? null;
  const keyLogs: KeyLogMeta[] = [];
  if (single && typeof single === 'object' && typeof single.name === 'string') {
    keyLogs.push({
      id:
        typeof single.id === 'string' && single.id
          ? single.id
          : `log-legacy-${legacy.id}-0`,
      name: single.name,
      size: typeof single.size === 'number' ? single.size : 0,
      uploadedAt: typeof single.uploadedAt === 'string' ? single.uploadedAt : '',
      ...(typeof single.content === 'string' ? { content: single.content } : {}),
    });
  }
  const { keyLog: _drop, ...rest } = legacy;
  return {
    submission: { ...(rest as Submission), keyLogs },
    changed: true,
  };
}

/**
 * A version-3 workspace must carry the master log-book columns. Older preview builds once
 * stamped version 3 on the legacy 18-team demo workspace without those fields; such a
 * document would crash sign-in and roster views, so it is treated as stale demo data.
 */
function isCompleteV3(db: Db): boolean {
  const settings = db.settings as Partial<Db['settings']> | undefined;
  if (
    !settings ||
    typeof settings.eventName !== 'string' ||
    typeof settings.shortName !== 'string' ||
    typeof settings.organiser !== 'string' ||
    typeof settings.edition !== 'string' ||
    typeof settings.maxTeams !== 'number' ||
    typeof settings.maxStudents !== 'number' ||
    typeof settings.maxMembersPerTeam !== 'number'
  ) {
    return false;
  }
  const adminsOk = db.admins.every(
    (admin) =>
      admin &&
      typeof admin.id === 'string' &&
      typeof admin.email === 'string' &&
      typeof admin.passwordHash === 'string',
  );
  const teamsOk = db.teams.every((team) => {
    const adjudication = team?.adjudication as Partial<TeamAdjudication> | undefined;
    return (
      team &&
      typeof team.id === 'string' &&
      typeof team.teamCode === 'string' &&
      typeof team.teamName === 'string' &&
      typeof team.teamNumber === 'number' &&
      typeof team.venue === 'string' &&
      typeof team.startTime === 'string' &&
      typeof team.completionTime === 'string' &&
      typeof team.totalDuration === 'string' &&
      adjudication !== null &&
      typeof adjudication === 'object' &&
      typeof adjudication.remarks === 'string' &&
      typeof adjudication.signature === 'string' &&
      'appRunsProperly' in adjudication &&
      'workLogVerified' in adjudication &&
      'teamQualified' in adjudication
    );
  });
  const studentsOk = db.students.every(
    (student) =>
      student &&
      typeof student.id === 'string' &&
      typeof student.teamId === 'string' &&
      typeof student.name === 'string' &&
      typeof student.email === 'string' &&
      typeof student.enrollmentNumber === 'string' &&
      student.enrollmentNumber.length > 0 &&
      typeof student.githubUsername === 'string' &&
      typeof student.department === 'string' &&
      typeof student.chestNumber === 'string' &&
      typeof student.appTitle === 'string' &&
      typeof student.appDescription === 'string' &&
      typeof student.passwordHash === 'string' &&
      'serialNumber' in student &&
      'certificateRequired' in student &&
      'paid' in student,
  );
  return adminsOk && teamsOk && studentsOk;
}

function discardStaleWorkspace(): void {
  removeKey(STORAGE_KEYS.db);
  removeKey(STORAGE_KEYS.session);
  removeKey(STORAGE_KEYS.loginAttempts);
  removeKey(STORAGE_KEYS.submitAttempts);
}

export function loadDb(): Db | null {
  const db = readJson<Db>(STORAGE_KEYS.db);
  if (!db) return null;
  if (db.version !== 1 && db.version !== 2 && db.version !== DB_VERSION) return null;
  if (
    !Array.isArray(db.admins) ||
    !Array.isArray(db.teams) ||
    !Array.isArray(db.students) ||
    !Array.isArray(db.submissions) ||
    !Array.isArray(db.auditLogs) ||
    !db.settings
  ) {
    return null;
  }
  if (db.version !== DB_VERSION) {
    const migrated = migrateDb(db);
    if (!isCompleteV3(migrated)) {
      discardStaleWorkspace();
      return null;
    }
    saveDb(migrated);
    return migrated;
  }
  if (!isCompleteV3(db)) {
    // Stale pre-master demo snapshot: drop it so the workspace reseeds from the official
    // log book instead of failing on the missing log-book fields.
    discardStaleWorkspace();
    return null;
  }

  // Normalize legacy single `keyLog` submissions into the `keyLogs` array.
  let changed = false;
  const submissions = db.submissions.map((item) => {
    const result = normalizeSubmissionKeyLogs(item);
    if (result.changed) changed = true;
    return result.submission;
  });
  const normalized: Db = changed ? { ...db, submissions } : db;
  if (changed) saveDb(normalized);
  return normalized;
}

export function saveDb(db: Db): void {
  writeJson(STORAGE_KEYS.db, db);
}

export function loadSession(): StoredSession | null {
  const session = readJson<StoredSession>(STORAGE_KEYS.session);
  if (!session) return null;
  if (session.kind !== 'admin' && session.kind !== 'adjudicator' && session.kind !== 'student') return null;
  if (typeof session.id !== 'string') return null;
  return session;
}

export function saveSession(session: StoredSession | null): void {
  if (!session) {
    removeKey(STORAGE_KEYS.session);
    return;
  }
  writeJson(STORAGE_KEYS.session, session);
}
