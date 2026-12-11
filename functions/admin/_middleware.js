// Sign-in protection for everything under /admin. Closed unless ADMIN_PASSWORD is set.
// ADMIN_PASSWORD opens everything. EDITOR_PASSWORD (optional) opens only News and Gallery.
import { sessionRole } from '../../lib/auth.js';

function secure(response) {
  const secured = new Response(response.body, response);
  secured.headers.set('Cache-Control', 'no-store');
  secured.headers.set('X-Robots-Tag', 'noindex');
  secured.headers.set('X-Content-Type-Options', 'nosniff');
  secured.headers.set('X-Frame-Options', 'DENY');
  if (secured.headers.get('Content-Type')?.startsWith('text/html')) {
    secured.headers.set('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
  }
  return secured;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) {
    return new Response('Set an ADMIN_PASSWORD secret of at least 12 characters.', { status: 503 });
  }
  const url = new URL(request.url);
  const reading = request.method === 'GET' || request.method === 'HEAD';
  // Browsers send the session cookie automatically, so refuse changes sent from other sites.
  if (!reading && request.headers.get('Origin') !== url.origin) {
    return new Response('Request not allowed.', { status: 403 });
  }
  if (/^\/admin\/(login|logout)\/?$/.test(url.pathname)) return secure(await next());

  const role = await sessionRole(request, env);
  if (!role) {
    if (reading) return secure(new Response(null, { status: 302, headers: { Location: '/admin/login' } }));
    return secure(new Response('Your session has ended. Sign in again in another tab, then save.', { status: 401 }));
  }
  // Editors may only reach News and Gallery; every other admin address holds member data.
  if (role === 'editor' && !/^\/admin\/(news|gallery)\/?$/.test(url.pathname)) {
    if (reading && /^\/admin\/?$/.test(url.pathname)) {
      return secure(new Response(null, { status: 302, headers: { Location: '/admin/news' } }));
    }
    return new Response('Your login does not have access to this page.', { status: 403 });
  }

  context.data.role = role;
  return secure(await next());
}
