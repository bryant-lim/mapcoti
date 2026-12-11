// Sign-in sessions for /admin. The cookie holds the role and an expiry time, signed so it
// cannot be altered. Changing a password signs everyone with that password out.
const COOKIE = 'mapcoti_session';
const HOURS = 8;

const encode = (text) => new TextEncoder().encode(text);
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (v) => new Uint8Array(await crypto.subtle.digest('SHA-256', encode(v)))));
  return x.reduce((sum, byte, i) => sum | (byte ^ y[i]), 0) === 0;
}

const passwordFor = (env, role) => {
  const password = role === 'admin' ? env.ADMIN_PASSWORD : role === 'editor' ? env.EDITOR_PASSWORD : null;
  return password && password.length >= 12 ? password : null;
};

async function sign(password, text) {
  const key = await crypto.subtle.importKey('raw', encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encode(text)));
}

export async function roleForPassword(env, given) {
  if (!given) return null;
  for (const role of ['admin', 'editor']) {
    const password = passwordFor(env, role);
    if (password && await same(given, password)) return role;
  }
  return null;
}

const cookie = (request, value, maxAge) => {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/admin; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
};

export async function startSession(request, env, role) {
  const payload = `${role}.${Date.now() + HOURS * 3600e3}`;
  return cookie(request, `${payload}.${await sign(passwordFor(env, role), payload)}`, HOURS * 3600);
}

export const endSession = (request) => cookie(request, '', 0);

export async function sessionRole(request, env) {
  const found = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!found) return null;
  const [role, expires, signature] = found[1].split('.');
  const password = passwordFor(env, role);
  if (!password || !signature || !(Number(expires) > Date.now())) return null;
  return await same(signature, await sign(password, `${role}.${expires}`)) ? role : null;
}
