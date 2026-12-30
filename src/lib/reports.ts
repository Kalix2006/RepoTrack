import { SUBMISSION_STATUS_LABEL } from './constants';
import {
  formatYesNo,
  sortRoster,
  sortTeams,
  studentSubmission,
  submissionOwnerId,
  summarizeTeamSubmissions,
} from './utils';
import type { Db, DisplayStatus, YesNo } from '../types';

type CsvValue = string | number | boolean | null | undefined;

const DISPLAY_STATUS_LABEL: Record<DisplayStatus, string> = {
  ...SUBMISSION_STATUS_LABEL,
  not_submitted: 'Awaiting repo',
};

/** CSV flags stay readable: Yes / No, and blank when the log book has no value. */
function csvFlag(value: YesNo): string {
  return formatYesNo(value, '');
}

function escapeCell(value: CsvValue): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(','));
  // UTF-8 BOM keeps Excel happy with names and the rupee/event characters.
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildSubmissionsCsv(db: Db): string {
  const teamsById = new Map(db.teams.map((team) => [team.id, team]));
  const studentsById = new Map(db.students.map((student) => [student.id, student]));
  const adminsById = new Map(db.admins.map((admin) => [admin.id, admin]));

  const sorted = [...db.submissions].sort((a, b) => {
    const teamA = teamsById.get(a.teamId)?.teamNumber ?? Number.MAX_SAFE_INTEGER;
    const teamB = teamsById.get(b.teamId)?.teamNumber ?? Number.MAX_SAFE_INTEGER;
    if (teamA !== teamB) return teamA - teamB;
    const ownerA = studentsById.get(submissionOwnerId(a))?.serialNumber ?? Number.MAX_SAFE_INTEGER;
    const ownerB = studentsById.get(submissionOwnerId(b))?.serialNumber ?? Number.MAX_SAFE_INTEGER;
    if (ownerA !== ownerB) return ownerA - ownerB;
    return (studentsById.get(submissionOwnerId(a))?.name ?? '').localeCompare(
      studentsById.get(submissionOwnerId(b))?.name ?? '',
    );
  });

  const rows = sorted.map((submission) => {
    const team = teamsById.get(submission.teamId);
    const ownerId = submissionOwnerId(submission);
    const owner = studentsById.get(ownerId);
    const verifier = submission.verifiedBy ? adminsById.get(submission.verifiedBy) : undefined;
    const keyLogs = submission.keyLogs;
    const latestKeyLogUpload = keyLogs.reduce(
      (latest, log) => (log.uploadedAt > latest ? log.uploadedAt : latest),
      '',
    );
    const totalKeyLogBytes = keyLogs.reduce((total, log) => total + (log.size || 0), 0);
    return [
      team?.teamCode ?? '',
      team?.teamName ?? '',
      owner?.name ?? ownerId,
      owner?.email ?? '',
      owner?.githubUsername ?? '',
      submission.repoFullName,
      submission.repositoryUrl,
      submission.defaultBranch,
      submission.commitSha,
      submission.commitMessage,
      submission.language ?? '',
      submission.stars,
      owner?.name ?? submission.submittedBy,
      submission.submittedAt,
      SUBMISSION_STATUS_LABEL[submission.status],
      submission.locked ? 'Yes' : 'No',
      keyLogs.map((log) => log.name).join('; '),
      keyLogs.length,
      latestKeyLogUpload,
      keyLogs.length > 0 ? totalKeyLogBytes : '',
      submission.reviewNote ?? '',
      verifier?.name ?? '',
      submission.verifiedAt ?? '',
      team?.teamNumber ?? '',
      team?.venue ?? '',
      owner?.serialNumber ?? '',
      owner?.enrollmentNumber ?? '',
      owner?.department ?? '',
      owner?.chestNumber ?? '',
      owner?.appTitle ?? '',
      owner?.appDescription ?? '',
      owner ? csvFlag(owner.certificateRequired) : '',
      owner ? csvFlag(owner.paid) : '',
    ];
  });

  return toCsv(
    [
      'Team ID',
      'Team Name',
      'Student Name',
      'Student Email',
      'GitHub Username',
      'Repository',
      'Repository URL',
      'Default Branch',
      'Latest Commit SHA',
      'Latest Commit Message',
      'Language',
      'Stars',
      'Submitted By',
      'Submitted At (UTC)',
      'Status',
      'Locked',
      'Key Log Files',
      'Key Log Count',
      'Latest Key Log Uploaded At (UTC)',
      'Total Key Log Size (Bytes)',
      'Review Note',
      'Verified By',
      'Verified At (UTC)',
      'Team Number',
      'Venue',
      'SL No',
      'Enrollment Number',
      'Department',
      'Chest Number',
      'App Title',
      'App Description',
      'Certificate Required',
      'Paid',
    ],
    rows,
  );
}

