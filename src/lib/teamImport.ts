import type { Db, Team, YesNo } from '../types';
import {
  emailForEnrollment,
  isValidEmail,
  isValidEnrollmentNumber,
  isValidGitHubUsername,
  nextNumberValue,
  normalizeEnrollment,
  normalizeWhitespace,
} from './utils';

export const IMPORT_LIMITS = {
  maxFileBytes: 5 * 1024 * 1024,
  maxRows: 1200,
} as const;

/**
 * Columns understood by the team importer. Only Team Name and Student Name are always
 * required; at least one of Enrollment Number or Email must be present on each row.
 * Older sheets with Email + GitHub Username and no log-book columns keep working.
 */
export const IMPORT_COLUMNS = [
  { key: 'teamName', label: 'Team Name', required: true },
  { key: 'name', label: 'Student Name', required: true },
  { key: 'enrollmentNumber', label: 'Enrollment Number', required: false },
  { key: 'email', label: 'Email', required: false },
  { key: 'department', label: 'Department', required: false },
  { key: 'chestNumber', label: 'Chest Number', required: false },
  { key: 'appTitle', label: 'App Title', required: false },
  { key: 'appDescription', label: 'App Description', required: false },
  { key: 'certificateRequired', label: 'Certificate Required', required: false },
  { key: 'paid', label: 'Paid', required: false },
  { key: 'github', label: 'GitHub Username', required: false },
  { key: 'role', label: 'Role', required: false },
] as const;

export type ImportColumnKey = (typeof IMPORT_COLUMNS)[number]['key'];
export type ImportRole = 'leader' | 'member';

const HEADER_ALIASES: Record<ImportColumnKey, string[]> = {
  teamName: ['teamname', 'team', 'teamtitle', 'teamlabel', 'teamno', 'teamnumber'],
  name: ['studentname', 'name', 'fullname', 'membername', 'student', 'participantname'],
  enrollmentNumber: [
    'enrollmentnumber',
    'enrollmentno',
    'enrollment',
    'enrolmentnumber',
    'enrolmentno',
    'enrolment',
    'enrollno',
    'regno',
    'registrationnumber',
    'registernumber',
  ],
  email: ['email', 'emailaddress', 'emailid', 'studentemail', 'mail'],
  department: ['department', 'dept', 'branch', 'programme', 'program', 'course'],
  chestNumber: ['chestnumber', 'chestno', 'chest'],
  appTitle: ['apptitle', 'appname', 'applicationtitle', 'applicationname', 'projecttitle', 'title'],
  appDescription: [
    'appdescription',
    'appdesc',
    'applicationdescription',
    'projectdescription',
    'description',
  ],
  certificateRequired: [
    'certificaterequired',
    'certificateneeded',
    'certificate',
    'certrequired',
    'certneeded',
    'cert',
  ],
  paid: ['paid', 'feepaid', 'paidstatus', 'paymentstatus', 'payment', 'fee'],
  github: ['githubusername', 'github', 'githubhandle', 'githubuser', 'githubid'],
  role: ['role', 'teamrole', 'memberrole', 'position', 'designation'],
};

export interface RawImportRow {
  /** 1-based row number in the spreadsheet, used when reporting issues. */
  rowNumber: number;
  teamName: string;
  name: string;
  enrollmentNumber: string;
  email: string;
  department: string;
  chestNumber: string;
  appTitle: string;
  appDescription: string;
  certificateRequired: string;
  paid: string;
  github: string;
  role: string;
}

export interface ParsedImportSheet {
  headerRowNumber: number;
  rows: RawImportRow[];
}

export interface PlannedImportRow {
  row: RawImportRow;
  teamKey: string;
  teamName: string;
  /** Existing team id, or null when this row belongs to a team that will be created. */
  teamId: string | null;
  /** Existing team code, or the proposed code for a new team. */
  teamCode: string | null;
  teamIsNew: boolean;
  effectiveRole: ImportRole;
  /** True when the leader role was inferred (first student of a team with no marked leader). */
  roleIsAuto: boolean;
  /** Resolved log-book values used when the import is committed. */
  enrollmentNumber: string;
  email: string;
  department: string;
  chestNumber: string;
  appTitle: string;
  appDescription: string;
  certificateRequired: YesNo;
  paid: YesNo;
  github: string;
  issues: string[];
}

