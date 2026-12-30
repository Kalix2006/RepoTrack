# RepoTrack production runbook (₹0 free tier)

This runbook takes RepoTrack from the repository to a live event deployment on **Cloudflare Pages (static frontend) + Supabase Free (Postgres, Auth, Storage, Edge Functions) + a server-side GitHub PAT**.

The same codebase still runs the offline browser demo when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are absent. Production mode switches on automatically when both variables are present at build time.

```text
Student / Organizer browser
        │  HTTPS (static assets)
        ▼
Cloudflare Pages  ──  dist/  (React + Vite bundle, public/_redirects SPA fallback)
        │
        │  Supabase JS: Auth (JWT) + PostgREST (RLS-protected reads + RPCs)
        ▼
Supabase (Mumbai / ap-south-1, Free plan)
  ├─ Postgres: teams, students, submissions, key_logs (metadata only), audit_logs, profiles,
  │            event_settings, github_repo_cache, submit_attempts
  ├─ Auth: 1 admin + 1,138 student accounts (email + password)
  ├─ Storage: private bucket `key-logs` (no client policies; Edge Functions only)
  └─ Edge Functions: health, submit-repository, key-log, admin-import, admin-students
                         │
                         ▼
              GitHub REST API with server-side PAT (5,000 req/hour)
```

## What is already in the repository

| Path | Purpose |
| --- | --- |
| `supabase/migrations/20261230000001_init_schema.sql` | Tables, constraints, indexes, helper functions, RLS, grants |
| `supabase/migrations/20261230000002_rpc.sql` | SECURITY DEFINER RPCs for every mutation, login email resolution, `public_stats()` |
| `supabase/migrations/20261230000003_storage.sql` | Private `key-logs` bucket (128 KB/file, `text/plain`) |
| `supabase/functions/*` | `health`, `submit-repository`, `key-log`, `admin-import`, `admin-students` |
| `supabase/config.toml` | `verify_jwt = false` per function (each function verifies the JWT itself so CORS preflights work) |
| `supabase/seed/roster.json` + `scripts/seed-supabase.mjs` | Idempotent seed: admin + 1,138 auth users, 285 teams, 1,138 students, `roster.seeded` audit entry |
| `.github/workflows/keep-alive.yml` | Pings `/health` twice a week so the Free project does not pause |
| `.github/workflows/backup.yml` | Daily `pg_dump` uploaded as a 14-day workflow artifact |
| `public/_redirects` | `/* /index.html 200` — deep links such as `/admin/teams` work on Pages |
| `.env.example` | Frontend build variables (leave empty for demo mode) |

## Prerequisites

- Node.js **20.19+ or 22.12+** and npm.
- A free **Supabase** account (organization + one Free project).
- A free **Cloudflare** account (Pages).
- A **GitHub** account for the code repository (needed for Actions and Pages integration) and a GitHub **Personal Access Token (PAT)** for server-side repository validation.
- A terminal on your machine for the one-time seed and CLI commands. **Never put the service-role key, database password or PAT into the frontend, the repository, `.env.local` committed to git, or chat.**
- Values to collect as you go:

| Value | Where to find it |
| --- | --- |
| `project-ref` | Supabase project URL: `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API Keys → `anon` / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page → `service_role` secret key (local terminal only) |
| `GITHUB_TOKEN` | GitHub → Settings → Developer settings → Personal access tokens |
| `SUPABASE_DB_URL` | Supabase Dashboard → Connect / Database settings → connection string with password |
| `SUPABASE_FUNCTIONS_URL` | `https://<project-ref>.supabase.co/functions/v1` |

---

## Step 1 — Create the Supabase project

1. Create a project on the **Free** plan. Choose the region closest to campus (for India: **South Asia / Mumbai, `ap-south-1`**). Save the database password in a password manager.
2. Wait until the project is healthy.
3. Open **Project Settings → API Keys** and copy the project URL, the `anon` (publishable) key and the `service_role` secret key.
4. Open **Project Settings → Database** and copy the **connection string** (Direct or Session pooler, port 5432). If your network is IPv4-only, or for GitHub Actions, use the **Session pooler** string (`postgres.<project-ref>@...pooler.supabase.com:5432`). URL-encode any special characters in the password.

