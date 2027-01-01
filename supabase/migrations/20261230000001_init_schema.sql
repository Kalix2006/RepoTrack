-- RepoTrack production schema (Supabase / Postgres).
-- Tables, constraints, indexes, helper functions, Row Level Security and grants.
-- All application writes go through SECURITY DEFINER functions (see 000002_rpc.sql)
-- or Edge Functions using the service role key. Clients only hold SELECT grants.

-- ---------------------------------------------------------------------------
-- Event settings (singleton row, id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  event_name text not null,
  short_name text not null,
  organiser text not null,
  edition text not null,
  max_teams integer not null default 285 check (max_teams > 0),
  max_members_per_team integer not null default 4 check (max_members_per_team > 0),
  max_students integer not null default 1138 check (max_students > 0),
  updated_at timestamptz not null default now()
);

insert into public.event_settings
  (id, event_name, short_name, organiser, edition, max_teams, max_members_per_team, max_students)
values
  (
    1,
    'Most Mobile Applications Developed with AI Assistance by a Team in 12 Hours',
    'World Record Attempt',
    'School of Computing Sciences',
    'Official Log Book · 2027',
    285,
    4,
    1138
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user, role drives authorization.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'student' check (role in ('admin', 'student')),
  name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------------
-- Teams
-- ---------------------------------------------------------------------------
create table if not exists public.teams (
  id text primary key,
  team_code text not null unique,
  team_number integer not null unique,
  team_name text not null,
  venue text not null default '',
  start_time text not null default '',
  completion_time text not null default '',
  total_duration text not null default '',
  app_runs_properly boolean,
  work_log_verified boolean,
  team_qualified boolean,
  remarks text not null default '',
  signature text not null default '',
  created_at timestamptz not null default now()
);

create unique index if not exists teams_name_lower_idx on public.teams (lower(team_name));

-- ---------------------------------------------------------------------------
-- Students
-- ---------------------------------------------------------------------------
create table if not exists public.students (
  id text primary key,
  team_id text not null references public.teams (id) on delete cascade,
  serial_number integer,
  name text not null,
  enrollment_number text not null,
  email text not null,
  department text not null default '',
  chest_number text not null default '',
  app_title text not null default '',
  app_description text not null default '',
  certificate_required boolean,
  paid boolean,
  github_username text not null default '',
  role text not null default 'member' check (role in ('leader', 'member')),
  user_id uuid unique references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint students_enrollment_key unique (enrollment_number),
  constraint students_email_key unique (email),
  constraint students_enrollment_upper_check check (enrollment_number = upper(enrollment_number)),
  constraint students_email_lower_check check (email = lower(email)),
  constraint students_email_format_check check (
    email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'
  )
);

create index if not exists students_team_idx on public.students (team_id);
create unique index if not exists students_serial_idx
  on public.students (serial_number) where serial_number is not null;
create unique index if not exists students_github_lower_idx
  on public.students (lower(github_username)) where github_username <> '';
create unique index if not exists students_chest_lower_idx
  on public.students (lower(chest_number)) where chest_number <> '';
create unique index if not exists students_one_leader_idx
  on public.students (team_id) where role = 'leader';

-- ---------------------------------------------------------------------------
-- Submissions: one per student (every student registers their own repository)
-- ---------------------------------------------------------------------------
create table if not exists public.submissions (
  id text primary key,
  team_id text not null references public.teams (id) on delete cascade,
  student_id text not null unique references public.students (id) on delete cascade,
  repository_url text not null,
  repo_owner text not null,
  repo_name text not null,
  repo_full_name text not null,
  description text,
  default_branch text not null,
  commit_sha text not null,
  commit_message text not null,
  commit_author text not null,
  commit_date timestamptz not null,
  language text,
  stars integer not null default 0,
  forks integer not null default 0,
  open_issues integer not null default 0,
  html_url text not null,
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'changes_requested')),
  locked boolean not null default false,
  submitted_by text not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  checks jsonb not null default '{}'::jsonb
);

create unique index if not exists submissions_repo_lower_idx
  on public.submissions (lower(repo_full_name));
create index if not exists submissions_team_idx on public.submissions (team_id);
create index if not exists submissions_status_idx on public.submissions (status);
create index if not exists submissions_submitted_at_idx on public.submissions (submitted_at desc);

