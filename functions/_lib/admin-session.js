const COOKIE = 'halumi_admin_session';
const MAX_AGE = 43200;

function b64(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unb64(s) {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))));
}

export async function createSession(env) {
  const payload = b64(new TextEncoder().encode(JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + MAX_AGE
  })));
  const signature = await sign(payload, env.ADMIN_SESSION_SECRET);
  return `${payload}.${signature}`;
}

export async function verifySession(request, env) {
  if (!env.ADMIN_SESSION_SECRET) return false;

  const cookies = request.headers.get('Cookie') || '';
  const match = cookies.match(/(?:^|;\s*)halumi_admin_session=([^;]+)/);
  if (!match) return false;

  try {
    const [payload, signature] = match[1].split('.');
    if (!payload || !signature) return false;

    const expected = await sign(payload, env.ADMIN_SESSION_SECRET);
    if (signature !== expected) return false;

    const data = JSON.parse(new TextDecoder().decode(unb64(payload)));
    return data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function sessionCookie(token) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${MAX_AGE}`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}