## Step 2 — Apply the migrations

Every migration is idempotent enough to be re-run on a fresh project; apply them **in filename order**.

### Option A — SQL Editor (fastest, no CLI or Docker needed)

In the Supabase Dashboard → **SQL Editor**, create a query, paste the full contents of each file and run it before moving to the next:

1. `supabase/migrations/20261230000001_init_schema.sql`
2. `supabase/migrations/20261230000002_rpc.sql`
3. `supabase/migrations/20261230000003_storage.sql`

The first migration inserts the singleton `event_settings` row; the third creates the private `key-logs` Storage bucket by inserting into `storage.buckets`.

### Option B — Supabase CLI (tracks migrations in `supabase_migrations`)

```bash
# Run from the repository root. Docker is NOT required for remote db push.
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --db-url "postgresql://postgres:<password>@<pooler-host>:5432/postgres"
```

`npx supabase link` may update `project_id` in `supabase/config.toml` to your project ref; that is harmless.

### Verify the schema

Run in the SQL Editor:

```sql
-- Tables
select tablename from pg_tables
where schemaname = 'public'
order by 1;
-- Expect: audit_logs, event_settings, github_repo_cache, key_logs, profiles,
--         students, submissions, submit_attempts, teams

-- Public stats should work without any data beyond the settings row
select public.public_stats();

-- Bucket configuration
select id, public, file_size_limit, allowed_mime_types
from storage.buckets where id = 'key-logs';
-- Expect: key-logs | false | 131072 | {text/plain}

-- RPCs that must be callable by anon/authenticated
select has_function_privilege('anon', 'public.public_stats()', 'execute') as anon_public_stats,
       has_function_privilege('anon', 'public.resolve_login_email(text)', 'execute') as anon_resolve_login;
-- Expect: true | true

-- Internal helpers must NOT be callable by anon
select has_function_privilege('anon', 'public.app_create_team(text, text)', 'execute') as anon_create_team;
-- Expect: false
```

## Step 3 — Configure Supabase Auth

Dashboard → **Authentication**:

1. **Sign In / Providers → Email**: keep Email enabled, **disable "Allow new users to sign up"**. All accounts are created by the seed script or by organizers; no public self-registration.
2. **Sessions**: set **JWT expiry** to **43200 seconds (12 hours)**. Keep refresh-token rotation enabled.
3. **Rate Limits**: raise **"Rate limit for token refreshes"** (`rate_limit_token_refresh`) from the default to **1000 per 5 minutes per IP** (~1,000 students refreshing sessions behind the campus NAT). Supabase's default is far too low for a shared campus IP. The rest of the auth limits can stay at their defaults.
4. **URL Configuration**: set **Site URL** to your Cloudflare Pages URL (for example `https://repotrack.pages.dev`). Add it (and any custom domain) to **Redirect URLs** as well. RepoTrack does not send magic links or confirmation emails, so this is only for completeness.
5. Leave "Confirm email" on or off as you prefer — seeded users are created with `email_confirm: true`, so no confirmation email is required.

> If the dashboard labels differ slightly between Supabase versions, the settings you are looking for are: disable signups, JWT expiry ≈ 12 h, and the per-IP token-refresh rate limit raised to ~1,000 / 5 min.

## Step 4 — Create the GitHub PAT and deploy Edge Functions

### 4.1 GitHub token

Create a **fine-grained personal access token** with:
- Resource owner: your GitHub account (or an organization that owns the repos being validated),
- Repository access: **Public repositories (read-only)**,
- Permissions: read-only repository metadata / contents (the functions call `GET /repos/{owner}/{repo}` and `GET /repos/{owner}/{repo}/commits`),
- Expiry: long enough to cover the event (set a reminder to rotate it).

A classic token with **no scopes** also works for public repository metadata. Either way, the authenticated limit is **5,000 requests/hour** (shared per token). The `submit-repository` function caches successful GitHub lookups in `github_repo_cache` for 10 minutes and can serve stale cache entries when GitHub is rate-limited.

