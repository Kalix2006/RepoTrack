import { errorResponse, handleOptions, jsonResponse, serviceClient } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return handleOptions();
  try {
    if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'HEAD') {
      return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
    }
    const service = serviceClient();
    const { error } = await service.from('event_settings').select('id').eq('id', 1).maybeSingle();
    if (error) throw error;
    return jsonResponse({ ok: true, data: { status: 'ok', time: new Date().toISOString() } });
  } catch (error) {
    if (error instanceof Error && error.message === 'The server is not configured yet.') {
      return errorResponse(error);
    }
    console.error('Health check failed', error);
    return jsonResponse({ ok: false, error: 'Health check failed.' }, 503);
  }
});
