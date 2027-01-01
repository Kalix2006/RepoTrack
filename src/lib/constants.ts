import type { DisplayStatus, SubmissionStatus } from '../types';

export const STORAGE_KEYS = {
  db: 'repotrack_db_v1',
  session: 'repotrack_session_v1',
  loginAttempts: 'repotrack_login_attempts_v1',
  submitAttempts: 'repotrack_submit_attempts_v1',
} as const;

const DEMO_STUDENT_ENROLLMENT = '2426K0207';

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@repotrack.in', password: 'admin123' },
  student: { email: `${DEMO_STUDENT_ENROLLMENT.toLowerCase()}@campus.edu`, password: 'student123' },
} as const;

export const DEFAULT_STUDENT_PASSWORD = 'student123';

/** Email domain used when a participant has an enrollment number but no email address. */
export const STUDENT_EMAIL_DOMAIN = 'campus.edu';

export const DB_VERSION = 3;

/** Key-log upload rules: up to 4 plain-text `.log` files, 128 KB each. */
export const KEY_LOG_EXTENSION = '.log';
export const KEY_LOG_MAX_BYTES = 128 * 1024;
export const KEY_LOG_MAX_FILES = Infinity;

export const DEMO_ADMIN = {
  name: 'Meera Krishnan',
  email: DEMO_CREDENTIALS.admin.email,
  role: 'Event Administrator',
};

export const DEMO_STUDENT = {
  name: 'RITESH KUMAR R',
  enrollmentNumber: DEMO_STUDENT_ENROLLMENT,
  email: DEMO_CREDENTIALS.student.email,
  teamCode: 'TEAM-001',
  teamName: 'Team 1',
  chestNumber: '001',
  appTitle: 'Utilitytrack',
};

export const STATUS_META: Record<
  DisplayStatus,
  { label: string; shortLabel: string; stamp: string; tone: string }
> = {
  verified: {
    label: 'Verified',
    shortLabel: 'Verified',
    stamp: 'Verified',
    tone: 'green',
  },
  pending: {
    label: 'In review',
    shortLabel: 'In review',
    stamp: 'In review',
    tone: 'tide',
  },
  changes_requested: {
    label: 'Changes requested',
    shortLabel: 'Changes',
    stamp: 'Revise',
    tone: 'orange',
  },
  not_submitted: {
    label: 'Awaiting repo',
    shortLabel: 'Awaiting repo',
    stamp: 'Awaiting',
    tone: 'slate',
  },
};

export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  pending: 'In review',
  verified: 'Verified',
  changes_requested: 'Changes requested',
};
