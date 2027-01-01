-- RepoTrack RPC layer.
-- Every application write goes through one of these SECURITY DEFINER functions.
-- Clients (authenticated role) can execute the app_* functions below, but each
-- function checks the caller's role/ownership itself using auth.uid().
-- Return values are camelCase jsonb shaped like the frontend types.

-- ---------------------------------------------------------------------------
-- Internal helpers (not callable by clients)
-- ---------------------------------------------------------------------------

-- Who is calling? Admin profile → student → fallback system.
create or replace function public._actor_json()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'id', p.id,
        'name', coalesce(nullif(p.name, ''), 'Admin'),
        'role', 'admin'
      )
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    ),
    (
      select jsonb_build_object(
        'id', s.user_id,
        'name', s.name,
        'role', case when s.role = 'leader' then 'student_leader' else 'student' end
      )
      from public.students s
      where s.user_id = auth.uid()
    ),
    jsonb_build_object('id', null, 'name', 'System', 'role', 'system')
  );
$$;

create or replace function public._team_json(t public.teams)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', t.id,
    'teamCode', t.team_code,
    'teamNumber', t.team_number,
    'teamName', t.team_name,
    'venue', t.venue,
    'startTime', t.start_time,
    'completionTime', t.completion_time,
    'totalDuration', t.total_duration,
    'adjudication', jsonb_build_object(
      'appRunsProperly', t.app_runs_properly,
      'workLogVerified', t.work_log_verified,
      'teamQualified', t.team_qualified,
      'remarks', t.remarks,
      'signature', t.signature
    ),
    'createdAt', t.created_at
  );
$$;

create or replace function public._student_json(s public.students)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'id', s.id,
    'teamId', s.team_id,
    'serialNumber', s.serial_number,
    'name', s.name,
    'enrollmentNumber', s.enrollment_number,
    'email', s.email,
    'department', s.department,
    'chestNumber', s.chest_number,
    'appTitle', s.app_title,
    'appDescription', s.app_description,
    'certificateRequired', s.certificate_required,
    'paid', s.paid,
    'githubUsername', s.github_username,
    'role', s.role,
    'passwordHash', '',
    'createdAt', s.created_at
  );
$$;

create or replace function public._submission_json(p_submission_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', s.id,
    'teamId', s.team_id,
    'studentId', s.student_id,
    'repositoryUrl', s.repository_url,
    'repoOwner', s.repo_owner,
    'repoName', s.repo_name,
    'repoFullName', s.repo_full_name,
    'description', s.description,
    'defaultBranch', s.default_branch,
    'commitSha', s.commit_sha,
    'commitMessage', s.commit_message,
    'commitAuthor', s.commit_author,
    'commitDate', s.commit_date,
    'language', s.language,
    'stars', s.stars,
    'forks', s.forks,
    'openIssues', s.open_issues,
    'htmlUrl', s.html_url,
    'status', s.status,
    'locked', s.locked,
    'submittedBy', s.submitted_by,
    'submittedAt', s.submitted_at,
    'updatedAt', s.updated_at,
    'reviewedBy', s.reviewed_by,
    'reviewedAt', s.reviewed_at,
    'reviewNote', s.review_note,
    'verifiedBy', s.verified_by,
    'verifiedAt', s.verified_at,
    'checks', s.checks,
    'keyLogs', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', k.id,
            'name', k.file_name,
            'size', k.size_bytes,
            'uploadedAt', k.uploaded_at
          )
          order by k.uploaded_at, k.id
        )
        from public.key_logs k
        where k.submission_id = s.id
      ),
      '[]'::jsonb
    )
  )
  from public.submissions s
  where s.id = p_submission_id;
$$;

-- ---------------------------------------------------------------------------
-- Public (unauthenticated) endpoints used by the sign-in page
-- ---------------------------------------------------------------------------

create or replace function public.public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'eventName', (select event_name from public.event_settings where id = 1),
    'shortName', (select short_name from public.event_settings where id = 1),
    'organiser', (select organiser from public.event_settings where id = 1),
    'edition', (select edition from public.event_settings where id = 1),
    'maxTeams', (select max_teams from public.event_settings where id = 1),
    'maxStudents', (select max_students from public.event_settings where id = 1),
    'teams', (select count(*) from public.teams),
    'students', (select count(*) from public.students),
    'submissions', (select count(*) from public.submissions),
    'submittedTeams', (select count(distinct team_id) from public.submissions),
    'verified', (select count(*) from public.submissions where status = 'verified'),
    'pending', (select count(*) from public.submissions where status = 'pending'),
    'changesRequested', (select count(*) from public.submissions where status = 'changes_requested'),
    'keyLogs', (select count(*) from public.key_logs)
  );
$$;

