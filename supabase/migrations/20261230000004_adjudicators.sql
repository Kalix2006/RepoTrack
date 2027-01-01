-- Adjudicators: room-scoped organizers who can view and adjudicate teams in their assigned venue.

-- 1. Extend profiles with 'adjudicator' role and assigned_venue
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'student', 'adjudicator'));

alter table public.profiles
  add column if not exists assigned_venue text not null default '';

-- 2. Helper functions
create or replace function public.is_adjudicator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'adjudicator'
  );
$$;

create or replace function public.adjudicator_venue()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select assigned_venue from public.profiles where id = auth.uid() and role = 'adjudicator'),
    ''
  );
$$;

-- 3. RLS policies for adjudicators (read-only on teams/students/submissions/key_logs in their venue)
drop policy if exists "teams_adjudicator_select" on public.teams;
create policy "teams_adjudicator_select" on public.teams
  for select to authenticated
  using (
    public.is_adjudicator()
    and lower(trim(venue)) = lower(trim(public.adjudicator_venue()))
  );

drop policy if exists "students_adjudicator_select" on public.students;
create policy "students_adjudicator_select" on public.students
  for select to authenticated
  using (
    public.is_adjudicator()
    and exists (
      select 1 from public.teams t
      where t.id = students.team_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  );

drop policy if exists "submissions_adjudicator_select" on public.submissions;
create policy "submissions_adjudicator_select" on public.submissions
  for select to authenticated
  using (
    public.is_adjudicator()
    and exists (
      select 1 from public.teams t
      where t.id = submissions.team_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  );

drop policy if exists "key_logs_adjudicator_select" on public.key_logs;
create policy "key_logs_adjudicator_select" on public.key_logs
  for select to authenticated
  using (
    public.is_adjudicator()
    and exists (
      select 1
      from public.submissions s
      join public.teams t on t.id = s.team_id
      where s.id = key_logs.submission_id
        and lower(trim(t.venue)) = lower(trim(public.adjudicator_venue()))
    )
  );

-- 4. Update _actor_json to recognize adjudicators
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
        'name', coalesce(nullif(p.name, ''), case when p.role = 'adjudicator' then 'Adjudicator' else 'Admin' end),
        'role', p.role
      )
      from public.profiles p
      where p.id = auth.uid() and p.role in ('admin', 'adjudicator')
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

-- 5. RPCs for managing adjudicators (admin-only)
create or replace function public.app_list_adjudicators()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only organizers can list adjudicators.' using errcode = '42501';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'name', p.name,
          'email', p.email,
          'assignedVenue', p.assigned_venue,
          'createdAt', p.created_at
        )
        order by p.assigned_venue asc, p.name asc
      )
      from public.profiles p
      where p.role = 'adjudicator'
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.app_admin_upsert_adjudicator(
  p_id uuid,
  p_name text,
  p_email text,
  p_assigned_venue text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can manage adjudicators.' using errcode = '42501';
  end if;

  insert into public.profiles (id, role, name, email, assigned_venue)
  values (p_id, 'adjudicator', trim(p_name), lower(trim(p_email)), trim(p_assigned_venue))
  on conflict (id) do update
    set role = 'adjudicator',
        name = trim(p_name),
        email = lower(trim(p_email)),
        assigned_venue = trim(p_assigned_venue);

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'adjudicator.saved',
    trim(p_name) || ' · ' || trim(p_assigned_venue),
    'Assigned adjudicator to ' || trim(p_assigned_venue)
  );

  return jsonb_build_object(
    'id', p_id,
    'name', trim(p_name),
    'email', lower(trim(p_email)),
    'assignedVenue', trim(p_assigned_venue),
    'createdAt', now()
  );
end;
$$;

create or replace function public.app_admin_remove_adjudicator(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_venue text;
  v_actor jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only organizers can remove adjudicators.' using errcode = '42501';
  end if;

  delete from public.profiles
  where id = p_id and role = 'adjudicator'
  returning name, assigned_venue into v_name, v_venue;

  if not found then
    raise exception 'Adjudicator not found.';
  end if;

  v_actor := public._actor_json();
  perform public._audit(
    (v_actor->>'id')::uuid,
    v_actor->>'name',
    v_actor->>'role',
    'adjudicator.removed',
    coalesce(v_name, 'Adjudicator') || ' · ' || coalesce(v_venue, ''),
    'Removed adjudicator access'
  );

  return jsonb_build_object('deletedId', p_id);
end;
$$;

revoke all on function public.app_list_adjudicators() from public, anon;
grant execute on function public.app_list_adjudicators() to authenticated;
revoke all on function public.app_admin_upsert_adjudicator(uuid, text, text, text) from public, anon;
grant execute on function public.app_admin_upsert_adjudicator(uuid, text, text, text) to authenticated;
revoke all on function public.app_admin_remove_adjudicator(uuid) from public, anon;
grant execute on function public.app_admin_remove_adjudicator(uuid) to authenticated;

-- 6. Allow 'adjudicator' in audit_logs.actor_role
alter table public.audit_logs
  drop constraint if exists audit_logs_actor_role_check;

alter table public.audit_logs
  add constraint audit_logs_actor_role_check
  check (actor_role in ('admin', 'adjudicator', 'student_leader', 'student', 'system'));
