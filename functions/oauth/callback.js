import {
  createSessionCookie,
  verifyGithubToken
} from '../_lib/admin-session.js';

const page = (status, content) => `<!doctype html>
<meta charset="utf-8">
<body>
<script>
(function () {
  var msg = ${JSON.stringify(status)};
  var data = ${JSON.stringify(content)};
  if (window.opener) {
    window.opener.postMessage(
      'authorization:github:' + msg + ':' + JSON.stringify(data),
      window.location.origin
    );
  }
  window.close();
})();
</script>
<p>Signing in...</p>
</body>`;

function html(body, status = 200, sessionCookie = null) {
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  headers.append(
    'Set-Cookie',
    'oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/oauth; Max-Age=0'
  );
  if (sessionCookie) headers.append('Set-Cookie', sessionCookie);
  return new Response(body, { status, headers });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '')
    .match(/(?:^|;\s*)oauth_state=([^;]+)/);

  if (!code || !state || !cookie || cookie[1] !== state) {
    return html(page('error', {
      message: 'Login could not be verified. Please try again.'
    }), 400);
  }

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET ||
      !env.ADMIN_SESSION_SECRET || !env.ADMIN_GITHUB_USERS) {
    return html(page('error', {
      message: 'GitHub login or admin session is not configured.'
    }), 503);
  }

  try {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'halumi-dashboard'
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code
      })
    });

    const result = await response.json();
    if (!result.access_token) {
      return html(page('error', {
        message: result.error_description || 'GitHub did not return a token.'
      }), 400);
    }

    const user = await verifyGithubToken(result.access_token, env);
    if (!user.ok) {
      return html(page('error', {
        message: user.error === 'account_not_allowed'
          ? 'This GitHub account is not authorized.'
          : 'Could not verify your GitHub account.'
      }), 401);
    }

    const sessionCookie = await createSessionCookie(user.login, env);

    return html(page('success', {
      token: result.access_token,
      provider: 'github'
    }), 200, sessionCookie);
  } catch {
    return html(page('error', {
      message: 'Could not complete GitHub login.'
    }), 502);
  }
}