-- Maps an enrollment number to the student's campus email; emails pass through lower-cased.
create or replace function public.resolve_login_email(p_identifier text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_identifier text := lower(btrim(coalesce(p_identifier, '')));
begin
  if v_identifier = '' then
    return null;
  end if;
  if position('@' in v_identifier) > 0 then
    return v_identifier;
  end if;
  return (
    select s.email
    from public.students s
    where lower(s.enrollment_number) = v_identifier
    limit 1
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Audit (client-callable subset: sign-in / sign-out / report exports)
-- ---------------------------------------------------------------------------

create or replace function public.app_log_audit(
  p_action text,
  p_target text default '',
  p_detail text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor jsonb := public._actor_json();
  v_role text := coalesce(v_actor->>'role', 'system');
begin
  if v_role = 'system' then
    raise exception 'You must be signed in to record an audit entry.' using errcode = '42501';
  end if;
  if p_action is null or p_action not in ('auth.login', 'auth.logout', 'report.exported') then
    raise exception 'Unsupported audit action.';
  end if;
  if p_action = 'report.exported' and v_role <> 'admin' then
    raise exception 'Only organizers can export reports.' using errcode = '42501';
  end if;

  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_role,
    p_action,
    coalesce(p_target, ''),
    p_detail
  );
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Team and student administration (organizers only)
-- ---------------------------------------------------------------------------

create or replace function public.app_create_team(
  p_team_name text,
  p_venue text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.event_settings;
  v_name text := btrim(regexp_replace(coalesce(p_team_name, ''), '[[:space:]]+', ' ', 'g'));
  v_venue text := btrim(regexp_replace(coalesce(p_venue, ''), '[[:space:]]+', ' ', 'g'));
  v_next_code integer;
  v_next_number integer;
  v_team public.teams;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can create teams.' using errcode = '42501';
  end if;

  select * into v_settings from public.event_settings where id = 1 for update;

  if char_length(v_name) < 2 then
    raise exception 'Enter a team name with at least 2 characters.';
  end if;
  if char_length(v_name) > 60 then
    raise exception 'Keep the team name under 60 characters.';
  end if;
  if char_length(v_venue) > 60 then
    raise exception 'Keep the venue under 60 characters.';
  end if;
  if (select count(*) from public.teams) >= v_settings.max_teams then
    raise exception 'All % team slots are filled. Delete an empty team before adding another.',
      v_settings.max_teams;
  end if;
  if exists (select 1 from public.teams where lower(team_name) = lower(v_name)) then
    raise exception 'A team with this name already exists.';
  end if;

  select coalesce(max(case when team_code ~ '[0-9]' then (regexp_replace(team_code, '[^0-9]', '', 'g'))::integer end), 0) + 1
    into v_next_code
    from public.teams;
  select coalesce(max(team_number), 0) + 1 into v_next_number from public.teams;

  insert into public.teams (id, team_code, team_number, team_name, venue)
  values (
    'team-' || gen_random_uuid()::text,
    'TEAM-' || lpad(v_next_code::text, 3, '0'),
    v_next_number,
    v_name,
    v_venue
  )
  returning * into v_team;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'team.created',
    v_team.team_code || ' · ' || v_team.team_name,
    'Team ID ' || v_team.team_code || ' assigned' ||
      case when v_team.venue <> '' then ' · venue ' || v_team.venue else '' end
  );

  return public._team_json(v_team);
end;
$$;

create or replace function public.app_update_team(
  p_team_id text,
  p_team_name text,
  p_venue text,
  p_start_time text,
  p_completion_time text,
  p_total_duration text,
  p_app_runs_properly boolean,
  p_work_log_verified boolean,
  p_team_qualified boolean,
  p_remarks text,
  p_signature text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team public.teams;
  v_name text := btrim(regexp_replace(coalesce(p_team_name, ''), '[[:space:]]+', ' ', 'g'));
  v_venue text := btrim(regexp_replace(coalesce(p_venue, ''), '[[:space:]]+', ' ', 'g'));
  v_start text := btrim(regexp_replace(coalesce(p_start_time, ''), '[[:space:]]+', ' ', 'g'));
  v_completion text := btrim(regexp_replace(coalesce(p_completion_time, ''), '[[:space:]]+', ' ', 'g'));
  v_duration text := btrim(regexp_replace(coalesce(p_total_duration, ''), '[[:space:]]+', ' ', 'g'));
  v_remarks text := btrim(regexp_replace(coalesce(p_remarks, ''), '[[:space:]]+', ' ', 'g'));
  v_signature text := btrim(regexp_replace(coalesce(p_signature, ''), '[[:space:]]+', ' ', 'g'));
  v_changes text[] := array[]::text[];
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can edit teams.' using errcode = '42501';
  end if;

  select * into v_team from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'Team not found.';
  end if;

  if char_length(v_name) < 2 then
    raise exception 'Enter a team name with at least 2 characters.';
  end if;
  if char_length(v_name) > 60 then
    raise exception 'Keep the team name under 60 characters.';
  end if;
  if exists (
    select 1 from public.teams
    where id <> p_team_id and lower(team_name) = lower(v_name)
  ) then
    raise exception 'A team with this name already exists.';
  end if;
  if char_length(v_venue) > 60 then
    raise exception 'Keep the venue under 60 characters.';
  end if;
  if char_length(v_start) > 20 then
    raise exception 'Keep the start time under 20 characters (e.g. 09:00).';
  end if;
  if char_length(v_completion) > 20 then
    raise exception 'Keep the completion time under 20 characters (e.g. 21:00).';
  end if;
  if char_length(v_duration) > 30 then
    raise exception 'Keep the total duration under 30 characters (e.g. 12h 00m).';
  end if;
  if char_length(v_remarks) > 400 then
    raise exception 'Keep the adjudicator remarks under 400 characters.';
  end if;
  if char_length(v_signature) > 80 then
    raise exception 'Keep the signature under 80 characters.';
  end if;

  if v_name is distinct from v_team.team_name then
    v_changes := array_append(v_changes, 'Renamed from “' || v_team.team_name || '”');
  end if;
  if v_venue is distinct from v_team.venue then
    v_changes := array_append(v_changes, case when v_venue <> '' then 'Venue set to ' || v_venue else 'Venue cleared' end);
  end if;
  if v_start is distinct from v_team.start_time
     or v_completion is distinct from v_team.completion_time
     or v_duration is distinct from v_team.total_duration then
    v_changes := array_append(v_changes, 'Schedule updated');
  end if;
  if p_app_runs_properly is distinct from v_team.app_runs_properly
     or p_work_log_verified is distinct from v_team.work_log_verified
     or p_team_qualified is distinct from v_team.team_qualified
     or v_remarks is distinct from v_team.remarks
     or v_signature is distinct from v_team.signature then
    v_changes := array_append(v_changes, 'Adjudication updated');
  end if;

  if array_length(v_changes, 1) is null then
    return public._team_json(v_team);
  end if;

  update public.teams
  set team_name = v_name,
      venue = v_venue,
      start_time = v_start,
      completion_time = v_completion,
      total_duration = v_duration,
      app_runs_properly = p_app_runs_properly,
      work_log_verified = p_work_log_verified,
      team_qualified = p_team_qualified,
      remarks = v_remarks,
      signature = v_signature
  where id = p_team_id
  returning * into v_team;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'team.updated',
    v_team.team_code || ' · ' || v_team.team_name,
    array_to_string(v_changes, ' · ')
  );

  return public._team_json(v_team);
end;
$$;

create or replace function public.app_delete_team(p_team_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team public.teams;
  v_removed integer := 0;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can delete teams.' using errcode = '42501';
  end if;

  select * into v_team from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'Team not found.';
  end if;
  if exists (select 1 from public.submissions where team_id = p_team_id) then
    raise exception 'This team already has a repository submission. Delete is disabled to preserve verification records.';
  end if;

  select count(*) into v_removed from public.students where team_id = p_team_id;
  delete from public.teams where id = p_team_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'team.deleted',
    v_team.team_code || ' · ' || v_team.team_name,
    v_removed || ' student record' || case when v_removed = 1 then '' else 's' end || ' removed'
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.app_promote_leader(p_student_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students;
  v_team public.teams;
  v_previous public.students;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can change team leadership.' using errcode = '42501';
  end if;

  select * into v_student from public.students where id = p_student_id for update;
  if not found then
    raise exception 'Student not found.';
  end if;
  if v_student.role = 'leader' then
    return jsonb_build_object('ok', true);
  end if;

  select * into v_team from public.teams where id = v_student.team_id;
  if not found then
    raise exception 'Team not found.';
  end if;

  select * into v_previous
  from public.students
  where team_id = v_student.team_id and role = 'leader'
  limit 1;

  -- Demote first, then promote: the one-leader-per-team unique index is checked per statement.
  update public.students
  set role = 'member'
  where team_id = v_student.team_id and role = 'leader' and id <> p_student_id;
  update public.students
  set role = 'leader'
  where id = p_student_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'student.leader_changed',
    v_team.team_code || ' · ' || v_student.name,
    case
      when v_previous.id is not null then
        v_student.name || ' is now team leader; ' || v_previous.name || ' became a member'
      else
        v_student.name || ' is now team leader'
    end
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Student registration / removal (called by the admin-students Edge Function
-- with the admin's user-scoped client, after it has created the auth user)
-- ---------------------------------------------------------------------------

create or replace function public.app_admin_insert_student(
  p_team_id text,
  p_name text,
  p_enrollment text,
  p_email text,
  p_department text,
  p_chest text,
  p_app_title text,
  p_app_description text,
  p_certificate boolean,
  p_paid boolean,
  p_github text,
  p_make_leader boolean,
  p_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.event_settings;
  v_team public.teams;
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '[[:space:]]+', ' ', 'g'));
  v_enrollment text := upper(regexp_replace(coalesce(p_enrollment, ''), '[[:space:]]+', '', 'g'));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_department text := btrim(regexp_replace(coalesce(p_department, ''), '[[:space:]]+', ' ', 'g'));
  v_chest text := btrim(regexp_replace(coalesce(p_chest, ''), '[[:space:]]+', ' ', 'g'));
  v_app_title text := btrim(regexp_replace(coalesce(p_app_title, ''), '[[:space:]]+', ' ', 'g'));
  v_app_description text := btrim(regexp_replace(coalesce(p_app_description, ''), '[[:space:]]+', ' ', 'g'));
  v_github text := btrim(regexp_replace(coalesce(p_github, ''), '^@+', ''));
  v_roster_count integer;
  v_make_leader boolean := coalesce(p_make_leader, false);
  v_previous public.students;
  v_student public.students;
  v_serial integer;
  v_next_chest integer;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can register students.' using errcode = '42501';
  end if;

  select * into v_settings from public.event_settings where id = 1 for update;
  select * into v_team from public.teams where id = p_team_id;
  if not found then
    raise exception 'Team not found.';
  end if;

  select count(*) into v_roster_count from public.students where team_id = p_team_id;
  if v_roster_count >= v_settings.max_members_per_team then
    raise exception '% already has % students. Remove a member before adding another.',
      v_team.team_code, v_settings.max_members_per_team;
  end if;

  if char_length(v_name) < 2 then
    raise exception 'Enter the student’s full name.';
  end if;
  if char_length(v_name) > 70 then
    raise exception 'Keep the student name under 70 characters.';
  end if;
  if v_enrollment = '' then
    raise exception 'Enter the student’s enrollment number.';
  end if;
  if v_enrollment !~ '^[A-Z0-9][A-Z0-9/-]{2,19}$' then
    raise exception 'Enter a valid enrollment number (3–20 letters, numbers, or single hyphens).';
  end if;
  if v_email = '' then
    v_email := lower(v_enrollment) || '@campus.edu';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
    raise exception 'Enter a valid email address, like name@campus.edu.';
  end if;
  if exists (select 1 from public.students where enrollment_number = v_enrollment) then
    raise exception 'This enrollment number is already registered to another student.';
  end if;
  if exists (select 1 from public.students where email = v_email) then
    raise exception 'This email is already registered to another student.';
  end if;
  if exists (select 1 from public.profiles where role = 'admin' and lower(email) = v_email) then
    raise exception 'That email belongs to an organizer account.';
  end if;
  if char_length(v_department) > 60 then
    raise exception 'Keep the department under 60 characters.';
  end if;
  if char_length(v_app_title) > 80 then
    raise exception 'Keep the app title under 80 characters.';
  end if;
  if char_length(v_app_description) > 200 then
    raise exception 'Keep the app description under 200 characters.';
  end if;
  if char_length(v_chest) > 16 then
    raise exception 'Keep the chest number under 16 characters.';
  end if;
  if v_chest <> '' and exists (
    select 1 from public.students where lower(chest_number) = lower(v_chest)
  ) then
    raise exception 'This chest number is already assigned to another student.';
  end if;
  if v_github <> '' then
    if v_github !~ '^[A-Za-z0-9]([A-Za-z0-9-]{0,37}[A-Za-z0-9])?$' then
      raise exception 'Enter a valid GitHub username (letters, numbers, and single hyphens), or leave it blank.';
    end if;
    if exists (select 1 from public.students where lower(github_username) = lower(v_github)) then
      raise exception 'This GitHub username is already registered to another student.';
    end if;
  end if;
  if p_user_id is not null and exists (select 1 from public.students where user_id = p_user_id) then
    raise exception 'This sign-in account is already linked to another student.';
  end if;

  select coalesce(max(serial_number), 0) + 1 into v_serial from public.students;
  if v_chest = '' then
    select coalesce(max(case when chest_number ~ '^[0-9]+$' then chest_number::integer end), 0) + 1
      into v_next_chest
      from public.students;
    v_chest := case when v_next_chest < 1000 then lpad(v_next_chest::text, 3, '0') else v_next_chest::text end;
  end if;

  v_make_leader := v_make_leader or v_roster_count = 0;

  if v_make_leader then
    select * into v_previous
    from public.students
    where team_id = p_team_id and role = 'leader'
    limit 1;
    if v_previous.id is not null then
      update public.students set role = 'member' where id = v_previous.id;
    end if;
  end if;

  insert into public.students (
    id, team_id, serial_number, name, enrollment_number, email, department,
    chest_number, app_title, app_description, certificate_required, paid,
    github_username, role, user_id
  )
  values (
    'student-' || gen_random_uuid()::text,
    p_team_id,
    v_serial,
    v_name,
    v_enrollment,
    v_email,
    v_department,
    v_chest,
    v_app_title,
    v_app_description,
    p_certificate,
    p_paid,
    v_github,
    case when v_make_leader then 'leader' else 'member' end,
    p_user_id
  )
  returning * into v_student;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'student.registered',
    v_team.team_code || ' · ' || v_student.name,
    'SL ' || v_student.serial_number || ' · ' || v_student.enrollment_number || ' · ' ||
      coalesce(nullif(v_student.department, ''), 'No department') || ' · chest ' || v_student.chest_number ||
      case when v_student.github_username <> '' then ' · @' || v_student.github_username else '' end ||
      case when v_make_leader then ' · Team leader' else '' end
  );
  if v_previous.id is not null then
    perform public._audit(
      (v_actor->>'id')::uuid,
      v_actor->>'name',
      v_actor->>'role',
      'student.leader_changed',
      v_team.team_code || ' · ' || v_student.name,
      v_student.name || ' is now team leader; ' || v_previous.name || ' became a member'
    );
  end if;

  return public._student_json(v_student);
end;
$$;

create or replace function public.app_remove_student(p_student_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students;
  v_team public.teams;
  v_roster_count integer;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can remove students.' using errcode = '42501';
  end if;

  select * into v_student from public.students where id = p_student_id for update;
  if not found then
    raise exception 'Student not found.';
  end if;
  select * into v_team from public.teams where id = v_student.team_id;
  if not found then
    raise exception 'Team not found.';
  end if;

  select count(*) into v_roster_count from public.students where team_id = v_student.team_id;
  if v_student.role = 'leader' and v_roster_count > 1 then
    raise exception 'Promote another student to team leader before removing the current leader.';
  end if;
  if exists (select 1 from public.submissions where student_id = p_student_id) then
    raise exception 'This student already has a repository submission. Remove is disabled to preserve verification records.';
  end if;

  delete from public.students where id = p_student_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'student.removed',
    v_team.team_code || ' · ' || v_student.name,
    v_student.enrollment_number || ' · ' || v_student.email
  );

  return jsonb_build_object(
    'userId', v_student.user_id,
    'teamId', v_student.team_id,
    'name', v_student.name
  );
end;
$$;

-- Called by admin-import to see which sign-in accounts already exist before creating users.
create or replace function public.app_auth_lookup(p_emails text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can look up sign-in accounts.' using errcode = '42501';
  end if;
  select coalesce(
    jsonb_agg(jsonb_build_object('email', lower(u.email), 'userId', u.id)),
    '[]'::jsonb
  )
  into v_result
  from auth.users u
  where lower(u.email) in (select lower(x) from unnest(coalesce(p_emails, array[]::text[])) x);
  return v_result;
end;
$$;

-- Chunked Excel import commit (called by admin-import with the admin's client).
-- Payload:
--   { "teams": [{ "id", "teamCode", "teamNumber", "teamName" }],
--     "rows":  [{ "teamId", "name", "enrollmentNumber", "email", "department", "chestNumber",
--                 "appTitle", "appDescription", "certificateRequired", "paid", "githubUsername", "role" }] }
create or replace function public.app_admin_commit_import(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.event_settings;
  v_new_team jsonb;
  v_row jsonb;
  v_team_id text;
  v_team public.teams;
  v_name text;
  v_enrollment text;
  v_email text;
  v_department text;
  v_chest text;
  v_app_title text;
  v_app_description text;
  v_github text;
  v_role text;
  v_user_id uuid;
  v_serial integer := 0;
  v_next_chest integer := 0;
  v_roster_count integer;
  v_leaders text[] := array[]::text[];
  v_teams_created integer := 0;
  v_students_added integer := 0;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can import teams.' using errcode = '42501';
  end if;

  select * into v_settings from public.event_settings where id = 1 for update;

  select coalesce(max(serial_number), 0) into v_serial from public.students;
  select coalesce(max(case when chest_number ~ '^[0-9]+$' then chest_number::integer end), 0)
    into v_next_chest
    from public.students;

  -- New teams first so their rows can reference them.
  for v_new_team in
    select value from jsonb_array_elements(coalesce(p_payload->'teams', '[]'::jsonb))
  loop
    if (select count(*) from public.teams) >= v_settings.max_teams then
      raise exception 'All % team slots are filled. Delete an empty team before importing more.', v_settings.max_teams;
    end if;
    v_name := btrim(regexp_replace(coalesce(v_new_team->>'teamName', ''), '[[:space:]]+', ' ', 'g'));
    if char_length(v_name) < 2 or char_length(v_name) > 60 then
      raise exception 'Team name “%” must be 2–60 characters.', v_name;
    end if;
    if exists (select 1 from public.teams where lower(team_name) = lower(v_name)) then
      raise exception 'A team named “%” already exists. Refresh the registry and import again.', v_name;
    end if;
    if exists (select 1 from public.teams where team_code = v_new_team->>'teamCode') then
      raise exception 'Team ID % already exists. Refresh the registry and import again.', v_new_team->>'teamCode';
    end if;
    if coalesce(v_new_team->>'id', '') !~ '^team-[A-Za-z0-9-]+$' then
      raise exception 'Import payload contains an invalid team id.';
    end if;

    insert into public.teams (id, team_code, team_number, team_name)
    values (
      v_new_team->>'id',
      v_new_team->>'teamCode',
      (v_new_team->>'teamNumber')::integer,
      v_name
    );
    v_teams_created := v_teams_created + 1;
  end loop;

  for v_row in
    select value from jsonb_array_elements(coalesce(p_payload->'rows', '[]'::jsonb))
  loop
    v_team_id := v_row->>'teamId';
    select * into v_team from public.teams where id = v_team_id;
    if not found then
      raise exception 'Import row refers to a team that does not exist. Refresh the registry and try again.';
    end if;

    v_name := btrim(regexp_replace(coalesce(v_row->>'name', ''), '[[:space:]]+', ' ', 'g'));
    v_enrollment := upper(regexp_replace(coalesce(v_row->>'enrollmentNumber', ''), '[[:space:]]+', '', 'g'));
    v_email := lower(btrim(coalesce(v_row->>'email', '')));
    v_department := btrim(regexp_replace(coalesce(v_row->>'department', ''), '[[:space:]]+', ' ', 'g'));
    v_chest := btrim(regexp_replace(coalesce(v_row->>'chestNumber', ''), '[[:space:]]+', ' ', 'g'));
    v_app_title := btrim(regexp_replace(coalesce(v_row->>'appTitle', ''), '[[:space:]]+', ' ', 'g'));
    v_app_description := btrim(regexp_replace(coalesce(v_row->>'appDescription', ''), '[[:space:]]+', ' ', 'g'));
    v_github := btrim(regexp_replace(coalesce(v_row->>'githubUsername', ''), '^@+', ''));
    v_role := case when v_row->>'role' = 'leader' then 'leader' else 'member' end;

    if v_name = '' then
      raise exception 'Import row for “%” is missing the student name.', v_enrollment;
    end if;
    if v_email = '' then
      v_email := lower(v_enrollment) || '@campus.edu';
    end if;
    if v_enrollment !~ '^[A-Z0-9][A-Z0-9/-]{2,19}$' then
      raise exception 'Invalid enrollment number “%” in import.', v_enrollment;
    end if;
    if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
      raise exception 'Invalid email “%” in import.', v_email;
    end if;
    if exists (select 1 from public.students where enrollment_number = v_enrollment) then
      raise exception 'Enrollment number % is already registered. Refresh the registry and import again.', v_enrollment;
    end if;
    if exists (select 1 from public.students where email = v_email) then
      raise exception 'Email % is already registered. Refresh the registry and import again.', v_email;
    end if;
    if v_chest <> '' and exists (select 1 from public.students where lower(chest_number) = lower(v_chest)) then
      raise exception 'Chest number % is already assigned. Refresh the registry and import again.', v_chest;
    end if;
    if v_github <> '' and exists (
      select 1 from public.students where lower(github_username) = lower(v_github)
    ) then
      raise exception 'GitHub username @% is already registered. Refresh the registry and import again.', v_github;
    end if;

    select count(*) into v_roster_count from public.students where team_id = v_team_id;
    if v_roster_count >= v_settings.max_members_per_team then
      raise exception '% already has % students; cannot add % from the import.',
        v_team.team_code, v_settings.max_members_per_team, v_name;
    end if;

    select u.id into v_user_id from auth.users u where lower(u.email) = v_email limit 1;
    if v_user_id is null then
      raise exception 'No sign-in account exists for % (%); import stopped.', v_email, v_name;
    end if;

    if v_chest = '' then
      v_next_chest := v_next_chest + 1;
      v_chest := case when v_next_chest < 1000 then lpad(v_next_chest::text, 3, '0') else v_next_chest::text end;
    else
      v_next_chest := greatest(v_next_chest, case when v_chest ~ '^[0-9]+$' then v_chest::integer else 0 end);
    end if;

    if v_role = 'leader' then
      update public.students set role = 'member' where team_id = v_team_id and role = 'leader';
      v_leaders := array_append(v_leaders, v_team.team_code);
    end if;

    v_serial := v_serial + 1;
    insert into public.students (
      id, team_id, serial_number, name, enrollment_number, email, department,
      chest_number, app_title, app_description, certificate_required, paid,
      github_username, role, user_id
    )
    values (
      'student-' || gen_random_uuid()::text,
      v_team_id,
      v_serial,
      v_name,
      v_enrollment,
      v_email,
      v_department,
      v_chest,
      v_app_title,
      v_app_description,
      case when jsonb_typeof(v_row->'certificateRequired') = 'boolean' then (v_row->>'certificateRequired')::boolean else null end,
      case when jsonb_typeof(v_row->'paid') = 'boolean' then (v_row->>'paid')::boolean else null end,
      v_github,
      v_role,
      v_user_id
    );
    v_students_added := v_students_added + 1;
  end loop;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'teams.imported',
    case when v_teams_created > 0 then 'Excel import' else 'Excel import · existing teams' end,
    v_teams_created || ' team' || case when v_teams_created = 1 then '' else 's' end || ' created · ' ||
      v_students_added || ' student' || case when v_students_added = 1 then '' else 's' end || ' registered'
  );

  return jsonb_build_object(
    'teamsCreated', v_teams_created,
    'studentsAdded', v_students_added
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Review actions (organizers only)
-- ---------------------------------------------------------------------------

create or replace function public.app_verify_submission(p_submission_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
  v_team public.teams;
  v_owner public.students;
  v_actor jsonb;
  v_now timestamptz := now();
begin
  if not public.is_admin() and not (
    public.is_adjudicator()
    and exists (
      select 1
      from public.submissions s
      join public.teams t on t.id = s.team_id
      where s.id = p_submission_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  ) then
    raise exception 'Only organizers or the room adjudicator can verify submissions.' using errcode = '42501';
  end if;

  select * into v_sub from public.submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission not found.';
  end if;
  if v_sub.status = 'verified' then
    raise exception 'This submission is already verified.';
  end if;

  select * into v_team from public.teams where id = v_sub.team_id;
  select * into v_owner from public.students where id = v_sub.student_id;

  update public.submissions
  set status = 'verified',
      verified_at = v_now,
      verified_by = auth.uid(),
      reviewed_at = v_now,
      reviewed_by = auth.uid(),
      review_note = null,
      updated_at = v_now
  where id = p_submission_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'submission.verified',
    coalesce(v_team.team_code, 'Team') || ' · ' || v_sub.repo_full_name,
    'Commit ' || left(v_sub.commit_sha, 7) || ' verified on ' || v_sub.default_branch ||
      case when v_owner.id is not null then ' · ' || v_owner.name else '' end
  );

  return public._submission_json(p_submission_id);
end;
$$;

create or replace function public.app_request_changes(
  p_submission_id text,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
  v_team public.teams;
  v_owner public.students;
  v_note text := btrim(regexp_replace(coalesce(p_note, ''), '[[:space:]]+', ' ', 'g'));
  v_actor jsonb;
  v_now timestamptz := now();
begin
  if not public.is_admin() and not (
    public.is_adjudicator()
    and exists (
      select 1
      from public.submissions s
      join public.teams t on t.id = s.team_id
      where s.id = p_submission_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  ) then
    raise exception 'Only organizers or the room adjudicator can request changes.' using errcode = '42501';
  end if;

  select * into v_sub from public.submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission not found.';
  end if;
  if char_length(v_note) < 8 then
    raise exception 'Add a short note so the student knows what to fix.';
  end if;
  if char_length(v_note) > 500 then
    raise exception 'Keep the note under 500 characters.';
  end if;

  select * into v_team from public.teams where id = v_sub.team_id;
  select * into v_owner from public.students where id = v_sub.student_id;

  update public.submissions
  set status = 'changes_requested',
      review_note = v_note,
      reviewed_at = v_now,
      reviewed_by = auth.uid(),
      verified_at = null,
      verified_by = null,
      updated_at = v_now
  where id = p_submission_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'submission.changes_requested',
    coalesce(v_team.team_code, 'Team') || ' · ' || v_sub.repo_full_name,
    case when v_owner.id is not null then v_owner.name || ': ' else '' end || v_note
  );

  return public._submission_json(p_submission_id);
end;
$$;

create or replace function public.app_set_submission_lock(
  p_submission_id text,
  p_locked boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
  v_team public.teams;
  v_actor jsonb;
begin
  if not public.is_admin() and not (
    public.is_adjudicator()
    and exists (
      select 1
      from public.submissions s
      join public.teams t on t.id = s.team_id
      where s.id = p_submission_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  ) then
    raise exception 'Only organizers or the room adjudicator can lock submissions.' using errcode = '42501';
  end if;

  select * into v_sub from public.submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission not found.';
  end if;
  if v_sub.locked = coalesce(p_locked, false) then
    return public._submission_json(p_submission_id);
  end if;

  select * into v_team from public.teams where id = v_sub.team_id;

  update public.submissions
  set locked = coalesce(p_locked, false),
      updated_at = now()
  where id = p_submission_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    case when coalesce(p_locked, false) then 'submission.locked' else 'submission.unlocked' end,
    coalesce(v_team.team_code, 'Team') || ' · ' || v_sub.repo_full_name,
    case when coalesce(p_locked, false)
      then 'Student can no longer change this repository link'
      else 'Student can update the repository link again'
    end
  );

  return public._submission_json(p_submission_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Student repository submission (Edge Function submit-repository calls these)
-- ---------------------------------------------------------------------------

-- Per-student rate limit: at most 5 attempts per rolling minute.
create or replace function public.app_take_submit_attempt()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id text := public.current_student_id();
  v_count integer;
begin
  if v_student_id is null then
    raise exception 'Your account is not linked to a student record.' using errcode = '42501';
  end if;

  delete from public.submit_attempts
  where student_id = v_student_id and attempted_at < now() - interval '1 day';

  select count(*) into v_count
  from public.submit_attempts
  where student_id = v_student_id and attempted_at > now() - interval '60 seconds';

  if v_count >= 5 then
    return false;
  end if;
  insert into public.submit_attempts (student_id) values (v_student_id);
  return true;
end;
$$;

create or replace function public.app_clear_submission(p_submission_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions%rowtype;
  v_team_code text;
  v_actor jsonb;
  v_paths text[];
begin
  if not public.is_admin() and not (
    public.is_adjudicator()
    and exists (
      select 1
      from public.submissions s
      join public.teams t on t.id = s.team_id
      where s.id = p_submission_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  ) then
    raise exception 'Only organizers or the room adjudicator can clear submissions.' using errcode = '42501';
  end if;

  select coalesce(array_agg(storage_path), array[]::text[])
  into v_paths
  from public.key_logs
  where submission_id = p_submission_id;

  delete from public.submissions
  where id = p_submission_id
  returning * into v_sub;

  if not found then
    raise exception 'Submission not found.';
  end if;

  select team_code into v_team_code
  from public.teams
  where id = v_sub.team_id;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'submission.cleared',
    coalesce(v_team_code, 'Team') || ' · ' || v_sub.repo_full_name,
    'Cleared student submission'
  );

  return jsonb_build_object('deletedId', v_sub.id, 'removedPaths', coalesce(v_paths, array[]::text[]));
end;
$$;

-- Finalizes a verified submission after the Edge Function uploaded new key logs.
-- Returns { ok: false, error } for user-facing rejections (the duplicate-blocked audit entry
-- is kept), or { ok: true, data: submission, removedPaths } on success.
create or replace function public.app_finalize_submission(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id text := public.current_student_id();
  v_student public.students;
  v_team public.teams;
  v_existing public.submissions;
  v_actor jsonb;
  v_repo jsonb;
  v_owner text;
  v_name text;
  v_full_name text;
  v_branch text;
  v_sha text;
  v_commit_date timestamptz;
  v_dup public.submissions;
  v_dup_owner public.students;
  v_dup_team public.teams;
  v_owner_label text;
  v_keep_ids jsonb;
  v_keep_uuids uuid[];
  v_keep_count integer;
  v_new_logs jsonb;
  v_new_count integer;
  v_submission_id text;
  v_payload_submission_id text;
  v_log jsonb;
  v_log_name text;
  v_log_size integer;
  v_log_path text;
  v_removed_ids uuid[];
  v_removed_paths text[];
  v_links_github boolean := false;
  v_now timestamptz := now();
  v_action text;
  v_detail text;
  v_log_names text;
begin
  if v_student_id is null then
    raise exception 'Your account is not linked to a student record.' using errcode = '42501';
  end if;

  select * into v_student from public.students where id = v_student_id for update;
  if not found then
    raise exception 'Student not found.';
  end if;
  select * into v_team from public.teams where id = v_student.team_id;

  select * into v_existing from public.submissions where student_id = v_student_id for update;
  if v_existing.id is not null then
    if v_existing.status = 'verified' then
      return jsonb_build_object('ok', false, 'error',
        'Your repository is already verified. Ask an organizer to reopen it if something needs to change.');
    end if;
    if v_existing.locked then
      return jsonb_build_object('ok', false, 'error',
        'Your submission is locked by the event team. Ask an organizer to unlock it before resubmitting.');
    end if;
  end if;

  v_repo := p_payload->'repo';
  if v_repo is null or jsonb_typeof(v_repo) <> 'object' then
    raise exception 'Submission payload is incomplete.';
  end if;

  v_owner := btrim(coalesce(v_repo->>'repoOwner', ''));
  v_name := btrim(coalesce(v_repo->>'repoName', ''));
  v_full_name := btrim(coalesce(v_repo->>'repoFullName', ''));
  v_branch := btrim(coalesce(v_repo->>'defaultBranch', ''));
  v_sha := btrim(coalesce(v_repo->>'commitSha', ''));

  if v_owner = '' or v_name = '' or lower(v_full_name) <> lower(v_owner || '/' || v_name) then
    raise exception 'Repository details are inconsistent. Try again.';
  end if;
  if v_branch = '' or v_sha !~ '^[0-9a-fA-F]{7,64}$' then
    raise exception 'Repository details are incomplete. Try again.';
  end if;
  if coalesce(v_repo->>'htmlUrl', '') !~ '^https://github\.com/' then
    raise exception 'Repository link is invalid.';
  end if;
  begin
    v_commit_date := (v_repo->>'commitDate')::timestamptz;
  exception when others then
    raise exception 'Repository commit date is invalid. Try again.';
  end;

  -- Duplicate repository check (one repository per student).
  select s.* into v_dup
  from public.submissions s
  where lower(s.repo_full_name) = lower(v_full_name)
    and s.student_id <> v_student_id
  limit 1;
  if v_dup.id is not null then
    select * into v_dup_owner from public.students where id = v_dup.student_id;
    select * into v_dup_team from public.teams where id = v_dup.team_id;
    v_owner_label := coalesce(v_dup_owner.name, 'another student') || ' · ' || coalesce(v_dup_team.team_code, 'another team');
    v_actor := public._actor_json();
    perform public._audit(
      (v_actor->>'id')::uuid,
      v_actor->>'name',
      v_actor->>'role',
      'submission.duplicate_blocked',
      coalesce(v_team.team_code, 'Team') || ' · ' || v_owner || '/' || v_name,
      'Repository is already registered to ' || v_owner_label
    );
    return jsonb_build_object('ok', false, 'error',
      'This repository is already registered to ' || v_owner_label || '. Every student needs their own repository.');
  end if;

  -- First submission links the student's GitHub account to the repo owner.
  v_links_github := v_student.github_username = '';
  if v_links_github and exists (
    select 1 from public.students
    where id <> v_student_id and lower(github_username) = lower(v_owner)
  ) then
    return jsonb_build_object('ok', false, 'error',
      'The GitHub account @' || v_owner || ' is already linked to another student.');
  end if;

  if v_existing.id is not null then
    v_submission_id := v_existing.id;
  else
    v_payload_submission_id := coalesce(p_payload->>'submissionId', '');
    if v_payload_submission_id !~ '^submission-[A-Za-z0-9-]{8,}$' then
      raise exception 'Submission id is missing or invalid.';
    end if;
    if exists (select 1 from public.submissions where id = v_payload_submission_id) then
      raise exception 'Submission id already exists. Try again.';
    end if;
    v_submission_id := v_payload_submission_id;
  end if;

  -- Existing key logs to keep must belong to this student's current submission.
  v_keep_ids := coalesce(p_payload->'keepLogIds', '[]'::jsonb);
  if jsonb_typeof(v_keep_ids) <> 'array' then
    raise exception 'Invalid key log selection.';
  end if;
  begin
    select coalesce(array_agg((value #>> '{}')::uuid), array[]::uuid[])
      into v_keep_uuids
      from jsonb_array_elements(v_keep_ids);
  exception when others then
    raise exception 'Invalid key log selection.';
  end;
  select count(distinct x) into v_keep_count from unnest(v_keep_uuids) x;
  if v_keep_count <> coalesce(array_length(v_keep_uuids, 1), 0) then
    raise exception 'Invalid key log selection.';
  end if;
  if v_keep_count > 0 then
    select count(*) into v_keep_count
    from public.key_logs k
    where k.id = any(v_keep_uuids)
      and k.student_id = v_student_id
      and v_existing.id is not null
      and k.submission_id = v_existing.id;
    if v_keep_count <> coalesce(array_length(v_keep_uuids, 1), 0) then
      return jsonb_build_object('ok', false, 'error',
        'One of the key log files you kept is no longer available. Refresh the page and try again.');
    end if;
  end if;

  v_new_logs := coalesce(p_payload->'newLogs', '[]'::jsonb);
  if jsonb_typeof(v_new_logs) <> 'array' then
    raise exception 'Invalid key log upload.';
  end if;
  v_new_count := jsonb_array_length(v_new_logs);

  if coalesce(array_length(v_keep_uuids, 1), 0) + v_new_count > 4 then
    return jsonb_build_object('ok', false, 'error',
      'You can attach up to 4 key log files per submission.');
  end if;

  for v_log in select value from jsonb_array_elements(v_new_logs) loop
    v_log_name := btrim(regexp_replace(coalesce(v_log->>'name', ''), '[[:space:]]+', ' ', 'g'));
    v_log_path := coalesce(v_log->>'storagePath', '');
    begin
      v_log_size := (v_log->>'size')::integer;
    exception when others then
      raise exception 'Invalid key log upload.';
    end;
    if v_log_name = '' or char_length(v_log_name) > 200 or lower(right(v_log_name, 4)) <> '.log' then
      return jsonb_build_object('ok', false, 'error', 'Only .log files are accepted as key logs.');
    end if;
    if v_log_size is null or v_log_size < 1 or v_log_size > 131072 then
      return jsonb_build_object('ok', false, 'error', 'Keep each .log file under 128 KB.');
    end if;
    if v_log_path !~ '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+/[A-Za-z0-9-]+\.log$'
       or left(v_log_path, char_length(v_student_id || '/' || v_submission_id || '/')) <> v_student_id || '/' || v_submission_id || '/' then
      raise exception 'Key log upload path is invalid.';
    end if;
    if exists (select 1 from public.key_logs where storage_path = v_log_path) then
      raise exception 'Key log upload path already exists. Try again.';
    end if;
  end loop;

  -- Remove kept-tracked logs that were dropped (rows here, bytes in Storage via Edge).
  select coalesce(array_agg(k.id), array[]::uuid[]), coalesce(array_agg(k.storage_path), array[]::text[])
    into v_removed_ids, v_removed_paths
    from public.key_logs k
    where k.student_id = v_student_id
      and v_existing.id is not null
      and k.submission_id = v_existing.id
      and not (k.id = any(v_keep_uuids));

  if coalesce(array_length(v_removed_ids, 1), 0) > 0 then
    delete from public.key_logs where id = any(v_removed_ids);
  end if;

  if coalesce(array_length(v_keep_uuids, 1), 0) > 0 then
    update public.key_logs set submission_id = v_submission_id where id = any(v_keep_uuids);
  end if;

  if v_existing.id is not null then
    update public.submissions
    set repository_url = v_repo->>'repositoryUrl',
        repo_owner = v_owner,
        repo_name = v_name,
        repo_full_name = v_full_name,
        description = nullif(v_repo->>'description', ''),
        default_branch = v_branch,
        commit_sha = v_sha,
        commit_message = coalesce(v_repo->>'commitMessage', ''),
        commit_author = coalesce(v_repo->>'commitAuthor', 'Unknown author'),
        commit_date = v_commit_date,
        language = nullif(v_repo->>'language', ''),
        stars = coalesce((v_repo->>'stars')::integer, 0),
        forks = coalesce((v_repo->>'forks')::integer, 0),
        open_issues = coalesce((v_repo->>'openIssues')::integer, 0),
        html_url = v_repo->>'htmlUrl',
        status = 'pending',
        locked = false,
        submitted_by = v_student_id,
        submitted_at = v_now,
        updated_at = v_now,
        reviewed_by = null,
        reviewed_at = null,
        review_note = null,
        verified_by = null,
        verified_at = null,
        checks = jsonb_build_object(
          'urlFormat', true, 'repoFound', true, 'publicAccess', true,
          'defaultBranchFound', true, 'latestCommitFound', true, 'uniqueRepo', true
        )
    where id = v_existing.id;
  else
    insert into public.submissions (
      id, team_id, student_id, repository_url, repo_owner, repo_name, repo_full_name,
      description, default_branch, commit_sha, commit_message, commit_author, commit_date,
      language, stars, forks, open_issues, html_url, status, locked, submitted_by,
      submitted_at, updated_at, checks
    )
    values (
      v_submission_id, v_student.team_id, v_student_id, v_repo->>'repositoryUrl', v_owner, v_name, v_full_name,
      nullif(v_repo->>'description', ''), v_branch, v_sha, coalesce(v_repo->>'commitMessage', ''),
      coalesce(v_repo->>'commitAuthor', 'Unknown author'), v_commit_date,
      nullif(v_repo->>'language', ''), coalesce((v_repo->>'stars')::integer, 0),
      coalesce((v_repo->>'forks')::integer, 0), coalesce((v_repo->>'openIssues')::integer, 0),
      v_repo->>'htmlUrl', 'pending', false, v_student_id,
      v_now, v_now,
      jsonb_build_object(
        'urlFormat', true, 'repoFound', true, 'publicAccess', true,
        'defaultBranchFound', true, 'latestCommitFound', true, 'uniqueRepo', true
      )
    );
  end if;

  for v_log in select value from jsonb_array_elements(v_new_logs) loop
    insert into public.key_logs (student_id, submission_id, file_name, size_bytes, storage_path)
    values (
      v_student_id,
      v_submission_id,
      btrim(regexp_replace(coalesce(v_log->>'name', ''), '[[:space:]]+', ' ', 'g')),
      (v_log->>'size')::integer,
      v_log->>'storagePath'
    );
  end loop;

  if v_links_github then
    update public.students set github_username = v_owner where id = v_student_id;
  end if;

  select string_agg(file_name, ', ' order by uploaded_at, id)
    into v_log_names
    from public.key_logs
    where submission_id = v_submission_id;

  v_action := case when v_existing.id is not null then 'submission.resubmitted' else 'submission.submitted' end;
  v_detail := (case when v_existing.id is not null then 'Previous link replaced' else 'GitHub checks passed' end)
    || ' · ' || v_branch || ' @ ' || left(v_sha, 7)
    || case when v_links_github then ' · @' || v_owner || ' linked to profile' else '' end
    || case when v_log_names is not null then ' · key logs ' || v_log_names else '' end;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    v_action,
    coalesce(v_team.team_code, 'Team') || ' · ' || v_full_name,
    v_detail
  );

  return jsonb_build_object(
    'ok', true,
    'data', public._submission_json(v_submission_id),
    'removedPaths', to_jsonb(v_removed_paths)
  );
end;
$$;

-- Gives the key-log Edge Function the storage path after checking admin/owner access.
create or replace function public.app_key_log_access(p_key_log_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'id', k.id,
    'name', k.file_name,
    'size', k.size_bytes,
    'uploadedAt', k.uploaded_at,
    'storagePath', k.storage_path
  )
  into v_result
  from public.key_logs k
  where k.id = p_key_log_id
    and (public.is_admin() or k.student_id = public.current_student_id());

  if v_result is null then
    raise exception 'Key log not found.' using errcode = 'P0002';
  end if;
  return v_result;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: lock every helper and app function down, then open only what is needed.
-- ---------------------------------------------------------------------------
revoke all on function public._actor_json() from public, anon, authenticated;
revoke all on function public._team_json(public.teams) from public, anon, authenticated;
revoke all on function public._student_json(public.students) from public, anon, authenticated;
revoke all on function public._submission_json(text) from public, anon, authenticated;

revoke all on function public.public_stats() from public;
grant execute on function public.public_stats() to anon, authenticated;
revoke all on function public.resolve_login_email(text) from public;
grant execute on function public.resolve_login_email(text) to anon, authenticated;

revoke all on function public.app_log_audit(text, text, text) from public, anon;
grant execute on function public.app_log_audit(text, text, text) to authenticated;

revoke all on function public.app_create_team(text, text) from public, anon;
grant execute on function public.app_create_team(text, text) to authenticated;
revoke all on function public.app_update_team(text, text, text, text, text, text, boolean, boolean, boolean, text, text) from public, anon;
grant execute on function public.app_update_team(text, text, text, text, text, text, boolean, boolean, boolean, text, text) to authenticated;
revoke all on function public.app_delete_team(text) from public, anon;
grant execute on function public.app_delete_team(text) to authenticated;
revoke all on function public.app_promote_leader(text) from public, anon;
grant execute on function public.app_promote_leader(text) to authenticated;

revoke all on function public.app_admin_insert_student(text, text, text, text, text, text, text, text, boolean, boolean, text, boolean, uuid) from public, anon;
grant execute on function public.app_admin_insert_student(text, text, text, text, text, text, text, text, boolean, boolean, text, boolean, uuid) to authenticated;
revoke all on function public.app_remove_student(text) from public, anon;
grant execute on function public.app_remove_student(text) to authenticated;
revoke all on function public.app_auth_lookup(text[]) from public, anon;
grant execute on function public.app_auth_lookup(text[]) to authenticated;
revoke all on function public.app_admin_commit_import(jsonb) from public, anon;
grant execute on function public.app_admin_commit_import(jsonb) to authenticated;

revoke all on function public.app_verify_submission(text) from public, anon;
grant execute on function public.app_verify_submission(text) to authenticated;
revoke all on function public.app_request_changes(text, text) from public, anon;
grant execute on function public.app_request_changes(text, text) to authenticated;
revoke all on function public.app_set_submission_lock(text, boolean) from public, anon;
grant execute on function public.app_set_submission_lock(text, boolean) to authenticated;
revoke all on function public.app_clear_submission(text) from public, anon;
grant execute on function public.app_clear_submission(text) to authenticated;

revoke all on function public.app_take_submit_attempt() from public, anon;
grant execute on function public.app_take_submit_attempt() to authenticated;
revoke all on function public.app_finalize_submission(jsonb) from public, anon;
grant execute on function public.app_finalize_submission(jsonb) to authenticated;
revoke all on function public.app_key_log_access(uuid) from public, anon;
grant execute on function public.app_key_log_access(uuid) to authenticated;
