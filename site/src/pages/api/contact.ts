/* POST /api/contact: stores a contactMessage document in Sanity.
   Server-rendered on Vercel (the rest of the site is static). Responses are always JSON.
   Needs PUBLIC_SANITY_PROJECT_ID and the server-only SANITY_API_WRITE_TOKEN; without them it answers 503
   and the form falls back to a mailto link. The token is never logged or returned. */
import type { APIRoute } from 'astro';
import { createClient } from '@sanity/client';

export const prerender = false;

const INTERESTS = ['Join', 'Sponsor', 'Media', 'Other'] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY = 16_000; // bytes

/* Simple per-IP rate limit: at most LIMIT submissions per WINDOW_MS.
   NOTE: this lives in the function's memory, so it resets on every cold start and isn't shared
   between concurrent instances. It only blunts casual abuse; use a shared store (e.g. Vercel KV) for more. */
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= LIMIT) { hits.set(ip, list); return true; }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return false;
}

const json = (status: number, body: Record<string, unknown>, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra },
  });

type Fields = { name: string; email: string; interest: string; message: string; company: string };
function validate(f: Fields) {
  const errors: Record<string, string> = {};
  const name = f.name.trim(), email = f.email.trim(), message = f.message.trim();
  if (name.length < 2 || name.length > 100) errors.name = 'Please enter your name (2 to 100 characters).';
  if (email.length > 200 || !EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
  if (!(INTERESTS as readonly string[]).includes(f.interest)) errors.interest = 'Please choose Join, Sponsor, Media or Other.';
  if (message.length < 10 || message.length > 4000) errors.message = 'Please write 10 to 4,000 characters.';
  return { errors, clean: { name, email, interest: f.interest, message } };
}

async function readFields(request: Request): Promise<Fields | null> {
  const type = request.headers.get('content-type') ?? '';
  const raw = await request.text();
  if (raw.length > MAX_BODY) return null;
  let src: Record<string, unknown> = {};
  try {
    if (type.includes('application/json')) src = JSON.parse(raw) as Record<string, unknown>;
    else if (type.includes('application/x-www-form-urlencoded')) src = Object.fromEntries(new URLSearchParams(raw));
    else return null;
  } catch { return null; }
  const s = (k: string) => (typeof src[k] === 'string' ? (src[k] as string) : '');
  return { name: s('name'), email: s('email'), interest: s('interest'), message: s('message'), company: s('company') };
}

function clientIp(request: Request, clientAddress: () => string): string {
  const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (fwd) return fwd;
  try { return clientAddress(); } catch { return 'unknown'; }
}

export const POST: APIRoute = async (ctx) => {
  const { request } = ctx;
  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > MAX_BODY) return json(413, { ok: false, error: 'too_large' });

  const ip = clientIp(request, () => ctx.clientAddress);
  if (limited(ip)) return json(429, { ok: false, error: 'rate_limited' }, { 'retry-after': String(WINDOW_MS / 1000) });

  const fields = await readFields(request);
  if (!fields) return json(400, { ok: false, error: 'bad_request' });

  // Honeypot: bots fill the hidden "company" field. Pretend success and store nothing.
  if (fields.company.trim()) return json(200, { ok: true });

  const { errors, clean } = validate(fields);
  if (Object.keys(errors).length) return json(400, { ok: false, error: 'invalid', errors });

  const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID as string | undefined;
  const dataset = (import.meta.env.PUBLIC_SANITY_DATASET as string | undefined) || 'production';
  const token = import.meta.env.SANITY_API_WRITE_TOKEN as string | undefined;
  if (!projectId || !token) return json(503, { ok: false, error: 'unavailable' });

  try {
    const client = createClient({ projectId, dataset, token, apiVersion: '2026-11-01', useCdn: false });
    await client.create({
      _type: 'contactMessage',
      name: clean.name,
      email: clean.email,
      interest: clean.interest,
      message: clean.message,
      submittedAt: new Date().toISOString(),
      status: 'new',
    });
    return json(200, { ok: true });
  } catch (err) {
    // Log only the error class/message: never the token or the request body.
    console.error('[contact] Sanity write failed:', (err as Error)?.name ?? 'Error');
    return json(502, { ok: false, error: 'store_failed' });
  }
};

export const ALL: APIRoute = () => json(405, { ok: false, error: 'method_not_allowed' }, { allow: 'POST' });