### 4.2 Set function secrets

Supabase automatically injects `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` into every Edge Function. You only need to add the GitHub token:

```bash
npx supabase secrets set GITHUB_TOKEN=<your-pat> --project-ref <project-ref>
```

If the project uses Supabase's newer API key scheme and the auto-injected `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` are missing, set them explicitly as function secrets (`auth.http` uses `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`). Never put these values in the frontend.

### 4.3 Deploy the functions

```bash
npx supabase functions deploy health submit-repository key-log admin-import admin-students --project-ref <project-ref>
```

- `supabase/config.toml` sets `verify_jwt = false` for all five functions (authentication happens inside each function via `auth.getUser`; `admin-*` functions additionally require an admin profile). If your CLI version ignores per-function `verify_jwt` from the config, pass `--no-verify-jwt` or set it per function in the Dashboard.
- Functions import `npm:@supabase/supabase-js@2` directly from `deno.land`/`npm` — no Docker or Deno installation is needed to deploy with the CLI.
- Do **not** deploy the `_shared` directory as a function; it is bundled automatically.

### 4.4 Verify

```bash
curl --fail --silent "https://<project-ref>.supabase.co/functions/v1/health"
# {"ok":true,"data":{"status":"ok","time":"..."}}
```

A request to `submit-repository` without a Bearer token should return `401 {"ok":false,"error":"Please sign in to continue."}` — that confirms the function is deployed and enforcing auth itself.

## Step 5 — Seed the master roster

The seed script creates, idempotently:

- admin account `admin@repotrack.in` / `admin123` (display name **Meera Krishnan**, profile role `admin`),
- 1,138 student auth accounts `<enrollment lowercase>@campus.edu` / `student123`, all email-confirmed,
- 285 teams and 1,138 student rows with the official log-book fields and stable ids,
- one `roster.seeded` audit entry when the audit log is empty.

Run it from a local terminal (never in CI logs or a browser):

```powershell
# PowerShell
$env:SUPABASE_URL = "https://<project-ref>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<service-role-secret>"
npm run seed:supabase
```

```bash
# bash / zsh
SUPABASE_URL="https://<project-ref>.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="<service-role-secret>" \
npm run seed:supabase
```

Expected output: `Seed complete.` followed by the admin email/id, number of auth accounts created this run, and database counts (`teams in database: 285`, `students in database: 1138`).

Notes:
- Re-running the script is safe: existing auth users, teams and students are left unchanged. Missing students are created.
- Auth admin API rate limits apply while creating ~1,138 users: the script uses 8 concurrent workers and retries; expect a few minutes. If the run is interrupted, run it again — it resumes by listing existing users.
- **After seeding, change the admin password** (`admin123` is public in the demo docs) via Dashboard → Authentication → Users → `admin@repotrack.in` → Reset/Update password (or ask the admin to change it before distributing the URL).
- Students share the default password `student123` unless you distribute individual passwords. This is the biggest operational risk of the ₹0 design: anyone who knows a classmate's enrollment number and the default password can sign in as them. Mitigations: collect signed participation/acceptable-use confirmation, keep the default-password window short, and consider a bulk password reset using the Auth admin API (`updateUserById`) with per-student random passwords printed on log-book slips.
- Clear the environment variables from your terminal when finished (`Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY`).

Verify in the SQL Editor:

```sql
select count(*) as teams from public.teams;       -- 285
select count(*) as students from public.students; -- 1138
select public.public_stats();
```

## Step 6 — Deploy the frontend to Cloudflare Pages

