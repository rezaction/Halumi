import { verifySession } from '../../_lib/admin-session.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  if (
    url.pathname === '/api/admin/login' ||
    url.pathname === '/api/admin/logout' ||
    url.pathname === '/api/admin/session'
  ) {
    return next();
  }

  if (!(await verifySession(request, env))) {
    return Response.json(
      { ok: false, error: 'login_required' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return next();
}
