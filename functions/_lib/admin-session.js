const COOKIE = 'halumi_admin_session';
const MAX_AGE = 43200;

function b64urlEncode(bytes) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - base64.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function signingKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export function isAllowedGithubUser(login, env) {
  const allowed = (env.ADMIN_GITHUB_USERS || '')
    .split(',')
    .map(v => v.trim().toLowerCase())
    .filter(Boolean);
  return !!login && allowed.includes(login.toLowerCase());
}

export async function createSessionCookie(login, env) {
  if (!env.ADMIN_SESSION_SECRET) throw new Error('ADMIN_SESSION_SECRET is missing');

  const payload = b64urlEncode(new TextEncoder().encode(JSON.stringify({
    sub: login,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE
  })));

  const key = await signingKey(env.ADMIN_SESSION_SECRET);
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  );

  return `${COOKIE}=${payload}.${b64urlEncode(new Uint8Array(signature))}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}`;
}

export async function verifySession(request, env) {
  try {
    if (!env.ADMIN_SESSION_SECRET) return false;

    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader.match(/(?:^|;\s*)halumi_admin_session=([^;]+)/);
    if (!match) return false;

    const [payload, signature] = match[1].split('.');
    if (!payload || !signature) return false;

    const key = await signingKey(env.ADMIN_SESSION_SECRET);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      b64urlDecode(signature),
      new TextEncoder().encode(payload)
    );
    if (!valid) return false;

    const data = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
    return !!data.sub &&
      data.exp > Math.floor(Date.now() / 1000) &&
      isAllowedGithubUser(data.sub, env);
  } catch {
    return false;
  }
}

export async function verifyGithubToken(token, env) {
  if (!token || !env.ADMIN_SESSION_SECRET || !env.ADMIN_GITHUB_USERS) {
    return { ok: false, error: 'auth_not_configured' };
  }

  const response = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'halumi-dashboard'
    }
  });

  if (!response.ok) return { ok: false, error: 'github_auth_failed' };

  const user = await response.json();
  if (!isAllowedGithubUser(user.login, env)) {
    return { ok: false, error: 'account_not_allowed' };
  }

  return { ok: true, login: user.login };
}