export function buildTeamsCsv(db: Db): string {
  const rows = sortTeams(db.teams).map((team) => {
    const roster = sortRoster(db.students.filter((student) => student.teamId === team.id));
    const leader = roster.find((student) => student.role === 'leader');
    const summary = summarizeTeamSubmissions(team.id, db.submissions, db.students);
    const repoDetails = roster
      .map((student) => {
        const submission = studentSubmission(student.id, db.submissions);
        if (!submission) return `${student.name}: not submitted`;
        const keyLog =
          submission.keyLogs.length > 0
            ? ` (key logs: ${submission.keyLogs.map((log) => log.name).join(', ')})`
            : '';
        return `${student.name}: ${submission.repoFullName} [${DISPLAY_STATUS_LABEL[submission.status]}]${keyLog}`;
      })
      .join('; ');
    const certificatesRequired = roster.filter((student) => student.certificateRequired === true).length;
    const paidMembers = roster.filter((student) => student.paid === true).length;
    return [
      team.teamCode,
      team.teamName,
      team.createdAt,
      leader?.name ?? '',
      leader?.email ?? '',
      roster.length,
      roster
        .map(
          (student) =>
            `${student.name} (${student.enrollmentNumber}${student.email ? `, ${student.email}` : ''})`,
        )
        .join('; '),
      summary.submitted,
      summary.verified,
      summary.pending,
      summary.changes,
      Math.max(0, summary.totalMembers - summary.submitted),
      DISPLAY_STATUS_LABEL[summary.status],
      summary.locked ? 'Yes' : 'No',
      repoDetails,
      team.teamNumber,
      team.venue,
      team.startTime,
      team.completionTime,
      team.totalDuration,
      csvFlag(team.adjudication.appRunsProperly),
      csvFlag(team.adjudication.workLogVerified),
      csvFlag(team.adjudication.teamQualified),
      team.adjudication.remarks,
      team.adjudication.signature,
      leader?.enrollmentNumber ?? '',
      certificatesRequired,
      paidMembers,
    ];
  });

  return toCsv(
    [
      'Team ID',
      'Team Name',
      'Team Created At (UTC)',
      'Team Leader',
      'Leader Email',
      'Member Count',
      'Members',
      'Repositories Submitted',
      'Repositories Verified',
      'Repositories In Review',
      'Repositories Needing Changes',
      'Members Without Repo',
      'Team Submission Status',
      'Any Locked',
      'Repository Details',
      'Team Number',
      'Venue',
      'Start Time',
      'Completion Time',
      'Total Duration',
      'App Runs Properly',
      'Work Log Verified',
      'Team Qualified',
      'Adjudicator Remarks',
      'Signature',
      'Leader Enrollment Number',
      'Certificates Required (Count)',
      'Paid (Count)',
    ],
    rows,
  );
}

export function buildStudentsCsv(db: Db): string {
  const teamsById = new Map(db.teams.map((team) => [team.id, team]));
  const teamNumber = (teamId: string) =>
    teamsById.get(teamId)?.teamNumber ?? Number.MAX_SAFE_INTEGER;
  const rows = sortRoster(db.students)
    .sort((a, b) => {
      const teamA = teamNumber(a.teamId);
      const teamB = teamNumber(b.teamId);
      if (teamA !== teamB) return teamA - teamB;
      return (a.serialNumber ?? Number.MAX_SAFE_INTEGER) - (b.serialNumber ?? Number.MAX_SAFE_INTEGER);
    })
    .map((student) => {
      const team = teamsById.get(student.teamId);
      const submission = studentSubmission(student.id, db.submissions);
      return [
        team?.teamCode ?? '',
        team?.teamName ?? '',
        student.name,
        student.email,
        student.githubUsername,
        student.role === 'leader' ? 'Team Leader' : 'Member',
        student.createdAt,
        submission?.repoFullName ?? '',
        submission?.repositoryUrl ?? '',
        submission ? SUBMISSION_STATUS_LABEL[submission.status] : 'Awaiting repo',
        submission?.locked ? 'Yes' : 'No',
        submission?.keyLogs.map((log) => log.name).join('; ') ?? '',
        submission?.keyLogs.length ?? 0,
        submission?.submittedAt ?? '',
        team?.teamNumber ?? '',
        team?.venue ?? '',
        student.serialNumber ?? '',
        student.enrollmentNumber,
        student.department,
        student.chestNumber,
        student.appTitle,
        student.appDescription,
        csvFlag(student.certificateRequired),
        csvFlag(student.paid),
      ];
    });

  return toCsv(
    [
      'Team ID',
      'Team Name',
      'Student Name',
      'Email',
      'GitHub Username',
      'Team Role',
      'Registered At (UTC)',
      'Repository',
      'Repository URL',
      'Submission Status',
      'Locked',
      'Key Log Files',
      'Key Log Count',
      'Submitted At (UTC)',
      'Team Number',
      'Venue',
      'SL No',
      'Enrollment Number',
      'Department',
      'Chest Number',
      'App Title',
      'App Description',
      'Certificate Required',
      'Paid',
    ],
    rows,
  );
}

export interface ReportDefinition {
  key: 'submissions' | 'teams' | 'students';
  filename: string;
  csv: string;
  count: number;
}

export function getReports(db: Db): ReportDefinition[] {
  const stamp = new Date().toISOString().slice(0, 10);
  return [
    {
      key: 'submissions',
      filename: `repotrack-submissions-${stamp}.csv`,
      csv: buildSubmissionsCsv(db),
      count: db.submissions.length,
    },
    {
      key: 'teams',
      filename: `repotrack-teams-${stamp}.csv`,
      csv: buildTeamsCsv(db),
      count: db.teams.length,
    },
    {
      key: 'students',
      filename: `repotrack-students-${stamp}.csv`,
      csv: buildStudentsCsv(db),
      count: db.students.length,
    },
  ];
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
