import { escapeHtml } from './html.js';

const LIMIT = 1.5 * 1024 * 1024;

export function imageType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  return null;
}

// Returns the new media id, null when no file was chosen, or throws a message for the editor.
export async function saveImage(db, file) {
  if (!file || typeof file === 'string' || !file.size) return null;
  if (file.size > LIMIT) throw new RangeError('The picture is too large (1.5 MB at most).');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) throw new RangeError('Only JPG and PNG pictures can be uploaded.');
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO media (id, content_type, data) VALUES (?, ?, ?)').bind(id, type, bytes.buffer).run();
  return id;
}

export async function deleteImage(db, id) {
  if (id) await db.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
}

export const formatDate = (iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Drops page content into a static page, keeping its header and footer.
export async function renderInto({ request, env }, templatePath, content, { title, status = 200 } = {}) {
  const template = await env.ASSETS.fetch(new URL(templatePath, request.url));
  let html = (await template.text()).replace(/<!--cms-->[\s\S]*?<!--\/cms-->/, () => content);
  if (title) html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(title)} | MAPCOTI</title>`);
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
}

export function adminPage(role, title, body) {
  const nav = [role === 'admin' ? '<a href="/admin">Members</a>' : '', '<a href="/admin/news">News</a>', '<a href="/admin/gallery">Gallery</a>', '<a href="/" target="_blank">View website</a>', '<form class="logout" method="post" action="/admin/logout"><button>Log out</button></form>'].join('');
  return new Response(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | MAPCOTI admin</title>
<link rel="stylesheet" href="/assets/admin.css"></head>
<body><nav><img class="logo" src="/assets/img/logo.png" alt="MAPCOTI">${nav}</nav><h1>${escapeHtml(title)}</h1><p id="message" role="alert"></p>
${body}
<script src="/assets/editor.js" defer></script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
