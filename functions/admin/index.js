import { FIELDS } from '../../lib/fields.js';
import { adminPage } from '../../lib/content.js';

const STATUSES = ['pending', 'approved', 'rejected'];

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// A leading quote stops spreadsheet apps from running a cell as a formula.
const csvCell = (value) => {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export async function onRequestGet({ request, env, data }) {
  const url = new URL(request.url);
  const { results } = await env.DB.prepare('SELECT * FROM members ORDER BY id DESC').all();

  if (url.searchParams.has('csv')) {
    const columns = ['reference', 'status', 'created_at', ...Object.keys(FIELDS)];
    const rows = [columns, ...results.map((row) => columns.map((c) => row[c]))];
    return new Response('﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="mapcoti-members.csv"',
      },
    });
  }

  const members = results.map((m) => `
<details>
  <summary><b>${escape(m.first_name)} ${escape(m.last_name)}</b> ${escape(m.chinese_name)}
    <span class="tag ${escape(m.status)}">${escape(m.status)}</span>
    <small>${escape(m.reference)} · ${escape(m.created_at)} UTC · ${escape(m.membership_category)}</small></summary>
  <table>${Object.entries(FIELDS).map(([key, label]) => `<tr><th>${label}</th><td>${escape(m[key])}</td></tr>`).join('')}</table>
  <p><a href="/admin/receipt?reference=${encodeURIComponent(m.reference)}" target="_blank">View payment proof</a></p>
  <form method="post">
    <input type="hidden" name="reference" value="${escape(m.reference)}">
    ${STATUSES.map((s) => `<button name="status" value="${s}">Mark ${s}</button>`).join(' ')}
  </form>
</details>`).join('');

  return adminPage(data.role, `Members (${results.length})`, `<p><a href="/admin?csv">Download all as CSV (Excel)</a></p>
${members || '<p>No applications yet.</p>'}`);
}

export async function onRequestPost({ request, env }) {
  // Browsers resend the saved password automatically, so refuse posts from other sites.
  if (request.headers.get('Origin') !== new URL(request.url).origin) {
    return new Response('Request not allowed.', { status: 403 });
  }
  const form = await request.formData();
  const status = form.get('status');
  const reference = form.get('reference');
  if (!STATUSES.includes(status) || typeof reference !== 'string') {
    return new Response('Bad request.', { status: 400 });
  }
  await env.DB.prepare('UPDATE members SET status = ? WHERE reference = ?').bind(status, reference).run();
  return Response.redirect(new URL('/admin', request.url), 303);
}
