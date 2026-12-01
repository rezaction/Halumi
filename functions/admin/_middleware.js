import { verifySession } from '../_lib/admin-session.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);

  // Cloudflare Pages clean URLs: login.html may become /admin/login
  if (url.pathname === '/admin/login' || url.pathname === '/admin/login.html') {
    return next();
  }

  if (!(await verifySession(request, env))) {
    const login = new URL('/admin/login', url.origin);
    login.searchParams.set('next', url.pathname + url.search);
    return Response.redirect(login.toString(), 302);
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
