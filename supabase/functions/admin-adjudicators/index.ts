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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface AdminAdjudicatorsBody {
  action?: unknown;
  id?: unknown;
  name?: unknown;
  email?: unknown;
  password?: unknown;
  assignedVenue?: unknown;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    requirePost(req);
    const { adminClient, userClient } = await requireAdmin(req);
    const body = await readJsonBody<AdminAdjudicatorsBody>(req);

    if (body.action === 'create') {
      const name = cleanText(body.name, 80);
      const email = cleanText(body.email, 120).toLowerCase();
      const password = typeof body.password === 'string' ? body.password.trim() : '';
      const assignedVenue = cleanText(body.assignedVenue, 120);

      if (name.length < 2) throw new HttpError(400, 'Enter the adjudicator name.');
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address.');
      if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
      if (!assignedVenue) throw new HttpError(400, 'Select an allocated room/venue.');

      const { data: created, error: createError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, role: 'adjudicator', assigned_venue: assignedVenue },
      });

      if (createError || !created.user) {
        throw new HttpError(400, createError?.message || 'Could not create adjudicator account.');
      }

      const { data, error: rpcError } = await userClient.rpc('app_admin_upsert_adjudicator', {
        p_id: created.user.id,
        p_name: name,
        p_email: email,
        p_assigned_venue: assignedVenue,
      });

      if (rpcError) {
        await adminClient.auth.admin.deleteUser(created.user.id);
        throw new HttpError(400, rpcError.message);
      }

      return jsonResponse({ ok: true, data });
    }

    if (body.action === 'update') {
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      const name = cleanText(body.name, 80);
      const email = cleanText(body.email, 120).toLowerCase();
      const assignedVenue = cleanText(body.assignedVenue, 120);

      if (!id) throw new HttpError(400, 'Missing adjudicator ID.');
      if (name.length < 2) throw new HttpError(400, 'Enter the adjudicator name.');
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email address.');
      if (!assignedVenue) throw new HttpError(400, 'Select an allocated room/venue.');

      const { data, error: rpcError } = await userClient.rpc('app_admin_upsert_adjudicator', {
        p_id: id,
        p_name: name,
        p_email: email,
        p_assigned_venue: assignedVenue,
      });

      if (rpcError) throw new HttpError(400, rpcError.message);
      return jsonResponse({ ok: true, data });
    }

    if (body.action === 'remove') {
      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id) throw new HttpError(400, 'Missing adjudicator ID.');

      const { data, error: rpcError } = await userClient.rpc('app_admin_remove_adjudicator', {
        p_id: id,
      });
      if (rpcError) throw new HttpError(400, rpcError.message);

      await adminClient.auth.admin.deleteUser(id);
      return jsonResponse({ ok: true, data });
    }

    throw new HttpError(400, 'Unknown action.');
  } catch (error) {
    return errorResponse(toHttpError(error));
  }
});
