import { roleForPassword, sessionRole, startSession } from '../../lib/auth.js';

const home = (role) => (role === 'admin' ? '/admin' : '/admin/news');

function page(error = '', status = 200) {
  return new Response(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in | MAPCOTI admin</title>
<link rel="icon" href="/assets/img/logo.png">
<link rel="stylesheet" href="/assets/admin.css"></head>
<body class="login">
<main>
  <img src="/assets/img/logo.png" alt="MAPCOTI - Malaysia-Asia Pacific Chamber of Trade and Investment">
  <h1>Admin sign in</h1>
  <form method="post" action="/admin/login">
    ${error ? `<p class="error" role="alert">${error}</p>` : ''}
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
    <button class="primary">Sign in</button>
  </form>
  <p><a href="/">&larr; Back to website</a></p>
</main>
</body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function onRequestGet({ request, env }) {
  const role = await sessionRole(request, env);
  return role ? new Response(null, { status: 302, headers: { Location: home(role) } }) : page();
}

export async function onRequestPost({ request, env }) {
  const form = await request.formData();
  const role = await roleForPassword(env, String(form.get('password') ?? ''));
  if (!role) {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down password guessing
    return page('That password is not correct.', 401);
  }
  return new Response(null, {
    status: 303,
    headers: { Location: home(role), 'Set-Cookie': await startSession(request, env, role) },
  });
}
