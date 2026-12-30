# RepoTrack

A team-based GitHub repository submission registry for the college World Record attempt **“Most Mobile Applications Developed with Artificial Intelligence (AI) Assistance by a Team in 12 Hours”** (School of Computing Sciences, Official Log Book · 2026). Every participant ships their own mobile application in their own GitHub account and registers that repository — optionally attaching up to **4 plain-text `.log` key logs** (128 KB each) — while organizers manage the official log-book roster, venues, adjudication, reviews, reports and an audit trail from one admin workspace.

The workspace seeds from the **complete master log book**: **285 teams** and **1,138 participants** with team venues, enrollment numbers, departments, chest numbers, SL numbers, app titles/descriptions, certificate/fee flags, and adjudication fields. There are **no pre-seeded submissions or adjudication results** — those are recorded in the tool as the attempt runs.

Built with **React 19 + Vite + TypeScript + Bootstrap 5**, styled as a custom "registry desk" design system (Petrol / Mist / Lime / Tangerine palette; Bricolage Grotesque, DM Sans and JetBrains Mono).

> **Two modes, one codebase.** With no environment variables it runs as an offline browser demo (all tables in `localStorage`, local sessions, GitHub lookups from the browser). Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` at build time and it becomes the production deployment: Supabase Postgres + Auth + private Storage + Edge Functions, server-side GitHub validation with a PAT, and Cloudflare Pages hosting — all on free tiers. See [Architecture](#architecture), [Production deployment](#production-deployment) and the step-by-step [production runbook](docs/PRODUCTION_RUNBOOK.md).

---

## Quick start

Requirements: Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm run dev        # Vite dev server, default http://localhost:5173
```

