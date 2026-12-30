import { STUDENT_EMAIL_DOMAIN } from './constants';
import type {
  AuditLog,
  DisplayStatus,
  SessionUser,
  Student,
  Submission,
  SubmissionStatus,
  Team,
  YesNo,
} from '../types';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function shortSha(sha: string): string {
  return sha.slice(0, 7);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function timeAgo(iso: string, nowMs = Date.now()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Math.max(0, nowMs - then);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return formatDate(iso);
}

export function durationSince(iso: string, nowMs = Date.now()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const diff = Math.max(0, nowMs - then);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidGitHubUsername(value: string): boolean {
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(value.trim());
}

/** Enrollment numbers are stored upper-case with no spaces (e.g. `2426K0207`). */
export function normalizeEnrollment(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

export function isValidEnrollmentNumber(value: string): boolean {
  return /^[A-Z0-9][A-Z0-9/-]{2,19}$/.test(normalizeEnrollment(value));
}

/** Default sign-in email for a participant: `<enrollment>@campus.edu`. */
export function emailForEnrollment(enrollment: string): string {
  return `${normalizeEnrollment(enrollment).toLowerCase()}@${STUDENT_EMAIL_DOMAIN}`;
}

/** Renders a log-book Yes/No flag. */
export function formatYesNo(value: YesNo, unknownLabel = 'Not recorded'): string {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return unknownLabel;
}

/** Roster order follows the master log book (SL NO); later additions go last. */
export function sortRoster<T extends Pick<Student, 'serialNumber' | 'createdAt' | 'name'>>(
  students: T[],
): T[] {
  return [...students].sort((a, b) => {
    const serialA = a.serialNumber ?? Number.MAX_SAFE_INTEGER;
    const serialB = b.serialNumber ?? Number.MAX_SAFE_INTEGER;
    if (serialA !== serialB) return serialA - serialB;
    const created = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    if (created !== 0) return created;
    return a.name.localeCompare(b.name);
  });
}

/** Next free numeric id for serial / chest numbers; tolerates legacy non-numeric values. */
export function nextNumberValue(values: Array<number | null | undefined>): number {
  const max = values.reduce<number>((highest, value) => {
    if (typeof value === 'number' && Number.isFinite(value)) return Math.max(highest, value);
    return highest;
  }, 0);
  return max + 1;
}

export function teamRepoLabel(repoFullName: string, max = 28): string {
  if (repoFullName.length <= max) return repoFullName;
  return `…${repoFullName.slice(repoFullName.length - (max - 1))}`;
}

/** The student who owns a submission (falls back to the legacy submitter field). */
export function submissionOwnerId(submission: Submission): string {
  return submission.studentId || submission.submittedBy;
}

/** A student's own project submission (each member has at most one). */
export function studentSubmission(studentId: string, submissions: Submission[]): Submission | null {
  return submissions.find((item) => submissionOwnerId(item) === studentId) ?? null;
}

export interface TeamSubmissionSummary {
  submissions: Submission[];
  submitted: number;
  verified: number;
  pending: number;
  changes: number;
  locked: boolean;
  totalMembers: number;
  allVerified: boolean;
  status: DisplayStatus;
}

/**
 * Rolls a team's member submissions up into one display status for the registry board
 * and team list:
 *   - no repos yet → not_submitted
 *   - any changes requested → changes_requested
 *   - any in review, or some members still missing a repo → pending
 *   - every member's repo verified → verified
 */
export function summarizeTeamSubmissions(
  teamId: string,
  submissions: Submission[],
  students: Pick<Student, 'id' | 'teamId'>[],
): TeamSubmissionSummary {
  const members = students.filter((student) => student.teamId === teamId);
  const memberIds = new Set(members.map((student) => student.id));
  const teamSubs = submissions.filter(
    (submission) => submission.teamId === teamId && memberIds.has(submissionOwnerId(submission)),
  );
  const verified = teamSubs.filter((item) => item.status === 'verified').length;
  const pending = teamSubs.filter((item) => item.status === 'pending').length;
  const changes = teamSubs.filter((item) => item.status === 'changes_requested').length;
  const allVerified =
    members.length > 0 &&
    members.every(
      (member) =>
        teamSubs.find((item) => submissionOwnerId(item) === member.id)?.status === 'verified',
    );

  let status: DisplayStatus;
  if (teamSubs.length === 0) status = 'not_submitted';
  else if (changes > 0) status = 'changes_requested';
  else if (pending > 0 || !allVerified) status = 'pending';
  else status = 'verified';

  return {
    submissions: teamSubs,
    submitted: teamSubs.length,
    verified,
    pending,
    changes,
    locked: teamSubs.some((item) => item.locked),
    totalMembers: members.length,
    allVerified,
    status,
  };
}

export function teamDisplayStatus(
  teamId: string,
  submissions: Submission[],
  students: Pick<Student, 'id' | 'teamId'>[],
): DisplayStatus {
  return summarizeTeamSubmissions(teamId, submissions, students).status;
}

/** Human summary of how many team members have submitted a repo, e.g. "2 of 4". */
export function teamSubmissionProgress(summary: TeamSubmissionSummary): string {
  return `${summary.submitted} of ${summary.totalMembers} repo${summary.totalMembers === 1 ? '' : 's'}`;
}

export function sortTeams(teams: Team[]): Team[] {
  return [...teams].sort((a, b) => {
    const numberA = a.teamNumber ?? Number.MAX_SAFE_INTEGER;
    const numberB = b.teamNumber ?? Number.MAX_SAFE_INTEGER;
    if (numberA !== numberB) return numberA - numberB;
    return a.teamCode.localeCompare(b.teamCode);
  });
}

export function actorFromUser(user: SessionUser): {
  id: string;
  name: string;
  role: 'admin' | 'adjudicator' | 'student_leader' | 'student';
} {
  if (user.kind === 'admin') {
    return { id: user.id, name: user.name, role: 'admin' };
  }
  if (user.kind === 'adjudicator') {
    return { id: user.id, name: user.name, role: 'adjudicator' };
  }
  return {
    id: user.id,
    name: user.name,
    role: user.role === 'leader' ? 'student_leader' : 'student',
  };
}

export const AUDIT_META: Record<
  string,
  { label: string; group: 'team' | 'submission' | 'review' | 'access' | 'report' | 'system' }
> = {
  'roster.seeded': { label: 'Roster seeded', group: 'system' },
  'auth.login': { label: 'Signed in', group: 'access' },
  'auth.login_failed': { label: 'Failed sign-in attempt', group: 'access' },
  'auth.logout': { label: 'Signed out', group: 'access' },
  'team.created': { label: 'Team created', group: 'team' },
  'team.updated': { label: 'Team renamed', group: 'team' },
  'team.deleted': { label: 'Team deleted', group: 'team' },
  'teams.imported': { label: 'Teams imported from Excel', group: 'team' },
  'student.registered': { label: 'Student registered', group: 'team' },
  'student.removed': { label: 'Student removed', group: 'team' },
  'student.leader_changed': { label: 'Team leader changed', group: 'team' },
  'submission.submitted': { label: 'Repository submitted', group: 'submission' },
  'submission.resubmitted': { label: 'Repository link updated', group: 'submission' },
  'submission.duplicate_blocked': { label: 'Duplicate repository blocked', group: 'submission' },
  'submission.verified': { label: 'Submission verified', group: 'review' },
  'submission.changes_requested': { label: 'Changes requested', group: 'review' },
  'submission.locked': { label: 'Submission locked', group: 'review' },
  'submission.unlocked': { label: 'Submission unlocked', group: 'review' },
  'report.exported': { label: 'Report exported', group: 'report' },
};

export function auditMeta(action: string): { label: string; group: string } {
  return AUDIT_META[action] ?? { label: action, group: 'system' };
}

export function auditGroup(log: AuditLog): string {
  return AUDIT_META[log.action]?.group ?? 'system';
}

export const ROLE_LABEL: Record<string, string> = {
  admin: 'Organizer',
  student_leader: 'Team leader',
  student: 'Student',
  system: 'System',
};

export const STATUS_ORDER: SubmissionStatus[] = ['pending', 'verified', 'changes_requested'];

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}