1. Push this repository to GitHub (private repository is fine).
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** and pick the repository.
3. Build settings:
   - Framework preset: **Vite** (or None with the same values)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/` (repository root)
   - Add an environment variable `NODE_VERSION=22` if Pages defaults to an older Node version.
4. Environment variables (Production **and** Preview if you want preview builds to use the same backend):

   | Variable | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | the `anon` / publishable key |

5. Save and deploy. Because both `VITE_*` variables exist at build time, the app is now in **production mode**:
   - the login page shows the production sign-in form and live registry totals (no demo buttons, no "Reset demo data", no demo credentials),
   - data comes from Supabase with RLS and async RPC/Edge Function calls,
   - key logs upload to the private Storage bucket through `submit-repository` and are fetched on demand through `key-log`.
6. Note the Pages URL (`https://<project>.pages.dev`). Optionally attach a custom domain. Re-check Step 3's Site URL / Redirect URLs if you add one.
7. `public/_redirects` (containing `/* /index.html 200`) is copied into `dist/` automatically, so deep links and refreshes such as `/admin/teams` or `/app/submit` work.

> If a variable is added after the first build, trigger a new deployment — Vite bakes `VITE_*` values at build time.

**Campus firewall allowlist:** the event network only needs outbound HTTPS (443) to:
- `*.pages.dev` (and your custom domain, if used),
- `*.supabase.co` (Auth, PostgREST RPCs, Edge Functions — all under `https://<project-ref>.supabase.co`),
- optionally `api.github.com` (only needed for the offline demo's browser-side validation; production validation runs from Supabase to GitHub, not from the browser).

No `*.supabase.in`, WebSocket/Realtime, or Storage direct host is required — key logs are served through `*.supabase.co/functions/v1/key-log`.

## Step 7 — GitOps: keep-alive and backup workflows

In the GitHub repository → **Settings → Secrets and variables → Actions**, add:

| Secret | Value |
| --- | --- |
| `SUPABASE_DB_URL` | Postgres connection string including the database password (Session pooler string is safest from IPv4-only runners). URL-encode special characters. |
| `SUPABASE_FUNCTIONS_URL` | `https://<project-ref>.supabase.co/functions/v1` |

Then:
1. Open **Actions → Supabase keep-alive → Run workflow** and confirm it succeeds (`{"ok":true,...}`).
2. Open **Actions → Database backup → Run workflow** and confirm the artifact `repotrack-db-backup-<run_id>` is produced and downloadable.

Schedules:
- Keep-alive runs **Mondays and Thursdays at 03:17 UTC (08:47 IST)**. Free Supabase projects pause after **7 days without activity**; two pings a week keep it awake during the event window. If the repository has had no pushes for 60 days, GitHub disables scheduled workflows — run the workflow manually the day before the event if needed.
- Backup runs **daily at 20:30 UTC (02:00 IST)** and keeps the SQL dump as a workflow artifact for **14 days**. This complements, but does not replace, running a fresh backup right after the event and archiving it permanently.
- Note: `scripts/seed-supabase.mjs` and the workflows assume the workflow lives on the repository's default branch.

## Step 8 — Production smoke test (do this before announcing the URL)

Use the live Pages URL, not localhost, and ideally test on the campus network too.

| # | Check | Expected |
| --- | --- | --- |
| 1 | Open `/login` in a private window. | Production login page, live registry totals (285 teams, 1,138 participants) load from `public_stats()`. No demo buttons, credentials or reset action. |
| 2 | Sign in as admin (`admin@repotrack.in` + new password). | Admin overview loads 285 teams / 1,138 students; registry board shows 300 cells, all "Awaiting repo". |
| 3 | In Profile/Network tooling, verify no request carries the service-role key or GitHub PAT. | Only `anon`/publishable key and user JWT are visible. |
| 4 | Sign in as a test student by **enrollment number** (`2426K0207` / `student123`) in another browser profile. | Student overview opens, team roster, log-book entry and submission desk load; badge shows "Awaiting repo". |
| 5 | Submit a real public GitHub repo with 2 `.log` files (one multi-KB, one small). | Validation succeeds; toast reports `... with 2 key logs.`; status becomes **In review**; team page lists your repo. |
| 6 | As admin, open Submissions → the new submission. | Starts with only the first log loaded; key-log tabs switch files and lazily fetch through `key-log`; **Copy** and **Download** work; size/line count/uploaded time shown. |
| 7 | Try a duplicate repo from another student, a private repo, a non-GitHub URL, a `.txt` file, an empty `.log`, and a file over 128 KB. | Each is rejected with a specific message; duplicate names the existing owner. |
| 8 | As admin, **Request changes** with a note → student sees the note, resubmits keeping one old log and adding a new one, removes the other. | Resubmission returns to In review with exactly the kept + new logs (max 4); old removed log can't be fetched. |
| 9 | Admin **Verify** one submission, **Lock** another, then try to edit the locked one as the student. | Verified is read-only; locked shows "This link is locked"; unlock restores editing. |
| 10 | Admin **Export CSV** on Reports (Submissions, Teams, Students). | UTF-8 BOM CSV opens in Excel; Submissions includes `Key Log Files` (`; `-separated), `Key Log Count`, `Latest Key Log Uploaded At (UTC)`, `Total Key Log Size (Bytes)`; files list matches the submission. |
| 11 | Admin Teams → **Import Excel** with a 3-row test file (use the template); also try an old 5-column sheet. | Preview validates rows; import creates team/students and each student can immediately sign in with `student123`; audit log records `teams.imported`. |
| 12 | Admin Activity page. | Sign-ins, submissions, review actions and import are listed with actor and timestamp; search and category filters work. |
| 13 | Resize to 390 px width on login, student desktop, admin teams and the review drawer. | No horizontal overflow; key-log tabs and upload list wrap cleanly. |
| 14 | Sign out and use browser Back. | Redirected to `/login`; protected routes do not render cached workspace. |
| 15 | Sign in with 3–5 real student accounts simultaneously (different browsers/profiles) and submit. | All succeed without 429s; other signed-in tabs pick up changes within ~90 s (or immediately on tab focus). |
| 16 | Try `/admin/teams` directly in a fresh tab (cool URL) and with a student account. | Admin deep link loads after sign-in; student is redirected to `/app`. |

Clean up test submissions/teams afterwards: delete the imported test team if needed; test submissions can be left marked "changes requested" or removed via SQL only if the event has not started (prefer resetting the project once with a clean seed if you want zero test rows: truncate `submissions`, `key_logs`, `audit_logs` and re-run `npm run seed:supabase`; delete uploaded objects from Storage → `key-logs`).

## Event-day operations

### T-1 day

- [ ] Confirm the Free project is **not paused** (Supabase Dashboard shows Active) and run the keep-alive workflow manually.
- [ ] Run the backup workflow manually and download/archive the artifact.
- [ ] Confirm `GITHUB_TOKEN` expiry is after the event and the token still works (health check / one test submission).
- [ ] Confirm Auth settings: signups disabled, JWT expiry 43,200 s, token-refresh limit raised. Verify the values stuck after any dashboard changes.
- [ ] Freeze code changes (or test any deploy on a preview branch first). Re-run the smoke test table if anything changed.
- [ ] Give organizers the admin URL and updated admin password through a separate channel from the public URL.
- [ ] Send students their enrollment numbers and the sign-in instructions; stagger sign-in by team/venue if possible. Warn that the default password may be changed by organizers.

### During the event

- **Sign-ins:** ask students to sign in during a short, staggered window per venue before the 12-hour clock starts. If someone sees "Too many sign-in attempts", wait 60 seconds and retry.
- **Submissions:** each student submits their own repo; up to 4 `.log` files of 128 KB each are optional. Resubmission is allowed until an organizer locks/verifies.
- **Admin review:** Submissions page → review drawer. Key log bodies are fetched only when a tab is opened and cached per page session.
- **Monitoring:** watch Supabase Dashboard → Reports/Logs for Edge Function errors and Database size; watch GitHub rate limit if many invalid submissions are attempted (`github_repo_cache` reduces repeat calls for 10 minutes per repo).
- **If GitHub validation fails:** the UI shows a specific message (not found / private / empty / rate limited / timeout). Never switch the frontend to the demo mode during the event; fix the token secret or wait for the rate-limit window and retry.

### After the event

1. Trigger the **Database backup** workflow manually and permanently archive the artifact (14-day retention is short).
2. Export **Submissions**, **Teams** and **Students** CSVs from Reports and store them in the official records folder.
3. Optionally export the `key-logs` bucket contents via Dashboard → Storage (organizer-only) if the log bodies must be archived with the audit trail. Postgres holds metadata only.
4. Keep the Supabase project and Pages deployment read-only/archived; don't delete the project until the results are certified.

## Capacity notes and estimates (₹0 plan)

| Resource | Usage at event scale (300 concurrent students, 1,138 accounts) |
| --- | --- |
| **Workspace polling** | Every signed-in tab refetches on focus and every **90 s** only while visible. RLS narrows students to their own team (4 students, 1 team, ≤4 submissions, own key-log metadata) — a few KB per poll. Admins fetch the full roster + latest 2,000 audit rows; keep only 1–3 organizer tabs open. |
| **Egress** | Public stats on `/login` is tiny. Assuming ~20 KB per student poll × 300 tabs × 40 polls/h ≈ 240 MB/hour worst case while every tab is visibly idling; typical event traffic (students on submission page for minutes) is far lower. The 5 GB/month Free egress budget fits the event; ask students not to leave idle tabs open all day. |
| **Postgres size** | 1,138 student rows, 285 teams, ≤1,138 submissions, ≤4,552 key-log metadata rows and a few thousand audit entries: single-digit MB, far below the 500 MB Free limit. |
| **Storage `key-logs`** | Worst case 4 × 128 KB × 1,138 students = **~583 MB** (under the 1 GB Free limit). Typical `.log` files are far smaller. Keep the `key-logs` bucket free of unrelated files. |
| **GitHub API** | Every successful submission performs 2 REST calls (repo + latest commit), cached 10 min per repo. 1,138 students × 2 = ~2,276 calls for the whole event — well under the PAT's 5,000/hour limit even with retries. Invalid/private/empty attempts also consume calls; keep the token valid. |
| **Edge Functions** | Invoked only for submissions (`submit-repository`), key-log downloads (`key-log`), admin imports/student changes (`admin-import`, `admin-students`) and health checks — not by polling. Roughly a few thousand invocations for the event, far below the Free plan's monthly allowance. |
| **Auth** | ~1,150 password sign-ins + token refreshes every ~hour behind one campus IP; the raised `rate_limit_token_refresh` (~1,000 per 5 min) and 12 h JWT expiry keep this within limits. Stagger sign-ins to avoid bursts. |
| **Realtime** | Not used (no Realtime connections). |

### Optional load test

Run a small k6 (or Postman/Newman) script against production **before** the event, or against a separate staging project:

- `GET /functions/v1/health` at 10–20 iterations to confirm cold-start latency (typically 0.3–1.5 s on Free).
- `POST /rest/v1/rpc/public_stats` with the anon key repeatedly (consistent with 300 login-page opens).
- Sign in 20–30 test student accounts in parallel with `POST /auth/v1/token?grant_type=password`, then fetch workspace tables; confirm no 429 and p95 latency under a couple of seconds.
- Do **not** load-test `submit-repository` with fake URLs at high volume: each attempt consumes the per-student 5/minute limit and GitHub API quota. If you must, use a staging Supabase project.

## Free-tier limits and residual risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Free project pauses after 7 days of inactivity | Site sign-in fails until resumed | Keep-alive workflow twice a week; manual check T-1 day; Supabase Dashboard can resume a paused project. |
| Shared campus NAT IP vs. Auth rate limits | Many students blocked with 429 during sign-in | Disabled signups; raised token-refresh limit to ~1,000/5 min; 12 h JWT so refresh is rare; staggered sign-in by venue. If sign-in itself is limited, stagger more aggressively. |
| GitHub PAT rate limit (5,000/h) or expiry | Submission validation errors | 10-min `github_repo_cache` with stale fallback; 2 calls per successful submit; rotate/verify token before event; monitor GitHub rate-limit headers. |
| Default student password `student123` | Impersonation; one student could submit another's repo | Organizer-issued passwords or bulk reset before the event; audit log records actor + submission; repositories are unique per student; lock/verify during review. Change the admin password immediately. |
| Public anon key in the bundle | None by itself — RLS and RPC grants restrict access | All writes go through SECURITY DEFINER RPCs or Edge Functions that re-check role/ownership; service role and PAT never reach the browser. Keep `key-logs` bucket private with no Storage policies. |
| CORS `Access-Control-Allow-Origin: *` on Edge Functions | Any site can call functions | Every function still requires a valid Supabase JWT; `admin-*` requires an admin profile; `health` exposes no data. Optionally restrict origins later by editing `_shared/http.ts`. |
| Free plan has no managed point-in-time recovery | Data loss on operator error | Daily `pg_dump` workflow artifact (14 days) + manual post-event archive; avoid destructive SQL once the event starts. |
| `localStorage` session token on shared lab PCs | Session reuse | Tell students to sign out on shared machines; 12 h JWT expires; organizers can reset a user's password if needed. |
| Browser/network failure mid-submit | Orphan uploads in Storage if DB commit fails | `submit-repository` removes newly uploaded objects when the DB step fails; retry is safe (per-student rate limit 5/min). |
| Excel import chunking | Very large imports (1,200 rows) take multiple function calls | `admin-import` accepts ≤50 rows / ≤100 new teams per call; the frontend chunks and resumes from already-created teams on retry; audit logs one `teams.imported` entry. |
| No Realtime | Other tabs see changes up to ~90 s late | Focus/visibility refetch plus 90 s polling; organizers should refresh the review drawer after a student says they resubmitted. |
| Cold starts on Free Edge Functions | First validation after idle takes a bit longer | Health pings keep the project active; the UI shows a validating state; GitHub timeout is 15 s. |
| Default seed password visible in repo | Anyone reading the README/repo knows demo credentials | Fine only for the offline demo; production must change the admin password and plan student credential distribution. |

## Rollback and recovery

- **Frontend:** Cloudflare Pages keeps every deployment — use **Deployments → … → Rollback** to return to the previous build. To rebuild the demo bundle instead, remove the two `VITE_*` variables and redeploy.
- **Edge Functions:** redeploy a previous commit (`npx supabase functions deploy <name> --project-ref <ref>`); or roll back the repository and re-run the deploy command.
- **Database:** migrations are forward-only (no down migrations). To restore: download a backup artifact, create a fresh Supabase project (or reset the existing one carefully), apply migrations 0001–0003, then `psql "$SUPABASE_DB_URL" -f repotrack-YYYYMMDDTHHMMSSZ.sql` (the dump includes schema objects; on a fresh project run only the restore file, or run migrations first if the dump was data-only). Re-seed only if needed, redeploy functions and update Cloudflare env vars if the project ref changed.
- **Lost secrets:** rotate `GITHUB_TOKEN` (GitHub → revoke and recreate; `npx supabase secrets set GITHUB_TOKEN=...`). If the service-role key leaks, rotate it in Dashboard → API Keys and re-run the seed only if needed (functions read it from injected secrets automatically).

## Appendix — settings checklist

```text
[ ] Supabase project created (Free, Mumbai)
[ ] Migrations 0001, 0002, 0003 applied and verified
[ ] Auth: signups disabled, JWT expiry 43200 s, token-refresh limit ~1000/5 min, Site URL set
[ ] Edge Functions deployed: health, submit-repository, key-log, admin-import, admin-students
[ ] Function secret GITHUB_TOKEN set; /health returns ok
[ ] Master roster seeded: 285 teams, 1138 students, admin profile
[ ] Admin password changed from admin123; student password distribution plan agreed
[ ] Cloudflare Pages: build `npm run build`, output `dist`, VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY set
[ ] public/_redirects deployed (SPA deep links work)
[ ] GitHub Actions secrets: SUPABASE_DB_URL, SUPABASE_FUNCTIONS_URL
[ ] keep-alive + backup workflows manually verified
[ ] Campus firewall allowlist: *.pages.dev, *.supabase.co
[ ] Smoke-test table passed on the live URL, including 2 key logs and a 390 px viewport
```
