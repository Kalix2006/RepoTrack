import { IMPORT_COLUMNS, IMPORT_LIMITS, parseImportGrid, type RawImportRow } from './teamImport';

export type ReadImportFileResult =
  | { ok: true; sheetName: string; rows: RawImportRow[] }
  | { ok: false; error: string };

const ACCEPTED_EXTENSION = /\.(xlsx|xls|csv)$/i;
export const TEMPLATE_FILENAME = 'repotrack-team-import-template.xlsx';

/**
 * Reads the first sheet of an uploaded Excel workbook (or CSV) and maps it to import rows.
 * SheetJS is loaded on demand so the main application bundle stays lean.
 */
export async function readTeamImportFile(file: File): Promise<ReadImportFileResult> {
  if (file.size === 0) {
    return { ok: false, error: 'That file is empty. Choose another file.' };
  }
  if (file.size > IMPORT_LIMITS.maxFileBytes) {
    return {
      ok: false,
      error: 'That file is larger than 5 MB. Split the sheet into smaller files and import them one at a time.',
    };
  }
  if (!ACCEPTED_EXTENSION.test(file.name)) {
    return { ok: false, error: 'Upload an Excel workbook (.xlsx or .xls) or a CSV file.' };
  }

  let XLSX: typeof import('xlsx');
  try {
    XLSX = await import('xlsx');
  } catch {
    return {
      ok: false,
      error: 'The spreadsheet reader couldn’t be loaded. Check your connection and try again.',
    };
  }

  let workbook: import('xlsx').WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch {
    return {
      ok: false,
      error: 'We couldn’t read that spreadsheet. Make sure it’s a valid .xlsx, .xls, or .csv file and try again.',
    };
  }

  const sheetName = workbook.SheetNames[0];
  const sheet = sheetName ? workbook.Sheets[sheetName] : undefined;
  if (!sheet) {
    return { ok: false, error: 'That workbook has no sheets. Add a sheet of students and upload it again.' };
  }

  // Blank rows are kept so grid indexes line up with real spreadsheet row numbers.
  const grid = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
    blankrows: true,
  }) as unknown[][];

  let firstRowNumber = 1;
  const ref = sheet['!ref'];
  if (ref) {
    try {
      firstRowNumber = XLSX.utils.decode_range(ref).s.r + 1;
    } catch {
      firstRowNumber = 1;
    }
  }

  const parsed = parseImportGrid(grid, firstRowNumber);
  if (!parsed.ok) return parsed;

  return { ok: true, sheetName, rows: parsed.data.rows };
}

function triggerBlobDownload(filename: string, blob: Blob): void {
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

/**
 * Builds and downloads the ready-to-fill Excel template: a "Teams" sheet with the exact
 * columns (headers only, so sample rows can never be imported by accident) and a
 * "How to fill" guide sheet with rules and example rows.
 */
export async function downloadTeamImportTemplate(): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();

  const headers = IMPORT_COLUMNS.map((column) => column.label);
  const teamsSheet = XLSX.utils.aoa_to_sheet([headers]);
  teamsSheet['!cols'] = [
    { wch: 26 },
    { wch: 26 },
    { wch: 20 },
    { wch: 30 },
    { wch: 20 },
    { wch: 12 },
    { wch: 28 },
    { wch: 44 },
    { wch: 20 },
    { wch: 14 },
    { wch: 22 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(workbook, teamsSheet, 'Teams');

  const guide: string[][] = [
    ['RepoTrack · Team import guide', ''],
    ['', ''],
    ['Sheet', '“Teams” is the first sheet and the only one RepoTrack reads.'],
    [
      'Header row',
      'Keep one header row in the first 10 rows. Only Team Name and Student Name are required; add Enrollment Number and/or Email for sign-in. All other columns are optional.',
    ],
    ['Rows', 'One row per student. Repeat the Team Name for every member of the same team.'],
    ['Old sheets', 'Sheets with Team Name, Student Name, Email, GitHub Username, Role (no log-book columns) still import correctly.'],
    ['', ''],
    ['Column', 'What to enter'],
    [
      'Team Name',
      'Required. A new name creates a new team with the next TEAM-xxx ID. A name that matches an existing team adds the students to that team.',
    ],
    ['Student Name', 'Required. Full name, 2 to 70 characters.'],
    [
      'Enrollment Number',
      'Required unless Email is given. Unique across the event (3–20 letters, numbers, or hyphens). Students can sign in with it. Kept upper-case.',
    ],
    [
      'Email',
      'Optional when Enrollment Number is given; derived as <enrollment>@campus.edu. When supplied it must be valid and unique. Students can sign in with it.',
    ],
    ['Department', 'Optional. Branch / department, up to 60 characters.'],
    [
      'Chest Number',
      'Optional. Kept as text so leading zeros survive (“001”). Must be unique; when blank the next free number is assigned.',
    ],
    ['App Title', 'Optional. Name of the mobile application, up to 80 characters.'],
    ['App Description', 'Optional. One-line description of the app, up to 200 characters.'],
    [
      'Certificate Required',
      'Optional. Yes or No. Leave blank when not recorded; blank cells show as “Not recorded”.',
    ],
    ['Paid', 'Optional. Paid / Yes or Not paid / No. Leave blank when not recorded.'],
    [
      'GitHub Username',
      'Optional. Unique GitHub handle without the @ (letters, numbers, and single hyphens). Leave blank to link the account on first repo submission.',
    ],
    [
      'Role',
      'Optional. Leader or Member. If nobody is marked Leader, the first student of a new team becomes its leader. A Leader on an existing team replaces that team’s current leader.',
    ],
    ['', ''],
    ['Limits', 'Up to 4 students per team and 300 teams in total (1,200 students).'],
    ['Skipped rows', 'Rows with problems are not imported. RepoTrack lists every issue before you confirm.'],
    ['Passwords', 'Every new student receives the default password student123.'],
    ['', ''],
    [
      'Example rows',
      'Team Name | Student Name | Enrollment Number | Email | Department | Chest Number | App Title | App Description | Certificate Required | Paid | GitHub Username | Role',
    ],
    [
      '',
      'Team 286 | Ananya Iyer | 2426K0301 | ananya.iyer@campus.edu | CS | 1139 | CampusCart | Canteen ordering app | Yes | Paid | ananya-iyer | Leader',
    ],
    [
      '',
      'Team 286 | Rohan Mehta | 2426K0302 |  | IT | 1140 | CampusCart | Canteen ordering app | Yes | Paid |  | Member',
    ],
    [
      '',
      'Quiet Queries | Dev Patel | 2426K0303 | dev.patel@campus.edu | BCA | 1141 | AskLib | Library chatbot | No | Not paid | dev-patel | Leader',
    ],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guide);
  guideSheet['!cols'] = [{ wch: 20 }, { wch: 108 }];
  XLSX.utils.book_append_sheet(workbook, guideSheet, 'How to fill');

  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([output], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(TEMPLATE_FILENAME, blob);
}
