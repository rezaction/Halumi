import { verifySession } from '../../_lib/admin-session.js';

export async function onRequestGet({ request, env }) {
  const ok = await verifySession(request, env);
  return Response.json({ ok }, { headers: { 'Cache-Control': 'no-store' } });
}
