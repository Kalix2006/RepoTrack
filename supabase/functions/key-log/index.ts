import {
  HttpError,
  authenticate,
  errorResponse,
  handleOptions,
  isUuid,
  jsonResponse,
  readJsonBody,
  requirePost,
  toHttpError,
} from '../_shared/http.ts';

interface KeyLogAccess {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  storagePath: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    requirePost(req);
    const ctx = await authenticate(req);
    const body = await readJsonBody<{ id?: unknown }>(req);
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!isUuid(id)) throw new HttpError(400, 'Invalid key log id.');

    // Access check (admin or owner) runs with the caller's JWT inside Postgres.
    const { data, error } = await ctx.client.rpc('app_key_log_access', { p_key_log_id: id });
    if (error) throw toHttpError(error);
    const access = data as KeyLogAccess | null;
    if (!access?.storagePath) throw new HttpError(404, 'Key log not found.');

    const { data: blob, error: downloadError } = await ctx.service.storage
      .from('key-logs')
      .download(access.storagePath);
    if (downloadError || !blob) {
      console.error('Key-log download failed', downloadError);
      throw new HttpError(404, 'The key log file is no longer available.');
    }
    const content = await blob.text();
    return jsonResponse({
      ok: true,
      data: {
        id: access.id,
        name: access.name,
        size: access.size,
        uploadedAt: access.uploadedAt,
        content,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
});