export interface PlannedNewTeam {
  key: string;
  name: string;
  code: string;
  teamNumber: number;
}

export interface TeamImportPlan {
  rows: PlannedImportRow[];
  newTeams: PlannedNewTeam[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
  newTeamCount: number;
  existingTeamCount: number;
}

export interface TeamImportResult {
  teamsCreated: number;
  existingTeamsUpdated: number;
  studentsAdded: number;
  skippedRows: number;
}

export type ParseImportResult =
  | { ok: true; data: ParsedImportSheet }
  | { ok: false; error: string };

function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, 10);
  }
  return String(value).replace(/\u00a0/g, ' ').trim();
}

/** Chest numbers keep leading zeros; numeric Excel cells are padded to three digits. */
function chestCellText(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(Math.trunc(value)).padStart(3, '0');
  }
  return cellText(value).replace(/\s+/g, '');
}

function normalizeHeader(value: unknown): string {
  return cellText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function mapHeaderRow(row: unknown[]): Partial<Record<ImportColumnKey, number>> {
  const cells = row.map(normalizeHeader);
  const mapping: Partial<Record<ImportColumnKey, number>> = {};
  for (const column of IMPORT_COLUMNS) {
    const canonical = normalizeHeader(column.label);
    let index = cells.findIndex((cell) => cell === canonical);
    if (index === -1) {
      const aliases = HEADER_ALIASES[column.key];
      index = cells.findIndex((cell) => cell.length > 0 && aliases.includes(cell));
    }
    if (index !== -1) mapping[column.key] = index;
  }
  return mapping;
}

/**
 * Reads a header row plus data rows from a raw grid (one array per spreadsheet row).
 * The header may sit anywhere in the first 10 rows; Team Name and Student Name are
 * required, and every data row needs either an Enrollment Number or an Email address.
 * All other columns (including GitHub Username) are optional.
 */
export function parseImportGrid(grid: unknown[][], firstRowNumber = 1): ParseImportResult {
  const rows = Array.isArray(grid) ? grid : [];
  const scanLimit = Math.min(rows.length, 10);
  let headerIndex = -1;
  let mapping: Partial<Record<ImportColumnKey, number>> = {};

  for (let index = 0; index < scanLimit; index += 1) {
    const row = Array.isArray(rows[index]) ? rows[index] : [];
    const candidate = mapHeaderRow(row);
    const complete = IMPORT_COLUMNS.every(
      (column) => !column.required || candidate[column.key] !== undefined,
    );
    if (complete) {
      headerIndex = index;
      mapping = candidate;
      break;
    }
  }

  if (headerIndex === -1) {
    return {
      ok: false,
      error:
        'We couldn’t find the column headers. The first sheet needs a header row with Team Name and Student Name (plus Enrollment Number and/or Email). Download the template for a ready-made sheet.',
    };
  }

  if (mapping.enrollmentNumber === undefined && mapping.email === undefined) {
    return {
      ok: false,
      error:
        'The header row needs an Enrollment Number or Email column so each student can sign in. Download the template for a ready-made sheet.',
    };
  }

  const readCell = (row: unknown[], key: ImportColumnKey): string => {
    const columnIndex = mapping[key];
    if (columnIndex === undefined) return '';
    return cellText(row[columnIndex]);
  };

  const parsedRows: RawImportRow[] = [];
  for (let index = headerIndex + 1; index < rows.length; index += 1) {
    const row = Array.isArray(rows[index]) ? rows[index] : [];
    const chestIndex = mapping.chestNumber;
    const raw: RawImportRow = {
      rowNumber: firstRowNumber + index,
      teamName: readCell(row, 'teamName'),
      name: readCell(row, 'name'),
      enrollmentNumber: readCell(row, 'enrollmentNumber'),
      email: readCell(row, 'email'),
      department: readCell(row, 'department'),
      chestNumber: chestIndex === undefined ? '' : chestCellText(row[chestIndex]),
      appTitle: readCell(row, 'appTitle'),
      appDescription: readCell(row, 'appDescription'),
      certificateRequired: readCell(row, 'certificateRequired'),
      paid: readCell(row, 'paid'),
      github: readCell(row, 'github'),
      role: readCell(row, 'role'),
    };
    const hasAny = Object.entries(raw).some(
      ([key, value]) => key !== 'rowNumber' && value !== '',
    );
    if (!hasAny) continue;
    parsedRows.push(raw);
    if (parsedRows.length > IMPORT_LIMITS.maxRows) {
      return {
        ok: false,
        error: `This sheet has more than ${IMPORT_LIMITS.maxRows.toLocaleString('en-US')} student rows. Split it into smaller files and import them one at a time.`,
      };
    }
  }

  if (parsedRows.length === 0) {
    return {
      ok: false,
      error:
        'This sheet has headers but no student rows underneath yet. Add at least one student and upload it again.',
    };
  }

  return {
    ok: true,
    data: { headerRowNumber: firstRowNumber + headerIndex, rows: parsedRows },
  };
}

export function parseRole(raw: string): ImportRole | 'invalid' | null {
  const value = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (!value) return null;
  if (['leader', 'teamleader', 'teamlead', 'lead', 'captain'].includes(value)) return 'leader';
  if (['member', 'teammate', 'teammember', 'student', 'participant'].includes(value)) {
    return 'member';
  }
  return 'invalid';
}

/** Parses a log-book Yes / No cell into tri-state; `undefined` means unrecognised text. */
export function parseYesNo(raw: string, kind: 'certificate' | 'paid'): YesNo | undefined {
  const value = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!value) return null;
  if (['yes', 'y', 'true', '1', 'required', 'needed'].includes(value)) return true;
  if (['no', 'n', 'false', '0', 'notrequired', 'notneeded'].includes(value)) return false;
  if (kind === 'paid') {
    if (['paid', 'feepaid', 'fullpaid'].includes(value)) return true;
    if (['notpaid', 'unpaid', 'feenotpaid', 'pending'].includes(value)) return false;
  }
  return undefined;
}