Other scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |
| `npm run seed:supabase` | Seed a real Supabase project with the master roster (needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`; see the [runbook](docs/PRODUCTION_RUNBOOK.md)) |

To point local development at a real Supabase project, copy `.env.example` to `.env.local` and fill in the two `VITE_*` values. Leave them empty to keep the offline demo.

### Demo access

You can sign in with the buttons on the login page or type the credentials. Students can sign in with either their **enrollment number** or their campus email (case-insensitive).

| Role | Sign-in | Password |
| --- | --- | --- |
| Admin (organizer) | `admin@repotrack.in` | `admin123` |
| Student leader (TEAM-001 · Team 1) | `2426K0207` or `2426k0207@campus.edu` | `student123` |
| Any other seeded student | enrollment number from the Students sheet / team page, or `<enrollment lowercase>@campus.edu` | `student123` |

The demo student is **RITESH KUMAR R** (SL 1, chest `001`, department `CS`, app **Utilitytrack**, Team 1, venue as printed on the log book).

The **Reset demo data** action on the login page restores the seeded workspace from the master log book: **285 teams, 1,138 participants, 0 submissions, empty adjudication fields, and the 1,423-entry roster audit history**, and clears the saved session and rate-limit counters.

To wipe everything manually, clear `repotrack_db_v1` and `repotrack_session_v1` from `localStorage` and reload. Existing workspaces saved by an earlier version (`repotrack_db_v1` at version 1 or 2) are upgraded automatically on load — see [Workspace storage and migration](#workspace-storage-and-migration).

---

## What is included

### Student workspace (`/app`)

Each team has up to four members and **every member registers and manages their own project repository** — one repository per student. The leader/member role is roster identity only; it does not restrict who can submit. A team's status rolls up every member's repository (see [Statuses](#statuses)).

- **Overview** — team identity (`Team N · TEAM-xxx`), your own submission receipt banner with status stamp, latest verified commit, repository link and key-log viewer when you have submitted, or a prominent call to action when you still need to register yours. A **Your log-book entry** card shows SL number, enrollment number, department, chest number, certificate and fee flags, linked GitHub account (or “Linked on first submission”), and the app title/description from the log book. The squad list shows every teammate with their app, GitHub status, the repository they registered (opens GitHub in a new tab) and its status. The sidebar badge tracks **your** repository.
- **Team** (`/app/team`) — official log-book roster with SL number, enrollment, department, chest number, app title and GitHub handle for each member, plus team facts: team number, venue, start/completion time, total duration, leader, repositories submitted, rolled-up team status and your repository. Adjudication findings stay admin-only until published.
- **Submit repository** (`/app/submit`) — available to **every student** for their own project.
  - Accepts links with or without protocol, `.git` suffix, trailing slash, or query string, and canonicalises to `https://github.com/owner/repo`.
  - Live validation panel surfaces the six checks (URL format, repo found, public access, default branch, latest commit, unique repo). The unique-repo check names the student who already registered that repository, and a duplicate is rejected even if it belongs to a teammate.
  - **Optional `.log` key logs** — attach up to **4** plain-text `.log` files (128 KB each, see [Key logs](#key-logs-log-upload)) with the key lines from your run. They are shown to the reviewer alongside the repository link as tabs.
  - On success, stores repo metadata, latest commit and key logs, and sets **your** submission to **In review** (the team rolls up from its members). If your log-book entry doesn’t have a GitHub username yet, the **first submission links the repository owner’s handle to your profile** (recorded in the audit log).
  - Re-submission is possible until an organizer locks or verifies your submission; saved logs stay attached unless you remove them, and you can add new logs up to 4 total. A locked submission shows a read-only "This link is locked" state instead of the form.

### Organizer workspace (`/admin`)

- **Overview** — headline metrics (**Submitted** counts participants with a repository, **Awaiting repo** counts participants without one), a **300-cell Registry Board** where every cell is a team slot coloured by its rolled-up status, the review queue, recent submissions, and recent activity. A team turns verified only once every member's repository is verified.
- **Teams** (`/admin/teams`) — paginated (25 per page) registry of the log book with venue and status filters and search across team code/name/number, venue, student name/email/enrollment/chest/department/app title/description, GitHub handle, repository names and key-log file names. Columns show the team with its venue, team leader (with enrollment and chest), roster count with app titles, per-team repository counts (e.g. `2 of 4 repos`) plus linked repository names, rolled-up status, and a Manage link. Create up to **300 teams** (`TEAM-001`, `TEAM-002`, …, `Team N` numbering continues after Team 285) with an optional venue, or **Import Excel** to register several teams and their students from one spreadsheet (see [Bulk team import](#bulk-team-import-excel)). The first student added to a team becomes its leader.
- **Team detail** (`/admin/teams/:teamId`) — a **Venue, schedule & adjudication** log-book card (venue, start time, completion time, total duration, app runs properly, work log verified, team qualified, signature, remarks) editable via **Edit record**; delete an empty team (teams that already have a submission are kept to preserve verification records); add students (max **4 per team**; SL number, chest number and campus email are assigned automatically when left blank); promote a member to leader (the previous leader steps down to member); remove students (the current leader cannot be removed while other members remain; any student with a submission cannot be removed so verification records are preserved). Roster rows show SL pill, enrollment, department, chest, certificate, fee, app title/description, email, GitHub link (or “GitHub linked on first submission”) and *Repo submitted* / *Repo + N key logs* tags. A **Member repositories** card lists every member with app/department and status plus a *View record* jump link; **Verification records** and the review drawer render the full review panel including an admin-only **Log-book entry** block (SL, team number, enrollment, department, chest, venue, certificate, fee, app).
- **Submissions** (`/admin/submissions`) — one row per student's repository: team (with number and venue), student (name, enrollment, handle, app title), repository link (opens GitHub in a new tab) with a **Key log** / **N key logs** tag when attached, latest commit, submission time, status and review action. Filter tabs for All, In review, Changes requested, Verified and Locked, plus text search (team, team number, venue, student, enrollment, chest, department, app, handle, repository, key-log file names). The review drawer (deep-linkable as `?submission=<id>`, with legacy `?team=<teamCode>` still supported) lets you:
  - click the full repository URL or the **Open on GitHub** button (both open the GitHub repository in a new tab) and see the submitting student, enrollment, app and linked GitHub handle;
  - read the attached key logs in a tabbed viewer (one tab per file) with **Copy** and **Download** actions, file name, size, line count and upload time; in production each log body is fetched on demand through the `key-log` Edge Function (with retry on error);
  - inspect the log-book entry, GitHub metadata, validation checks, review trail and audit entries;
  - **Verify** (freezes that student's submission as a record), **Request changes** (requires a note), **Lock / Unlock** (prevents that student from editing the link or key logs).
- **Reports** (`/admin/reports`) — download CSV exports with UTF-8 BOM (Excel-safe) for submissions, teams and students, each stamped with the current date. Log-book columns are appended after the original columns. See [Reports](#reports).
- **Activity** (`/admin/activity`) — paginated audit log of sign-ins, failed sign-in attempts, team/student changes, submission and adjudication edits, report exports and review decisions, filterable by action category and searchable. Submission events name the student who submitted (e.g. *Repository submitted*, *Repository link updated*) and review notes are prefixed with the student's name.

---

## Key logs (`.log` upload)

Students can attach up to **4** optional plain-text key logs to a submission (on first submit or resubmit), and reviewers see them inside the submission review.

- **File rules** — extension must be `.log`; plain text (files containing NUL bytes or otherwise failing a UTF-8 text check are rejected); non-empty; maximum **128 KB per file** (`KEY_LOG_MAX_BYTES = 128 * 1024`) and **4 active files per submission** (`KEY_LOG_MAX_FILES = 4`). Rejections show a specific message (e.g. *"Only .log files are accepted as key logs."*, *"That .log file is empty…"*, *"That file is 180 KB. Keep the .log file under 128 KB."*, *"This doesn't look like a text log file…"*, or a note that only 4 files fit).
- **Upload UX** — choosing one or more files shows each with its file name, size, line count and status (`Saved` / `New` / `Removed`). Existing saved logs can be toggled **Remove** / **Keep** on resubmission; new logs can be removed before submitting. When 4 files are active, the picker is disabled with *"4 of 4 attached — remove one to add another."* In the demo the file is read in the browser and each log is stored on the submission as `keyLogs: [{ id, name, size, content, uploadedAt }]` (legacy single `keyLog` documents are migrated automatically). In production only `{ id, name, size, uploadedAt }` metadata is sent to `submit-repository`; the function validates and stores each file's bytes in the private `key-logs` bucket (128 KB/file, `text/plain`), and the row in `public.key_logs` holds the metadata and storage path.
- **Review UX** — the submission drawer and team verification records show a **Key logs** section: a tab per file (when there is more than one) with `size · lines · uploaded time`, the log text inside a scrollable monospace viewer, and **Copy** / **Download** buttons. Production log bodies are fetched lazily per tab through the `key-log` Edge Function (admin or owning student only, checked in Postgres with the caller's JWT), with loading, error and retry states. Demo logs embed their content inline. Log content is rendered as escaped text inside a `<pre>` — it is never interpreted as HTML or executed. Submissions without logs show a short empty-state note instead.
- **Resubmission** — saved logs not marked for removal stay attached; removed logs and their storage objects are deleted, and new logs are added, as long as the active total is ≤ 4. Removing a log never deletes another student's data; only the owning student can change their own logs.
- **Reports** — CSV exports include key-log metadata (file names, count, latest upload time, total bytes), never the log body.
- **Storage / security** — in production the `key-logs` bucket is private, has **no Storage client policies**, and is reachable only by the Edge Functions using the service role (uploads via `submit-repository`, downloads via `key-log`). No repository code is cloned or executed. In the demo, logs live in the same `localStorage` document as the rest of the workspace and count toward the browser's storage quota.

---

## Bulk team import (Excel)

Organizers can register many teams and students at once from a single spreadsheet. On **Teams**, choose **Import Excel** next to *Create team*: pick a `.xlsx`, `.xls` or `.csv` file (or drop it on the dialog), review the validation preview, then confirm. Nothing is saved until you press **Import N students**.

**Sheet layout** — the first sheet is read. The header row may sit anywhere in the first 10 rows; columns can be in any order and extra columns are ignored. Blank rows are skipped. **Old five-column sheets** (`Team Name, Student Name, Email, GitHub Username, Role`) still import, because only `Team Name` and `Student Name` are always required. The canonical template has 12 columns:

| Column | Required | Notes |
| --- | --- | --- |
| `Team Name` | Yes | 2–60 characters. A new name creates a team with the next `TEAM-xxx` code and log-book team number. A name that matches an existing team (case-insensitive) adds the students to that team. |
| `Student Name` | Yes | 2–70 characters. |
| `Enrollment Number` | One of Enrollment / Email | Unique key identity across the event (3–20 letters, numbers or single hyphens, stored upper-case). Students can sign in with it. |
| `Email` | One of Enrollment / Email | Optional when Enrollment Number is given — derived automatically as `<enrollment lowercase>@campus.edu`. When supplied it must be valid and unique. |
| `Department` | No | Up to 60 characters. |
| `Chest Number` | No | Kept as text so leading zeros survive; numeric Excel cells are padded to 3 digits (`1` → `001`). Must be unique; when blank the next free numeric chest number is assigned. |
| `App Title` | No | Up to 80 characters. |
| `App Description` | No | Up to 200 characters. |
| `Certificate Required` | No | `Yes` / `No` (also `Y/N`, `True/False`, `1/0`, `Required/Not required`, `Needed/Not needed`). Blank = *Not recorded*. |
| `Paid` | No | `Paid` / `Not paid` (also `Yes/No`, `Y/N`, `True/False`, `1/0`, `Fee paid`, `Pending`). Blank = *Not recorded*. |
| `GitHub Username` | No | Without `@`; letters, numbers and single hyphens; unique across the event when supplied. Leave blank to let the first repository submission link the account. |
| `Role` | No | `Leader` or `Member`. Variants such as "Team Leader", "Team Lead" or "Team Member" are accepted. |

- One row per student; repeat the Team Name for every member of a team.
- **SL numbers** are assigned automatically as `max + 1` for each imported student; log-book SL numbers 1–1138 stay fixed to their seeded participants.
- If nobody is marked `Leader` for a team, the first valid student of a new team (or an existing team without a leader) becomes its leader automatically (marked *auto* in the preview).
- Marking a `Leader` on an existing team replaces its current leader (the previous leader steps down to member). More than one marked leader in one team is reported on the extra rows.
- Legacy sheets without an `Enrollment Number` derive it from the email local part (non-alphanumeric characters removed, upper-cased); if that collides with an existing enrollment the row is flagged and asks for the Enrollment Number column.
- Rosters respect existing members: an existing team that already has 4 students cannot take more, and a new team is capped at 4.
- **Partial import:** every problematic row is flagged (missing or invalid fields, duplicate enrollments/emails/usernames/chest numbers within the sheet or already registered, unrecognised certificate/paid text, full rosters, invalid roles, multiple leaders, team capacity reached) and shown with its reasons in the preview. Valid rows are imported; flagged rows are skipped. The confirm button is disabled when nothing is valid. The preview table shows Row, Team, Student, Enrollment (with chest), App (with department), GitHub, Role and Status.
- **Download template** in the dialog produces `repotrack-team-import-template.xlsx`: a `Teams` sheet with just the 12 headers (no sample rows that could be imported by accident) plus a `How to fill` guide with every column, old-sheet compatibility and example rows.
- Limits: 5 MB per file, **1,200** student rows per import, first sheet only. Workspace caps: **300 teams**, **1,200 participants**, **4 students per team**.
- Each import writes one `teams.imported` audit entry (target `Excel import · TEAM-286–TEAM-287` for new teams or `Excel import · existing teams`, with counts of teams created, existing teams updated, students registered and rows skipped). New students receive the default password `student123`.
- In production the import is committed in chunks through the `admin-import` Edge Function (≤50 rows / ≤100 new teams per call, with the admin's JWT, which creates the auth accounts for new students and writes the roster transactionally via `app_admin_commit_import`). Adding/removing students and promoting leaders go through `admin-students`.
- Parsing and template generation use SheetJS (`xlsx` 0.20.3), loaded on demand as a separate chunk only when an organizer opens the import dialog or downloads the template.

---

## GitHub validation

Validation uses only the public GitHub REST API (`https://api.github.com`). The code reads metadata and the latest commit — it never clones or executes repository code.

- **Production:** the `submit-repository` Edge Function validates server-side with a server-held GitHub PAT (`GITHUB_TOKEN` secret, 5,000 requests/hour), checks duplicates/ownership and commits the submission. Successful repo lookups are cached in `github_repo_cache` for **10 minutes**, with a stale-cache fallback if GitHub rate-limits. The browser never holds the token and never calls GitHub for validation.
- **Offline demo:** validation runs directly from the browser without a token (60 requests/hour per IP).

1. **URL parsing** — client-side; rejects non-GitHub hosts, credentials in URL, nested paths, and malformed owner/repo names. No network call is made for an invalid URL.
2. **Repository lookup** — `GET /repos/{owner}/{repo}`; `404` → not found, `private: true` → private repo rejected.
3. **Default branch + latest commit** — `GET /repos/{owner}/{repo}/commits?sha={default_branch}&per_page=1`; empty repo (`409`/`404`) or no commits → rejected as empty.
4. **Uniqueness** — the same `owner/repo` (case-insensitive) cannot be registered twice across the event: a repository already owned by another student (including a teammate) is rejected with that student's name and team, while a student's own resubmission is allowed.

Handled failure states include `404`, private repos, empty repos, rate limiting (`403`/`429` with `x-ratelimit-remaining: 0`, with the reset time shown), timeouts (15 s abort) and offline/network errors.

**Rate limit note (demo only):** unauthenticated GitHub API requests are limited to **60 per hour per IP address**. On shared campus or hostel networks this can be hit quickly; the UI reports when the limit resets. Production uses the server-side PAT (5,000/hour) and cache. The seed data is static and does not consume quota.

---

## Architecture

```text
src/
  App.tsx                 Routes + role-guarded layouts
  types.ts                Domain types (Db, Team, Student, Submission, AuditLog, …)
  main.tsx                Provider composition
  components/             Shell (incl. production workspace error/retry card), modals (incl. ImportTeamsModal, AddStudentModal, EditTeamModal), drawer, registry board, submission detail, key-log viewer (lazy fetch + tabs), status UI
  pages/
    LoginPage.tsx         Split login: demo preview + demo buttons, or production live stats + sign-in
    admin/                Overview, Teams, TeamDetail, Submissions, Reports, Activity
    student/              Overview, Team, Submit
  store/
    DataContext.tsx       Dual-mode provider: all mutations async; localStorage demo OR Supabase RPC/Edge orchestration + 90 s polling
    AuthContext.tsx       Login (enrollment or email), session, demo rate limiting; production Supabase Auth session
    ToastContext.tsx      Transient notifications
  lib/
    backend.ts            Supabase client, RPC/Edge wrappers, public stats, key-log fetch, workspace loader (RLS-scoped)
    masterRoster.ts       Generated roster from the master log book (285 teams, 1,138 participants)
    seed.ts               Builds the deterministic v3 workspace from masterRoster
    github.ts             Demo URL parser + browser-side GitHub API validator
    keyLog.ts             .log validation, file reading, byte/line formatting, download helper
    reports.ts            CSV builders + download helper
    teamImport.ts         Excel header/row parser + pure import planner and validator
    excel.ts              SheetJS file reader + template generator (lazy-loaded)
    storage.ts            Typed localStorage access + v1/v2→v3 workspace migration + legacy keyLog normalization
    hash.ts               Demo password digest
    constants.ts          Storage keys, demo credentials, status metadata, key-log limits (4 files × 128 KB)
    utils.ts              Formatting, validation helpers, actor mapping, roster sorting, per-student/team submission helpers
  styles/
    app.css               Design system + application styles
    login.css             Login page styles
public/                   _redirects (SPA fallback), favicon
supabase/
  migrations/             0001 schema + RLS, 0002 RPCs, 0003 private key-logs bucket
  functions/              health, submit-repository, key-log, admin-import, admin-students (+ _shared)
  seed/roster.json        Seed source: 285 teams, 1,138 students (matches masterRoster)
  config.toml             Function JWT settings
scripts/seed-supabase.mjs Idempotent production seed (auth users + roster + audit entry)
.github/workflows/        keep-alive.yml (twice-weekly health ping), backup.yml (daily pg_dump artifact)
docs/PRODUCTION_RUNBOOK.md Step-by-step provisioning, deploy, smoke test, ops, risks
```

### Data model

The TypeScript domain (`Db`) is shared by both modes. In the offline demo it is a single JSON document under `repotrack_db_v1` (`version: 3`); in production it is assembled by `fetchWorkspace()` from Supabase tables whose RLS scopes students to their own team and organizers to everything:

| Entity | Notes |
| --- | --- |
| `settings` | Event identity (`eventName`, `shortName`, `organiser`, `edition`) and caps (`maxTeams: 300`, `maxStudents: 1200`, `maxMembersPerTeam: 4`) |
| `admins` | Organizer accounts (currently one seeded admin) |
| `teams` | `id`, `teamCode` (`TEAM-001`…), `teamNumber` (log-book Team 1…285), `teamName` (`Team N`), `venue`, `startTime`, `completionTime`, `totalDuration`, `adjudication` (`appRunsProperly`, `workLogVerified`, `teamQualified` as tri-state Yes/No/not recorded, `remarks`, `signature`), `createdAt` |
| `students` | Linked to a team; `serialNumber` (SL no., `null` for post-log-book additions), `enrollmentNumber` (unique, sign-in identity), `email` (unique, derived when blank), `department`, `chestNumber` (text, leading zeros kept), `appTitle`, `appDescription`, `certificateRequired`, `paid` (tri-state), `githubUsername` (optional, unique when present, linked on first submission), `role` (`leader`/`member`, roster identity only), `passwordHash`, `createdAt` |
| `submissions` | **One per student** keyed by `studentId` (canonical owner, equal to `submittedBy`); stores `teamId`, GitHub metadata, latest commit, validation checks, status, lock, review note, verifier, and `keyLogs: KeyLogMeta[]` (each `{ id, name, size, uploadedAt }`, max 4; demo entries also carry inline `content`; legacy single `keyLog` documents are normalised on load) |
| `auditLogs` | Append-only history of who did what and when (production keeps the latest 2,000 for admins; demo seeds 1,423 roster entries) |

Production tables: `event_settings`, `profiles`, `teams`, `students`, `submissions`, `key_logs` (metadata + `storage_path` only; bytes live in the private `key-logs` bucket), `audit_logs`, plus internal `github_repo_cache` and `submit_attempts`. Supabase Auth owns the credentials (`auth.users`); `profiles.role` and `students.user_id` link a JWT to its workspace identity. All client access is SELECT-only under RLS; every mutation goes through a SECURITY DEFINER RPC or an Edge Function.

Other demo `localStorage` keys: `repotrack_session_v1`, `repotrack_login_attempts_v1`, `repotrack_submit_attempts_v1`. Production auth session storage key: `repotrack_auth_v1` (Supabase JS).

**Master log book seed.** `src/lib/masterRoster.ts` is generated from the official workbook (`1. MASTER FILE - MOST MOBILE APPLICATIONS … FINAL.xlsx`): 285 teams (284 with 4 members, Team 285 with 2), 1,138 participants with SL 1–1138, chest numbers `001`–`1138`, five departments, and 21 venues kept exactly as written. Certificate and Paid cells were normalised to tri-state booleans (`YES`/`Yes` → true, `NO` → false, one blank → `null`; `PAID`/`YES` → true, `NOT PAID`/`NO` → false). Each participant gets the sign-in email `<enrollment lowercase>@campus.edu` and password `student123`.

**Team numbers and codes.** `teamCode` is `TEAM-NNN` and `teamNumber` is `N`. Seeded teams use `Team N` as their name; created/imported teams continue from the highest existing code/number (e.g. `TEAM-286` · Team 286). Venue is free text so the log book’s variants (e.g. `CG115`, `CG111/(Lab 1)`) print verbatim.

**Per-student submissions and team roll-up.** Submission ids are `submission-${teamCode}-${studentId}`. Helpers in `src/lib/utils.ts` (`studentSubmission`, `submissionOwnerId`, `summarizeTeamSubmissions`, `teamDisplayStatus`, `teamSubmissionProgress`) derive team-level facts from member submissions: a team with no repositories is `not_submitted`; if any member has changes requested the team is `changes_requested`; if any member is pending (or verification is partial) the team is `pending`; the team is `verified` only when every roster member's repository is verified. A team with fewer than four students can never be fully verified until it has four verified repos, because the roll-up compares against the roster.

**Roster order.** `sortRoster` orders by SL number (`serialNumber`), with later additions (created after the log book) placed last by creation time and name.

### Statuses

| Value | UI label | Meaning |
| --- | --- | --- |
| `pending` | In review | A student's repository is submitted, waiting for an organizer decision |
| `verified` | Verified | Accepted as a record for that student (terminal) |
| `changes_requested` | Changes requested | Returned with a note; that student can resubmit |
| `not_submitted` | Awaiting repo | Derived display state — a student (or a team, when rolled up) has no repository yet |

### Reports

The **Reports** page (and the **Export CSV** button on Teams) downloads UTF-8-with-BOM CSVs stamped with the date. Original columns keep their order; log-book columns are appended at the end. Tri-state flags export as `Yes` / `No`, or blank when not recorded.

- **Submissions** — one row per student's repository: Team ID/Name, Student Name/Email/GitHub Username, Repository, Repository URL, Default Branch, Latest Commit SHA/Message, Language, Stars, Submitted By, Submitted At, Status, Locked, **Key Log Files** (`'; '`-joined names), **Key Log Count**, **Latest Key Log Uploaded At (UTC)**, **Total Key Log Size (Bytes)** (blank size when there are no logs), Review Note, Verified By, Verified At, then **Team Number, Venue, SL No, Enrollment Number, Department, Chest Number, App Title, App Description, Certificate Required, Paid**.
- **Teams** — one row per team (ordered by team number): Team ID/Name/Created At, Team Leader/Email, Member Count, Members, **Repositories Submitted / Verified / In Review / Needing Changes**, **Members Without Repo**, **Team Submission Status**, **Any Locked**, **Repository Details** (per member: `Name: repo [status] (key logs: a.log, b.log)` or `not submitted`), then **Team Number, Venue, Start Time, Completion Time, Total Duration, App Runs Properly, Work Log Verified, Team Qualified, Adjudicator Remarks, Signature, Leader Enrollment Number, Certificates Required (Count), Paid (Count)**.
- **Students** — one row per student (ordered by team number, then SL): Team ID/Name, Student Name, Email, GitHub Username, Team Role, Registered At, **Repository, Repository URL, Submission Status, Locked, Key Log Files, Key Log Count, Submitted At**, then **Team Number, Venue, SL No, Enrollment Number, Department, Chest Number, App Title, App Description, Certificate Required, Paid**.

All values are escaped per RFC 4180 (commas, quotes and line breaks inside review notes or app descriptions survive a round-trip through Excel or `Import-Csv`).

### Roles and guards

- `RequireAdmin` / `RequireStudent` route guards redirect unauthenticated or wrong-role visitors to `/login`, and each role to its own home.
- Mutation functions in `DataContext` re-check the actor's role server-side-style (admin vs student leader vs student member vs system) and reject unauthorized calls rather than relying on hidden UI.
- **Every student submits and manages their own repository** (`submitRepository` requires the actor to be that student, whether leader or member); only admins can verify, request changes, lock, or manage teams/students/log-book fields.
- Review actions (`verifySubmission`, `requestChanges`, `setSubmissionLock`) target a submission id, so each member's record is reviewed independently.
- Removing a student who has a repository submission is blocked to preserve verification records.
- Business caps: **300 teams**, **1,200 participants** and **4 students per team** (the log book uses 285 / 1,138). Team names, student enrollment numbers, emails, GitHub usernames (when set) and chest numbers (when set) must be unique across the event; a repository can only be registered once across all students (duplicates rejected with the owner's name and team).
- Every consequential action writes an audit entry, including failed sign-ins, blocked duplicate submissions (`submission.duplicate_blocked`), team log-book edits (`team.updated` with rename/venue/schedule/adjudication changes) and first-submission GitHub linking.
- **In production** these checks are enforced in Postgres and Edge Functions, not just the UI:
  - RLS limits students to their own team/roster/submissions and their own key-log metadata; audit logs and other teams are invisible to them. Only organizers can read the full registry and audit trail.
  - `public`/`anon` has no table write grants; SECURITY DEFINER RPCs re-check `is_admin()` or `current_student_id()` on every call and internal helpers/RPCs are revoked from `anon`.
  - `submit-repository` verifies the caller's JWT and that `students.user_id = auth.uid()` before validating/committing; `admin-import` and `admin-students` require an admin profile; `key-log` checks admin-or-owner access through `app_key_log_access` before reading the private bucket.
  - The private bucket has no Storage policies, so files can only be uploaded/downloaded through those functions with the service role key.

### Rate limits

- **Demo sign-in:** 5 failed attempts per identifier (email or enrollment number) within 5 minutes, then a timed lockout with the remaining wait shown.
- **Demo submissions:** 5 submission attempts per student per minute.
- **Production sign-in:** Supabase Auth's own limits; the runbook raises `rate_limit_token_refresh` (~1,000 per 5 minutes per IP) for shared campus NAT and keeps JWT expiry around 12 hours so token refreshes are infrequent.
- **Production submissions:** `app_take_submit_attempt` enforces 5 attempts per student per rolling minute inside `submit-repository`.
- **GitHub:** 5,000 requests/hour for the server-side PAT, with a 10-minute `github_repo_cache` and stale fallback; 60 requests/hour/IP for the demo's unauthenticated browser calls.

### Workspace storage and migration

`DB_VERSION` is **3**. On load, `loadDb()` accepts a stored document at version 1, 2 or 3 and upgrades older documents in place, saving them back as version 3:

- **v1 → v2:** one submission per team becomes the project record of its `submittedBy` student when that id exists on the roster, otherwise of the team leader at the time; `keyLog` is set to `null`.
- **v2 → v3:** teams gain `teamNumber` (derived from the team code when missing), `venue`, `startTime`, `completionTime`, `totalDuration` and an empty `adjudication`; students gain `serialNumber: null`, `enrollmentNumber` (from the stored value, email local part, or a generated `STUDENT-…` fallback, de-duplicated), `department`, `githubUsername: ''`, `chestNumber`, `appTitle`, `appDescription`, `certificateRequired: null`, `paid: null`; event settings are set to the official log-book identity and caps are raised to at least 300 teams / 1,200 participants.

Teams, students, submissions, audit history and sessions are preserved, so existing demos keep working after the upgrade. On load, a legacy single `keyLog` field on a stored submission is converted into a one-item `keyLogs` array (with its inline content) and removed; documents already using `keyLogs` are untouched. Use **Reset demo data** on the login page to switch to the full master log-book seed.

A stored document that claims version 3 but is missing the log-book fields (a stale snapshot saved by an earlier preview build of the pre-master 18-team demo) is treated as incomplete: it is discarded and the workspace reseeds automatically from the master log book. The **Team leader workspace** demo button opens the master log-book demo student, or the first team leader in a migrated older workspace, so the demo always works. Sign-in failures always release the button and show a message instead of leaving the form in a loading state.

---

## Production deployment

Production mode is enabled automatically when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are present at build time. The full, step-by-step instructions (Supabase project, migrations, Auth settings, Edge Functions + secrets, seeding, Cloudflare Pages, GitHub Actions keep-alive/backup, smoke-test table, event-day ops, capacity estimates, residual risks, rollback) live in **[`docs/PRODUCTION_RUNBOOK.md`](docs/PRODUCTION_RUNBOOK.md)**.

Quick summary of what the production build does differently:

- **Auth:** Supabase Auth email/password. Students sign in with their enrollment number (resolved server-side to `<enrollment>@campus.edu` by `resolve_login_email`) or their campus email; organizers use their admin email. The login page shows live `public_stats()` totals and hides all demo buttons, demo credentials, and the reset action; it waits for the auth session before rendering.
- **Data:** workspace loads are RLS-scoped (`fetchWorkspace()`): students fetch only their team and own key logs; organizers fetch the full roster, submissions and latest 2,000 audit rows. A failed load shows a retry/sign-out card instead of a blank screen.
- **Mutations:** async Supabase RPCs and Edge Functions (`submit-repository`, `key-log`, `admin-import`, `admin-students`) replace the synchronous localStorage mutations; all UI call sites await them, show busy states, and surface network/session errors.
- **Key logs:** bytes go to the private `key-logs` Storage bucket via `submit-repository` (4 files × 128 KB, `text/plain`); Postgres stores metadata only. The review viewer fetches each tab's body on demand through `key-log` with loading/error/retry states.
- **Live updates:** no Realtime — light polling every **90 s while the tab is visible**, plus refetch on focus/visibility change.
- **Secrets:** `GITHUB_TOKEN` (server-side PAT) is a Supabase Edge Function secret; `SUPABASE_SERVICE_ROLE_KEY` is used only inside Edge Functions and the local seed script; the browser bundle contains only the project URL and anon/publishable key.
- **₹0 operations:** Cloudflare Pages free static hosting, Supabase Free (Mumbai recommended) kept awake by the twice-weekly `keep-alive.yml` ping, daily `pg_dump` backup artifact from `backup.yml`, campus firewall allowlist limited to `*.pages.dev` and `*.supabase.co`.

---

## Demo mode limitations (offline build)

Without the two `VITE_*` variables this is a complete interactive prototype; the limitations below apply only to that offline demo (each has a production counterpart described above and in the runbook):

- **No server / no Supabase in demo mode.** Data, sessions and password digests live in the browser. Anyone with DevTools access can read or edit them; clearing browser storage erases changes. The production build moves everything to Supabase Postgres with RLS and Supabase Auth.
- **Password hashing** is a salted-by-constant SHA-256 digest for demonstration only; production uses Supabase Auth (bcrypt/scrypt) credentials.
- **GitHub calls** in the demo are unauthenticated (60 requests/hour/IP) and subject to browser CORS (api.github.com supports it). Production validates server-side through `submit-repository` with the PAT and cache.
- **Single admin account** is seeded; there is no admin user-management screen (in either mode — additional admins can be created in Supabase Dashboard/Auth and given an admin `profiles` row).
- **CSV exports** are generated client-side from the loaded workspace in both modes (in production the workspace is the RLS-scoped Supabase data).
- **Excel import** is parsed and validated in the browser; in the demo it is committed locally, in production it is committed in chunks through `admin-import`.
- **Key logs** (`.log`, max 4 × 128 KB) are read in the browser; in the demo they are stored as plain text inside `localStorage` on the submission, so they share the browser's storage quota and are visible to anyone with DevTools access. Production stores bytes in the private `key-logs` bucket and serves them through the role-checked `key-log` Edge Function. In both modes log text is rendered as escaped text, never executed.
- **Repository links** in the review drawer, submission rows, team records and student pages point at `https://github.com/...` and open in a new tab (`target="_blank" rel="noopener noreferrer"`); RepoTrack never clones or executes repository code.
- **Master roster** is a static snapshot generated into `src/lib/masterRoster.ts` (and `supabase/seed/roster.json` for production); roster corrections can be made in the app or via re-import once the event is live, and in the demo are stored only in this browser’s `localStorage`.

---

## Design system

Tokens live at the top of `src/styles/app.css`:

- **Petrol** `#0B2B33` shell and dark panels, **Mist** `#F1F3EE` canvas, **Paper** `#FFFFFF` cards
- **Lime** `#C9F26B` primary action/accent, **Tangerine** `#FF6B3D` alerts/changes requested, **Tide** `#2C7F8D` in-review/info
- **Bricolage Grotesque Variable** for display, **DM Sans Variable** for body, **JetBrains Mono Variable** for data/labels (self-hosted via `@fontsource-variable`)
- Signature elements: the 300-cell Registry Board, stamp-style status receipts, the dark student workspace hero, and log-book chips/flag pills on team and participant records
- Responsive from small mobile widths (390 px) through desktop; respects `prefers-reduced-motion`