-- ---------------------------------------------------------------------------
-- Key logs: metadata only. File bytes live in the private Storage bucket "key-logs".
-- ---------------------------------------------------------------------------
create table if not exists public.key_logs (
  id uuid primary key default gen_random_uuid(),
  student_id text not null references public.students (id) on delete cascade,
  submission_id text references public.submissions (id) on delete cascade,
  file_name text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 131072),
  storage_path text not null unique,
  uploaded_at timestamptz not null default now()
);

create index if not exists key_logs_student_idx on public.key_logs (student_id);
create index if not exists key_logs_submission_idx on public.key_logs (submission_id);

-- ---------------------------------------------------------------------------
-- Audit log: append-only.
-- ---------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_name text not null,
  actor_role text not null check (actor_role in ('admin', 'student_leader', 'student', 'system')),
  action text not null,
  target text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- Server-side caches and helpers (never exposed to clients)
-- ---------------------------------------------------------------------------
create table if not exists public.github_repo_cache (
  repo_full_name_lower text primary key,
  repo_full_name text not null,
  metadata jsonb not null,
  checked_at timestamptz not null default now()
);

create table if not exists public.submit_attempts (
  id bigserial primary key,
  student_id text not null references public.students (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

create index if not exists submit_attempts_student_time_idx
  on public.submit_attempts (student_id, attempted_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.current_student_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.id from public.students s where s.user_id = auth.uid() limit 1;
$$;

create or replace function public.current_student_team_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.team_id from public.students s where s.user_id = auth.uid() limit 1;
$$;

create or replace function public._audit(
  p_actor_id uuid,
  p_actor_name text,
  p_actor_role text,
  p_action text,
  p_target text,
  p_detail text default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.audit_logs (actor_id, actor_name, actor_role, action, target, detail)
  values (
    p_actor_id,
    left(coalesce(p_actor_name, 'System'), 120),
    p_actor_role,
    left(p_action, 60),
    left(coalesce(p_target, ''), 200),
    left(p_detail, 600)
  );
$$;

-- Creates a profile row whenever an auth user is created (seed script, admin functions).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, name, email)
  values (
    new.id,
    case when new.raw_app_meta_data ->> 'role' = 'admin' then 'admin' else 'student' end,
    coalesce(nullif(new.raw_app_meta_data ->> 'name', ''), ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.event_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.students enable row level security;
alter table public.submissions enable row level security;
alter table public.key_logs enable row level security;
alter table public.audit_logs enable row level security;
alter table public.github_repo_cache enable row level security;
alter table public.submit_attempts enable row level security;

-- Settings: readable by any signed-in user.
drop policy if exists event_settings_select on public.event_settings;
create policy event_settings_select on public.event_settings
  for select to authenticated using (true);

-- Profiles: own row or admin.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

-- Teams: admins see everything; students see their own team.
drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams
  for select to authenticated using (
    public.is_admin() or id = public.current_student_team_id()
  );

-- Students: admins see everything; students see their own team's roster.
drop policy if exists students_select on public.students;
create policy students_select on public.students
  for select to authenticated using (
    public.is_admin()
    or user_id = auth.uid()
    or team_id = public.current_student_team_id()
  );

-- Submissions: admins see everything; students see their team's submissions.
drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions
  for select to authenticated using (
    public.is_admin() or team_id = public.current_student_team_id()
  );

-- Key logs: admins see all metadata; students see their own logs' metadata.
drop policy if exists key_logs_select on public.key_logs;
create policy key_logs_select on public.key_logs
  for select to authenticated using (
    public.is_admin() or student_id = public.current_student_id()
  );

-- Audit log: admins only.
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs
  for select to authenticated using (public.is_admin());

-- github_repo_cache and submit_attempts intentionally have no policies:
-- only SECURITY DEFINER functions and the service role can touch them.

-- ---------------------------------------------------------------------------
-- Grants: clients get SELECT only on the tables they are allowed to read.
-- Writes happen through SECURITY DEFINER RPCs / Edge Functions.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.event_settings to authenticated;
grant select on public.profiles to authenticated;
grant select on public.teams to authenticated;
grant select on public.students to authenticated;
grant select on public.submissions to authenticated;
grant select on public.key_logs to authenticated;
grant select on public.audit_logs to authenticated;

revoke all on public.github_repo_cache from anon, authenticated;
revoke all on public.submit_attempts from anon, authenticated;

revoke all on function public._audit(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.current_student_id() from public, anon;
grant execute on function public.current_student_id() to authenticated;
revoke all on function public.current_student_team_id() from public, anon;
grant execute on function public.current_student_team_id() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
