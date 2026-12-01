import { createSession, sessionCookie } from '../../_lib/admin-session.js';

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
    return Response.json({ ok: false, error: 'login_not_configured' }, { status: 503 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: 'invalid_request' }, { status: 400 });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  const encoder = new TextEncoder();

  const a = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(password)));
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(env.ADMIN_PASSWORD)));

  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];

  if (diff !== 0) {
    return Response.json({ ok: false, error: 'wrong_password' }, { status: 401 });
  }

  const token = await createSession(env);
  return Response.json(
    { ok: true },
    { headers: { 'Set-Cookie': sessionCookie(token), 'Cache-Control': 'no-store' } }
  );
}
