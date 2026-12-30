import {
  HttpError,
  cleanText,
  errorResponse,
  handleOptions,
  jsonResponse,
  readJsonBody,
  requireAdmin,
  requirePost,
  toHttpError,
} from '../_shared/http.ts';

const DEFAULT_STUDENT_PASSWORD = 'student123';
const ENROLLMENT_RE = /^[A-Z0-9][A-Z0-9/-]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GITHUB_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

interface AdminStudentsBody {
  action?: unknown;
  teamId?: unknown;
  name?: unknown;
  enrollmentNumber?: unknown;
  email?: unknown;
  department?: unknown;
  chestNumber?: unknown;
  appTitle?: unknown;
  appDescription?: unknown;
  certificateRequired?: unknown;
  paid?: unknown;
  githubUsername?: unknown;
  makeLeader?: unknown;
  studentId?: unknown;
}

function optionalBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    requirePost(req);
    const ctx = await requireAdmin(req);
    const body = await readJsonBody<AdminStudentsBody>(req);

    if (body.action === 'remove') {
      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      if (!studentId) throw new HttpError(400, 'Student not found.');
      const { data, error } = await ctx.client.rpc('app_remove_student', {
        p_student_id: studentId,
      });
      if (error) throw toHttpError(error);
      const result = (data ?? {}) as { userId?: string | null; teamId?: string; name?: string };
      if (typeof result.userId === 'string' && result.userId) {
        const { error: deleteError } = await ctx.service.auth.admin.deleteUser(result.userId);
        if (deleteError) console.error('Could not delete sign-in account for removed student', deleteError);
      }
      return jsonResponse({
        ok: true,
        data: { userId: result.userId ?? null, teamId: result.teamId ?? '', name: result.name ?? '' },
      });
    }

    if (body.action !== 'add') throw new HttpError(400, 'Unknown student action.');

    const teamId = typeof body.teamId === 'string' ? body.teamId.trim() : '';
    const name = cleanText(body.name, 70);
    const enrollmentNumber = typeof body.enrollmentNumber === 'string'
      ? body.enrollmentNumber.replace(/\s+/g, '').toUpperCase()
      : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const email = rawEmail || (enrollmentNumber ? `${enrollmentNumber.toLowerCase()}@campus.edu` : '');
    const department = cleanText(body.department, 60);
    const chestNumber = cleanText(body.chestNumber, 16);
    const appTitle = cleanText(body.appTitle, 80);
    const appDescription = cleanText(body.appDescription, 200);
    const githubUsername = cleanText(body.githubUsername, 60).replace(/^@+/, '');
    const makeLeader = body.makeLeader === true;
    const certificateRequired = optionalBoolean(body.certificateRequired);
    const paid = optionalBoolean(body.paid);

    if (!teamId) throw new HttpError(400, 'Team not found.');
    if (name.length < 2) throw new HttpError(400, 'Enter the student’s full name.');
    if (!enrollmentNumber) throw new HttpError(400, 'Enter the student’s enrollment number.');
    if (!ENROLLMENT_RE.test(enrollmentNumber)) {
      throw new HttpError(400, 'Enter a valid enrollment number (3–20 letters, numbers, or single hyphens).');
    }
    if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address, like name@campus.edu.');
    if (githubUsername && !GITHUB_RE.test(githubUsername)) {
      throw new HttpError(400, 'Enter a valid GitHub username (letters, numbers, and single hyphens), or leave it blank.');
    }

    // Refuse early when the email belongs to an organizer profile.
    const { data: adminHit, error: adminError } = await ctx.service
      .from('profiles')
      .select('id')
      .eq('role', 'admin')
      .ilike('email', email)
      .limit(1);
    if (adminError) console.error('Could not check organizer emails', adminError);
    if ((adminHit ?? []).length > 0) {
      throw new HttpError(400, 'That email belongs to an organizer account.');
    }

    const { data: created, error: createError } = await ctx.service.auth.admin.createUser({
      email,
      password: DEFAULT_STUDENT_PASSWORD,
      email_confirm: true,
      user_metadata: { name, role: 'student' },
      app_metadata: { role: 'student', name },
    });
    if (createError || !created?.user) {
      console.error('createUser failed for', email, createError);
      const code = (createError as { code?: string } | null)?.code ?? '';
      const message = (createError as { message?: string } | null)?.message ?? '';
      if (code === 'email_exists' || /already been registered|already exists/i.test(message)) {
        throw new HttpError(
          409,
          'A sign-in account already exists for this email. Use a different email address.',
        );
      }
      throw new HttpError(500, 'Could not create the student’s sign-in account. Try again in a moment.');
    }
    const userId = created.user.id;

    const { data: student, error: insertError } = await ctx.client.rpc('app_admin_insert_student', {
      p_team_id: teamId,
      p_name: name,
      p_enrollment: enrollmentNumber,
      p_email: email,
      p_department: department,
      p_chest: chestNumber,
      p_app_title: appTitle,
      p_app_description: appDescription,
      p_certificate: certificateRequired,
      p_paid: paid,
      p_github: githubUsername,
      p_make_leader: makeLeader,
      p_user_id: userId,
    });
    if (insertError) {
      const { error: rollbackError } = await ctx.service.auth.admin.deleteUser(userId);
      if (rollbackError) console.error('Could not roll back newly created auth user', rollbackError);
      throw toHttpError(insertError);
    }

    return jsonResponse({ ok: true, data: student });
  } catch (error) {
    return errorResponse(error);
  }
});
