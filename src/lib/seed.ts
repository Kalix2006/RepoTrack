import {
  DB_VERSION,
  DEFAULT_STUDENT_PASSWORD,
  DEMO_ADMIN,
  DEMO_CREDENTIALS,
} from './constants';
import { hashPassword } from './hash';
import { MASTER_TEAMS } from './masterRoster';
import { buildRoomsAndAdjudicators, normalizeVenueCode } from './rooms';
import { emailForEnrollment } from './utils';
import type {
  Admin,
  AuditLog,
  AuditRole,
  Db,
  Student,
  Team,
  TeamAdjudication,
} from '../types';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function emptyAdjudication(): TeamAdjudication {
  return {
    appRunsProperly: null,
    workLogVerified: null,
    teamQualified: null,
    remarks: '',
    signature: '',
  };
}

/**
 * Seeds the workspace from the official master log book: 285 teams and 1,138 participants
 * exactly as listed in the workbook. The log book has no repository or adjudication results
 * yet, so every team starts awaiting a repository and every adjudication flag is "not recorded".
 */
export async function createSeedDb(): Promise<Db> {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const rosterStart = now - 3 * DAY;
  const adminId = 'admin-001';
  const [adminHash, studentHash] = await Promise.all([
    hashPassword(DEMO_CREDENTIALS.admin.password),
    hashPassword(DEFAULT_STUDENT_PASSWORD),
  ]);

  const admins: Admin[] = [
    {
      id: adminId,
      name: DEMO_ADMIN.name,
      email: DEMO_ADMIN.email,
      role: DEMO_ADMIN.role,
      passwordHash: adminHash,
      createdAt: iso(now - 30 * DAY),
    },
  ];

  const teams: Team[] = [];
  const students: Student[] = [];
  const auditLogs: AuditLog[] = [];
  let logCounter = 0;

  const pushLog = (
    timestamp: string,
    actorRole: AuditRole,
    action: string,
    target: string,
    detail?: string,
  ) => {
    logCounter += 1;
    auditLogs.push({
      id: `log-${String(logCounter).padStart(4, '0')}`,
      actorId: adminId,
      actorName: DEMO_ADMIN.name,
      actorRole,
      action,
      target,
      detail,
      timestamp,
    });
  };

  MASTER_TEAMS.forEach((entry) => {
    const teamId = `team-${String(entry.number).padStart(3, '0')}`;
    const teamCode = `TEAM-${String(entry.number).padStart(3, '0')}`;
    const teamName = `Team ${entry.number}`;
    const teamCreatedMs = rosterStart + (entry.number - 1) * 4 * MINUTE;
    const teamCreatedAt = iso(teamCreatedMs);

    teams.push({
      id: teamId,
      teamCode,
      teamNumber: entry.number,
      teamName,
      venue: normalizeVenueCode(entry.venue),
      startTime: '',
      completionTime: '',
      totalDuration: '',
      adjudication: emptyAdjudication(),
      createdAt: teamCreatedAt,
    });
    pushLog(
      teamCreatedAt,
      'admin',
      'team.created',
      `${teamCode} · ${teamName}`,
      `Team ID ${teamCode} assigned · venue ${entry.venue}`,
    );

    entry.members.forEach((member, index) => {
      const [serialNumber, name, enrollmentNumber, department, chestNumber, appTitle, appDescription, certFlag, paidFlag] =
        member;
      const studentId = `student-${String(entry.number).padStart(3, '0')}-${index + 1}`;
      const createdAt = iso(teamCreatedMs + (index + 1) * 2 * MINUTE);
      const role = index === 0 ? 'leader' : 'member';
      const student: Student = {
        id: studentId,
        teamId,
        serialNumber,
        name,
        enrollmentNumber,
        email: emailForEnrollment(enrollmentNumber),
        department,
        chestNumber,
        appTitle,
        appDescription,
        certificateRequired: certFlag === null ? null : certFlag === 1,
        paid: paidFlag === null ? null : paidFlag === 1,
        githubUsername: '',
        role,
        passwordHash: studentHash,
        createdAt,
      };
      students.push(student);
      pushLog(
        createdAt,
        'admin',
        'student.registered',
        `${teamCode} · ${student.name}`,
        `SL ${serialNumber} · ${enrollmentNumber} · ${department} · chest ${chestNumber}${role === 'leader' ? ' · Team leader' : ''}`,
      );
    });
  });

  auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const { rooms, adjudicators } = buildRoomsAndAdjudicators(
    MASTER_TEAMS.map((t) => t.venue),
    studentHash,
    iso(now - 30 * DAY),
  );

  return {
    version: DB_VERSION,
    settings: {
      eventName:
        'Most Mobile Applications Developed with AI Assistance by a Team in 12 Hours',
      shortName: 'World Record Attempt',
      organiser: 'School of Computing Sciences',
      edition: 'Official Log Book · 2026',
      maxTeams: 300,
      maxMembersPerTeam: 4,
      maxStudents: 1200,
    },
    admins,
    rooms,
    adjudicators,
    teams,
    students,
    submissions: [],
    auditLogs,
  };
}