function formatRowList(rowNumbers: number[]): string {
  const shown = rowNumbers.slice(0, 6).join(', ');
  return rowNumbers.length > 6 ? `${shown}, …` : shown;
}

/** Derives an enrollment-style identifier from an email local part for legacy sheets. */
function enrollmentFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  return normalizeEnrollment(local.replace(/[^A-Za-z0-9/-]/g, ''));
}

interface WorkingRow {
  row: RawImportRow;
  teamName: string;
  teamKey: string;
  enrollmentNumber: string;
  email: string;
  github: string;
  chestNumber: string;
  department: string;
  appTitle: string;
  appDescription: string;
  certificateRequired: YesNo;
  paid: YesNo;
  issues: string[];
  declaredRole: ImportRole | null;
  effectiveRole: ImportRole;
  roleIsAuto: boolean;
}

interface TeamGroupMeta {
  key: string;
  name: string;
  existingTeam: Team | null;
  code: string | null;
  /** True when this group can actually receive students (existing team or reserved new slot). */
  allocated: boolean;
}

function flagDuplicates(
  rows: WorkingRow[],
  getValue: (item: WorkingRow) => string,
  describe: (rowNumbers: number[]) => string,
): void {
  const byValue = new Map<string, WorkingRow[]>();
  for (const item of rows) {
    const value = getValue(item);
    if (!value) continue;
    const list = byValue.get(value);
    if (list) list.push(item);
    else byValue.set(value, [item]);
  }
  for (const list of byValue.values()) {
    if (list.length < 2) continue;
    const message = describe(list.map((item) => item.row.rowNumber));
    for (const item of list) item.issues.push(message);
  }
}

/**
 * Validates every row against the workspace and works out which teams would be created,
 * which existing teams receive students, and who leads each team. Pure: nothing is saved.
 * Safe to call both for the live preview and again right before committing an import.
 */
