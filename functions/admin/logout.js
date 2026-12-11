import { endSession } from '../../lib/auth.js';

export function onRequestPost({ request }) {
  return new Response(null, { status: 303, headers: { Location: '/admin/login', 'Set-Cookie': endSession(request) } });
}
