import {
  createSessionCookie,
  verifyGithubToken
} from '../../_lib/admin-session.js';

export async function onRequestPost({ request, env }) {
  const authorization = request.headers.get('Authorization') || '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];

  const result = await verifyGithubToken(token, env);
  if (!result.ok) {
    return Response.json(result, { status: 401 });
  }

  const cookie = await createSessionCookie(result.login, env);
  return new Response(JSON.stringify({ ok: true, login: result.login }), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Set-Cookie': cookie
    }
  });
}