export function planTeamImport(db: Db, rawRows: RawImportRow[]): TeamImportPlan {
  const maxMembers = db.settings.maxMembersPerTeam;
  const maxTeams = db.settings.maxTeams;

  const adminEmails = new Set(db.admins.map((admin) => admin.email.toLowerCase()));
  const existingEmails = new Set(db.students.map((student) => student.email.toLowerCase()));
  const existingEnrollments = new Set(
    db.students.map((student) => normalizeEnrollment(student.enrollmentNumber)),
  );
  const existingGithubs = new Set(
    db.students
      .map((student) => student.githubUsername.toLowerCase())
      .filter((value) => value.length > 0),
  );
  const usedChests = new Set(
    db.students.map((student) => student.chestNumber.trim().toLowerCase()).filter(Boolean),
  );
  const teamsByName = new Map(
    db.teams.map((team) => [normalizeWhitespace(team.teamName).toLowerCase(), team]),
  );

  const working: WorkingRow[] = rawRows.map((raw) => {
    const teamName = normalizeWhitespace(raw.teamName);
    const name = normalizeWhitespace(raw.name);
    const emailInput = raw.email.trim().toLowerCase();
    const rawEnrollment = normalizeEnrollment(raw.enrollmentNumber);
    const github = raw.github.trim().replace(/^@+/, '');
    const department = normalizeWhitespace(raw.department);
    const chestNumber = raw.chestNumber.trim();
    const appTitle = normalizeWhitespace(raw.appTitle);
    const appDescription = normalizeWhitespace(raw.appDescription);
    const issues: string[] = [];

    if (!teamName) issues.push('Team Name is missing.');
    else if (teamName.length < 2) issues.push('Team Name needs at least 2 characters.');
    else if (teamName.length > 60) issues.push('Team Name must be 60 characters or fewer.');

    if (!name) issues.push('Student Name is missing.');
    else if (name.length < 2) issues.push('Student Name needs at least 2 characters.');
    else if (name.length > 70) issues.push('Student Name must be 70 characters or fewer.');

    if (!emailInput && !rawEnrollment) {
      issues.push('Add an Enrollment Number or an Email address.');
    }

    let enrollmentNumber = rawEnrollment;
    if (rawEnrollment) {
      if (!isValidEnrollmentNumber(rawEnrollment)) {
        issues.push(
          'Enrollment Number isn’t valid. Use 3–20 letters, numbers, or single hyphens.',
        );
      } else if (adminEmails.has(emailForEnrollment(rawEnrollment))) {
        issues.push('That enrollment number belongs to an organizer account.');
      } else if (existingEnrollments.has(rawEnrollment)) {
        issues.push('Enrollment Number is already registered to another student.');
      }
    } else if (emailInput) {
      enrollmentNumber = enrollmentFromEmail(emailInput);
      if (!enrollmentNumber) {
        issues.push('Add an Enrollment Number or an Email address.');
      } else if (existingEnrollments.has(enrollmentNumber)) {
        issues.push('Derived enrollment number is already registered. Add the Enrollment Number column.');
      }
    }

    const email = emailInput || (rawEnrollment ? emailForEnrollment(rawEnrollment) : '');
    if (email) {
      if (!isValidEmail(email)) issues.push('Email address isn’t valid.');
      else if (adminEmails.has(email)) issues.push('That email belongs to an organizer account.');
      else if (existingEmails.has(email)) issues.push('Email is already registered to another student.');
    }

    if (github) {
      if (!isValidGitHubUsername(github)) {
        issues.push('GitHub Username isn’t valid. Use letters, numbers, and single hyphens.');
      } else if (existingGithubs.has(github.toLowerCase())) {
        issues.push('GitHub Username is already registered to another student.');
      }
    }

    if (chestNumber) {
      if (chestNumber.length > 16) issues.push('Chest Number must be 16 characters or fewer.');
      else if (usedChests.has(chestNumber.toLowerCase())) {
        issues.push('Chest Number is already assigned to another student.');
      }
    }

    if (department.length > 60) issues.push('Department must be 60 characters or fewer.');
    if (appTitle.length > 80) issues.push('App Title must be 80 characters or fewer.');
    if (appDescription.length > 200) issues.push('App Description must be 200 characters or fewer.');

    const certificateRequired = parseYesNo(raw.certificateRequired, 'certificate');
    if (certificateRequired === undefined) {
      issues.push('Certificate Required must be Yes or No.');
    }
    const paid = parseYesNo(raw.paid, 'paid');
    if (paid === undefined) {
      issues.push('Paid must be Paid / Yes or Not paid / No.');
    }

    const parsedRole = parseRole(raw.role);
    if (parsedRole === 'invalid') issues.push('Role must be Leader or Member.');

    return {
      row: raw,
      teamName,
      teamKey: teamName ? teamName.toLowerCase() : '',
      enrollmentNumber,
      email,
      github,
      chestNumber,
      department,
      appTitle,
      appDescription,
      certificateRequired: certificateRequired ?? null,
      paid: paid ?? null,
      issues,
      declaredRole: parsedRole === 'leader' || parsedRole === 'member' ? parsedRole : null,
      effectiveRole: parsedRole === 'leader' ? 'leader' : 'member',
      roleIsAuto: false,
    };
  });

  flagDuplicates(
    working,
    (item) => item.enrollmentNumber,
    (rows) => `Enrollment Number appears more than once in this sheet (rows ${formatRowList(rows)}).`,
  );
  flagDuplicates(
    working,
    (item) => item.email.trim().toLowerCase(),
    (rows) => `Email appears more than once in this sheet (rows ${formatRowList(rows)}).`,
  );
  flagDuplicates(
    working,
    (item) => item.github.toLowerCase(),
    (rows) => `GitHub Username appears more than once in this sheet (rows ${formatRowList(rows)}).`,
  );
  flagDuplicates(
    working,
    (item) => item.chestNumber.toLowerCase(),
    (rows) => `Chest Number appears more than once in this sheet (rows ${formatRowList(rows)}).`,
  );

  // Assign auto chest numbers to rows that did not bring one, skipping every explicit chest
  // in this sheet and everything already in the workspace.
  const reservedChests = new Set(usedChests);
  for (const item of working) {
    if (item.chestNumber && item.issues.length === 0) {
      reservedChests.add(item.chestNumber.toLowerCase());
    }
  }
  let nextChest = nextNumberValue(
    db.students.map((student) => {
      const numeric = Number.parseInt(student.chestNumber, 10);
      return Number.isFinite(numeric) ? numeric : null;
    }),
  );
  for (const item of working) {
    if (!item.chestNumber && item.issues.length === 0) {
      let candidate = String(nextChest).padStart(3, '0');
      while (reservedChests.has(candidate.toLowerCase())) {
        nextChest += 1;
        candidate = String(nextChest).padStart(3, '0');
      }
      reservedChests.add(candidate.toLowerCase());
      nextChest += 1;
      item.chestNumber = candidate;
    }
  }

  // Group rows by team, in the order teams first appear in the sheet.
  const groups = new Map<string, WorkingRow[]>();
  for (const item of working) {
    if (!item.teamKey) continue;
    const list = groups.get(item.teamKey);
    if (list) list.push(item);
    else groups.set(item.teamKey, [item]);
  }

  let highestCode = db.teams.reduce((max, team) => {
    const digits = Number.parseInt(team.teamCode.replace(/\D/g, ''), 10);
    return Number.isFinite(digits) ? Math.max(max, digits) : max;
  }, 0);
  let highestTeamNumber = nextNumberValue(db.teams.map((team) => team.teamNumber)) - 1;

  const newTeams: PlannedNewTeam[] = [];
  const metaByKey = new Map<string, TeamGroupMeta>();

  for (const [key, rows] of groups) {
    const first = rows[0];
    const existingTeam = teamsByName.get(key) ?? null;

    if (existingTeam) {
      metaByKey.set(key, {
        key,
        name: existingTeam.teamName,
        existingTeam,
        code: existingTeam.teamCode,
        allocated: true,
      });
      continue;
    }

    // A brand-new team only needs a slot if at least one of its rows is otherwise valid.
    if (!rows.some((item) => item.issues.length === 0)) {
      metaByKey.set(key, { key, name: first.teamName, existingTeam: null, code: null, allocated: false });
      continue;
    }

    if (db.teams.length + newTeams.length >= maxTeams) {
      for (const item of rows) {
        if (item.issues.length === 0) {
          item.issues.push(
            `All ${maxTeams} team slots are filled. Delete an empty team before importing a new one.`,
          );
        }
      }
      metaByKey.set(key, { key, name: first.teamName, existingTeam: null, code: null, allocated: false });
      continue;
    }

    highestCode += 1;
    highestTeamNumber += 1;
    const code = `TEAM-${String(highestCode).padStart(3, '0')}`;
    newTeams.push({ key, name: first.teamName, code, teamNumber: highestTeamNumber });
    metaByKey.set(key, { key, name: first.teamName, existingTeam: null, code, allocated: true });
  }

  // Per-team rules: one leader, roster limit, and respect for an existing team's leader.
  for (const [key, rows] of groups) {
    const meta = metaByKey.get(key);
    if (!meta || !meta.allocated) continue;

    const existingRoster = meta.existingTeam
      ? db.students.filter((student) => student.teamId === meta.existingTeam!.id)
      : [];
    const hasExistingLeader = existingRoster.some((student) => student.role === 'leader');

    const declaredLeaders = rows.filter(
      (item) => item.issues.length === 0 && item.declaredRole === 'leader',
    );
    for (const duplicate of declaredLeaders.slice(1)) {
      duplicate.issues.push('More than one student is marked Leader for this team.');
    }

    let slots = maxMembers - existingRoster.length;
    const ready: WorkingRow[] = [];
    for (const item of rows) {
      if (item.issues.length > 0) continue;
      if (slots <= 0) {
        if (meta.existingTeam) {
          item.issues.push(
            existingRoster.length >= maxMembers
              ? `${meta.existingTeam.teamCode} already has ${maxMembers} students.`
              : `Adding this student would put ${meta.existingTeam.teamCode} over the ${maxMembers}-student limit.`,
          );
        } else {
          item.issues.push(`A team can have at most ${maxMembers} students.`);
        }
        continue;
      }
      slots -= 1;
      ready.push(item);
    }

    const leader = ready.find((item) => item.declaredRole === 'leader');
    if (leader) {
      leader.effectiveRole = 'leader';
    } else if (ready.length > 0 && (meta.existingTeam === null || !hasExistingLeader)) {
      ready[0].effectiveRole = 'leader';
      ready[0].roleIsAuto = true;
    }
  }

  const planned: PlannedImportRow[] = working.map((item) => {
    const meta = item.teamKey ? metaByKey.get(item.teamKey) : undefined;
    const existingTeam = meta?.existingTeam ?? null;
    return {
      row: item.row,
      teamKey: item.teamKey,
      teamName: meta ? (existingTeam ? existingTeam.teamName : meta.name) : item.teamName,
      teamId: existingTeam ? existingTeam.id : null,
      teamCode: meta?.code ?? null,
      teamIsNew: existingTeam === null,
      effectiveRole: item.effectiveRole,
      roleIsAuto: item.roleIsAuto,
      enrollmentNumber: item.enrollmentNumber,
      email: item.email,
      department: item.department,
      chestNumber: item.chestNumber,
      appTitle: item.appTitle,
      appDescription: item.appDescription,
      certificateRequired: item.certificateRequired,
      paid: item.paid,
      github: item.github,
      issues: item.issues,
    };
  });

  const readyRows = planned.filter((item) => item.issues.length === 0);
  const existingTeamIds = new Set(
    readyRows
      .filter((item) => !item.teamIsNew && item.teamId)
      .map((item) => item.teamId as string),
  );

  return {
    rows: planned,
    newTeams,
    totalRows: planned.length,
    validRows: readyRows.length,
    invalidRows: planned.length - readyRows.length,
    newTeamCount: newTeams.length,
    existingTeamCount: existingTeamIds.size,
  };
}
