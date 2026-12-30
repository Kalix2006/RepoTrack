import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function handleOptions(): Response {
  return new Response(null, { status: 204, headers: corsHeaders });
}

interface DbLikeError {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

/** Translates a Postgres/PostgREST error into an HTTP error with a user-safe message. */
export function toHttpError(error: DbLikeError | null | undefined, fallback = 'Something went wrong. Please try again.'): HttpError {
  if (!error) return new HttpError(500, fallback);
  if (error instanceof HttpError) return error;
  const code = error.code ?? '';
  const message = (error.message ?? '').trim();
  if (code === '42501') return new HttpError(403, message || 'You do not have permission to do that.');
  if (code === 'P0002') return new HttpError(404, message || 'Not found.');
  if (code === 'P0001') return new HttpError(400, message || fallback);
  if (code === '23505') return new HttpError(409, 'That record already exists. Refresh and try again.');
  if (code === '23503') return new HttpError(409, 'That record is still in use. Refresh and try again.');
  if (code === '23514' || code === '23502' || code === '22P02' || code === '22001') {
    return new HttpError(400, message || fallback);
  }
  // Plain `raise exception '...'` messages arrive with code P0001, but be tolerant of
  // proxies that drop the code.
  if (message && message.length <= 220 && /^[A-Z]/.test(message) && !/violates|constraint|relation|syntax|column|row-level/i.test(message)) {
    return new HttpError(400, message);
  }
  console.error('Unexpected database error', error);
  return new HttpError(500, fallback);
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return jsonResponse({ ok: false, error: error.message }, error.status);
  }
  console.error('Unhandled function error', error);
  return jsonResponse({ ok: false, error: 'Something went wrong on our side. Please try again.' }, 500);
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    console.error(`Missing environment variable ${name}`);
    throw new HttpError(500, 'The server is not configured yet.');
  }
  return value;
}

export function serviceClient(): SupabaseClient {
  const url = requiredEnv('SUPABASE_URL');
  const key = requiredEnv('SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function userClient(accessToken: string): SupabaseClient {
  const url = requiredEnv('SUPABASE_URL');
  const key = requiredEnv('SUPABASE_ANON_KEY');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export interface AuthContext {
  user: User;
  service: SupabaseClient;
  /** Client that carries the caller's JWT, so RLS and `auth.uid()` apply. */
  client: SupabaseClient;
}

function bearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization') ?? req.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export async function authenticate(req: Request): Promise<AuthContext> {
  const token = bearerToken(req);
  if (!token) throw new HttpError(401, 'Please sign in to continue.');
  const service = serviceClient();
  const { data, error } = await service.auth.getUser(token);
  if (error || !data?.user) {
    throw new HttpError(401, 'Your session has expired. Sign in again to continue.');
  }
  return { user: data.user, service, client: userClient(token) };
}

export interface AdminContext extends AuthContext {
  adminName: string;
  adminEmail: string;
}

export async function requireAdmin(req: Request): Promise<AdminContext> {
  const ctx = await authenticate(req);
  const { data, error } = await ctx.client
    .from('profiles')
    .select('role, name, email')
    .eq('id', ctx.user.id)
    .maybeSingle();
  if (error) throw toHttpError(error);
  const profile = data as { role?: string; name?: string; email?: string } | null;
  if (!profile || profile.role !== 'admin') {
    throw new HttpError(403, 'Only organizers can use this action.');
  }
  return {
    ...ctx,
    adminName: profile.name || 'Admin',
    adminEmail: profile.email || ctx.user.email || '',
  };
}

export async function readJsonBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  const contentType = req.headers.get('content-type') ?? '';
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'Send the request as JSON.');
  }
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    throw new HttpError(400, 'Could not read the request body.');
  }
  if (raw.length > 1_000_000) {
    throw new HttpError(413, 'That request is too large.');
  }
  if (!raw.trim()) throw new HttpError(400, 'The request body is empty.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'The request body is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'The request body must be a JSON object.');
  }
  return parsed as T;
}

export function methodNotAllowed(): Response {
  return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405);
}

export function requirePost(req: Request): void {
  if (req.method !== 'POST') throw new HttpError(405, 'Method not allowed.');
}

export function cleanText(value: unknown, max = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, max);
}

export function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function isUuid(value: string): boolean {
  return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(value);
}

/** Runs `worker` over `items` with at most `limit` in flight. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function runner(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(runners);
  return results;
}
