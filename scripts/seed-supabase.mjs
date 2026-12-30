#!/usr/bin/env node
/**
 * Seeds a Supabase project with the official RepoTrack master log book.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed:supabase
 *
 * Creates (idempotently):
 *   - auth users: admin@repotrack.in / admin123 (admin) and <enrollment>@campus.edu / student123
 *   - the admin profile, 285 teams and 1,138 student rows with stable ids
 *   - one `roster.seeded` audit entry when the audit log is empty
 *
 * Safe to run more than once: existing auth users, teams and students are left as they are.
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = (process.env.SUPABASE_URL ?? '').trim();
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.');
  process.exit(1);
}

const ADMIN = {
  email: 'admin@repotrack.in',
  password: 'admin123',
  name: 'Meera Krishnan',
  role: 'admin',
};
const STUDENT_PASSWORD = 'student123';
const CONCURRENCY = 8;
const CREATE_RETRIES = 3;

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const rosterUrl = new URL('../supabase/seed/roster.json', import.meta.url);
const roster = JSON.parse(readFileSync(rosterUrl, 'utf8'));
const teams = roster.teams;
const students = roster.students;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function listAllAuthUsers() {
  const byEmail = new Map();
  let page = 1;
  const perPage = 1000;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`listUsers failed: ${error.message}`);
    const users = data?.users ?? [];
    for (const user of users) {
      if (user.email) byEmail.set(user.email.toLowerCase(), user);
    }
    if (users.length < perPage) break;
    page += 1;
  }
  return byEmail;
}

async function createAuthUser({ email, password, name, role }) {
  for (let attempt = 1; attempt <= CREATE_RETRIES; attempt += 1) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role },
      app_metadata: { role, name },
    });
    if (!error && data?.user) return data.user;
    const message = error?.message ?? 'unknown error';
    if (/already been registered|already exists/i.test(message)) {
      // Created by a concurrent run or a previous partial seed: look it up again.
      const fresh = await listAllAuthUsers();
      const hit = fresh.get(email.toLowerCase());
      if (hit) return hit;
    }
    if (attempt === CREATE_RETRIES) throw new Error(`createUser failed for ${email}: ${message}`);
    await sleep(300 * attempt);
  }
  throw new Error(`createUser failed for ${email}`);
}

async function ensureAdmin(usersByEmail) {
  let adminUser = usersByEmail.get(ADMIN.email);
  if (!adminUser) {
    adminUser = await createAuthUser({
      email: ADMIN.email,
      password: ADMIN.password,
      name: ADMIN.name,
      role: 'admin',
    });
    usersByEmail.set(ADMIN.email, adminUser);
    console.log(`Created admin auth user ${ADMIN.email}`);
  } else {
    const currentRole = adminUser.app_metadata?.role;
    if (currentRole !== 'admin') {
      const { error } = await supabase.auth.admin.updateUserById(adminUser.id, {
        app_metadata: { ...(adminUser.app_metadata ?? {}), role: 'admin', name: ADMIN.name },
      });
      if (error) throw new Error(`Could not promote admin auth user: ${error.message}`);
    }
  }
  const { error } = await supabase.from('profiles').upsert(
    { id: adminUser.id, role: 'admin', name: ADMIN.name, email: ADMIN.email },
    { onConflict: 'id' },
  );
  if (error) throw new Error(`Could not upsert admin profile: ${error.message}`);
  return adminUser;
}

async function ensureStudentUsers(usersByEmail) {
  const missing = students.filter((student) => !usersByEmail.has(student.email.toLowerCase()));
  console.log(
    `Auth accounts: ${students.length - missing.length} students already exist, creating ${missing.length}…`,
  );
  let cursor = 0;
  let created = 0;
  async function worker() {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= missing.length) return;
      const student = missing[index];
      const user = await createAuthUser({
        email: student.email,
        password: STUDENT_PASSWORD,
        name: student.name,
        role: 'student',
      });
      usersByEmail.set(student.email.toLowerCase(), user);
      created += 1;
      if (created % 100 === 0) console.log(`  created ${created}/${missing.length} student accounts`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, missing.length)) }, () => worker()));
  return created;
}

async function upsertInChunks(table, rows, conflict, options = {}) {
  const chunkSize = 500;
  for (let index = 0; index < rows.length; index += chunkSize) {
    const chunk = rows.slice(index, index + chunkSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: conflict, ...options });
    if (error) throw new Error(`Upsert into ${table} failed: ${error.message}`);
  }
}

async function main() {
  console.log(`Seeding ${SUPABASE_URL} with ${teams.length} teams and ${students.length} students…`);
  const usersByEmail = await listAllAuthUsers();
  console.log(`Found ${usersByEmail.size} existing auth users.`);

  const adminUser = await ensureAdmin(usersByEmail);
  const createdStudents = await ensureStudentUsers(usersByEmail);

  const adminEmail = ADMIN.email.toLowerCase();
  const teamRows = teams.map((team) => ({
    id: team.id,
    team_code: team.teamCode,
    team_number: team.teamNumber,
    team_name: team.teamName,
    venue: team.venue ?? '',
  }));
  await upsertInChunks('teams', teamRows, 'id', { ignoreDuplicates: true });

  const studentRows = [];
  let skipped = 0;
  for (const student of students) {
    const user = usersByEmail.get(student.email.toLowerCase());
    if (!user) {
      skipped += 1;
      continue;
    }
    if (user.app_metadata?.role === 'admin' && user.email?.toLowerCase() !== adminEmail) {
      skipped += 1;
      continue;
    }
    studentRows.push({
      id: student.id,
      team_id: student.teamId,
      serial_number: student.serialNumber,
      name: student.name,
      enrollment_number: student.enrollmentNumber,
      email: student.email.toLowerCase(),
      department: student.department ?? '',
      chest_number: student.chestNumber ?? '',
      app_title: student.appTitle ?? '',
      app_description: student.appDescription ?? '',
      certificate_required: student.certificateRequired ?? null,
      paid: student.paid ?? null,
      github_username: student.githubUsername ?? '',
      role: student.role,
      user_id: user.id,
    });
  }
  await upsertInChunks('students', studentRows, 'id', { ignoreDuplicates: true });

  // One audit entry marks the seed; skipped when the audit log already has entries.
  const { count, error: countError } = await supabase
    .from('audit_logs')
    .select('id', { count: 'exact', head: true });
  if (countError) throw new Error(`Could not read audit log: ${countError.message}`);
  if (!count) {
    const { error: auditError } = await supabase.from('audit_logs').insert({
      actor_id: null,
      actor_name: 'System',
      actor_role: 'system',
      action: 'roster.seeded',
      target: 'Official log book',
      detail: `${teams.length} teams and ${students.length} participants seeded from the master log book`,
    });
    if (auditError) throw new Error(`Could not write seed audit entry: ${auditError.message}`);
  }

  // Quick verification of the final counts.
  const { count: teamCount } = await supabase.from('teams').select('id', { count: 'exact', head: true });
  const { count: studentCount } = await supabase.from('students').select('id', { count: 'exact', head: true });
  console.log('Seed complete.');
  console.log(`  admin: ${adminUser.email} (${adminUser.id})`);
  console.log(`  student auth accounts created this run: ${createdStudents}`);
  console.log(`  teams in database: ${teamCount}`);
  console.log(`  students in database: ${studentCount}${skipped ? ` (${skipped} skipped: missing or admin account)` : ''}`);
  console.log('  default password for students: student123');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
