export type StudentRole = 'leader' | 'member';

export type SubmissionStatus = 'pending' | 'verified' | 'changes_requested';

export type DisplayStatus = SubmissionStatus | 'not_submitted';

export type AuditRole = 'admin' | 'adjudicator' | 'student_leader' | 'student' | 'system';

export type RoomType = 'lab' | 'classroom';

export interface Room {
  id: string;
  /** Canonical venue code, e.g. "CG111 (Lab 1)" or "CG115". */
  code: string;
  roomType: RoomType;
  createdAt: string;
}

export interface Adjudicator {
  id: string;
  name: string;
  email: string;
  roomId: string;
  /** Canonical room code for quick display. */
  roomCode: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdjudicatorAccount {
  id: string;
  name: string;
  email: string;
  assignedVenue: string;
  createdAt: string;
}

/** Tri-state Yes / No flag from the master log book (`null` = not recorded yet). */
export type YesNo = boolean | null;

export interface EventSettings {
  /** Official record title from the master log book. */
  eventName: string;
  /** Short label used in the sidebar and page copy. */
  shortName: string;
  organiser: string;
  edition: string;
  maxTeams: number;
  maxMembersPerTeam: number;
  maxStudents: number;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  createdAt: string;
}

/** Adjudication columns at the end of the master log book (one answer per team). */
export interface TeamAdjudication {
  /** Does the mobile application run properly and respond to user input? */
  appRunsProperly: YesNo;
  /** Work log book verified by the adjudicator. */
  workLogVerified: YesNo;
  /** Whether the team is qualified. */
  teamQualified: YesNo;
  /** Remarks of adjudicator / witness / time keeper. */
  remarks: string;
  /** Adjudicator / witness / time keeper signature. */
  signature: string;
}

export interface Team {
  id: string;
  teamCode: string;
  /** Official log-book team number (Team 1 … Team 285), also kept in `teamName`. */
  teamNumber: number;
  teamName: string;
  /** Lab / room allocated to the team, e.g. "CG115" or "CG111/(Lab 1)". */
  venue: string;
  /** Starting time recorded on the log book, e.g. "09:00". Empty until recorded. */
  startTime: string;
  completionTime: string;
  totalDuration: string;
  adjudication: TeamAdjudication;
  createdAt: string;
}

export interface Student {
  id: string;
  teamId: string;
  /** Official log-book SL NO (1–1138); null for students registered after the master file. */
  serialNumber: number | null;
  name: string;
  /** Enrollment number from the log book; unique, also accepted at sign-in. */
  enrollmentNumber: string;
  /** Sign-in email; derived from the enrollment number when not supplied. */
  email: string;
  department: string;
  /** Chest number from the log book, kept as text to preserve leading zeros ("001"). */
  chestNumber: string;
  appTitle: string;
  appDescription: string;
  certificateRequired: YesNo;
  paid: YesNo;
  /** Empty until the student links a repository (or an organizer records the handle). */
  githubUsername: string;
  role: StudentRole;
  passwordHash: string;
  createdAt: string;
}

export interface ValidationChecks {
  urlFormat: boolean;
  repoFound: boolean;
  publicAccess: boolean;
  defaultBranchFound: boolean;
  latestCommitFound: boolean;
  uniqueRepo: boolean;
}

/** Metadata for one `.log` file attached to a submission (bytes live in Storage in production). */
export interface KeyLogMeta {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  /** Present in the offline demo (localStorage). Absent in production until fetched. */
  content?: string;
}

/** A key log whose text content is loaded in the browser. */
export interface KeyLogFile extends KeyLogMeta {
  content: string;
}

/** Unauthenticated totals shown on the sign-in page (public_stats RPC). */
export interface PublicStats {
  eventName: string;
  shortName: string;
  organiser: string;
  edition: string;
  maxTeams: number;
  maxStudents: number;
  teams: number;
  students: number;
  submissions: number;
  submittedTeams: number;
  verified: number;
  pending: number;
  changesRequested: number;
  keyLogs: number;
}

export interface Submission {
  id: string;
  teamId: string;
  /** The student who owns this project repository. Every member submits their own. */
  studentId: string;
  repositoryUrl: string;
  repoOwner: string;
  repoName: string;
  repoFullName: string;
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
  status: SubmissionStatus;
  locked: boolean;
  submittedBy: string;
  submittedAt: string;
  updatedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  checks: ValidationChecks;
  /** Up to 4 key logs per submission, ordered by upload time. */
  keyLogs: KeyLogMeta[];
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AuditRole;
  action: string;
  target: string;
  detail?: string;
  timestamp: string;
}

export interface Db {
  version: number;
  settings: EventSettings;
  admins: Admin[];
  rooms: Room[];
  adjudicators: Adjudicator[];
  teams: Team[];
  students: Student[];
  submissions: Submission[];
  auditLogs: AuditLog[];
}

export type SessionUser =
  | {
      kind: 'admin';
      id: string;
      name: string;
      email: string;
      role: string;
    }
  | {
      kind: 'adjudicator';
      id: string;
      name: string;
      email: string;
      roomId: string;
      roomCode: string;
    }
  | {
      kind: 'student';
      id: string;
      name: string;
      email: string;
      role: StudentRole;
      teamId: string;
      githubUsername: string;
    };

export interface AuditActor {
  id: string;
  name: string;
  role: AuditRole;
}

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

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
