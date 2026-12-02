import { verifySession } from '../../_lib/admin-session.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  // Endpoint ini membuat session setelah memverifikasi token GitHub.
  if (url.pathname === '/api/admin/session' && request.method === 'POST') {
    return next();
  }

  if (!(await verifySession(request, env))) {
    return Response.json(
      { ok: false, error: 'login_required' },
      { status: 401 }
    );
  }

  return next();
}
