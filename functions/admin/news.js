import { escapeHtml, sanitize } from '../../lib/html.js';
import { adminPage, saveImage, deleteImage, formatDate } from '../../lib/content.js';

const TOOLS = [
  ['bold', '', '<b>B</b>', 'Bold'], ['italic', '', '<i>I</i>', 'Italic'], ['underline', '', '<u>U</u>', 'Underline'],
  ['formatBlock', 'h2', 'Heading', 'Heading'], ['formatBlock', 'h3', 'Subheading', 'Subheading'], ['formatBlock', 'p', 'Normal', 'Normal text'],
  ['insertUnorderedList', '', '&bull; List', 'Bulleted list'], ['insertOrderedList', '', '1. List', 'Numbered list'],
  ['formatBlock', 'blockquote', '&ldquo; Quote', 'Quote'], ['createLink', '', 'Link', 'Add link'], ['unlink', '', 'Unlink', 'Remove link'],
  ['undo', '', '&#8630;', 'Undo'], ['redo', '', '&#8631;', 'Redo'],
];

function editor(post) {
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Malaysia time
  const toolbar = TOOLS.map(([command, value, label, name]) =>
    `<button type="button" data-command="${command}" data-value="${value}" title="${name}" aria-label="${name}">${label}</button>`).join('');
  return `<form method="post" enctype="multipart/form-data" data-upload>
<input type="hidden" name="id" value="${post?.id ?? ''}">
<label>Title<input name="title" required maxlength="200" value="${escapeHtml(post?.title)}"></label>
<label>Date<input name="published_on" type="date" required value="${escapeHtml(post?.published_on ?? today)}"></label>
<label>Cover photo${post?.cover_id ? ' (choose a file only to replace it)' : ' (optional)'}<input name="cover" type="file" accept="image/jpeg,image/png"></label>
${post?.cover_id ? `<img class="preview" src="/media/${escapeHtml(post.cover_id)}" alt="Current cover">
<label class="inline"><input type="checkbox" name="remove_cover" value="1"> Remove cover photo</label>` : ''}
<span class="label">Text</span>
<div class="toolbar">${toolbar}</div>
<div class="editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="News text">${sanitize(post?.body ?? '')}</div>
<input type="hidden" name="body">
<p><button name="status" value="published" class="primary">${post?.status === 'published' ? 'Update' : 'Publish'}</button>
<button name="status" value="draft">${post?.status === 'published' ? 'Unpublish (save as draft)' : 'Save as draft'}</button></p>
</form>`;
}

export async function onRequestGet({ request, env, data }) {
  const params = new URL(request.url).searchParams;
  if (params.has('new')) return adminPage(data.role, 'Add news', editor(null));
  if (params.has('edit')) {
    const post = await env.CONTENT_DB.prepare('SELECT * FROM posts WHERE id = ?').bind(params.get('edit')).first();
    if (!post) return new Response('Not found.', { status: 404 });
    return adminPage(data.role, 'Edit news', editor(post));
  }
  const { results } = await env.CONTENT_DB.prepare('SELECT id, title, published_on, status FROM posts ORDER BY published_on DESC, id DESC').all();
  const rows = results.map((p) => `<li>
<div><b>${escapeHtml(p.title)}</b><small>${formatDate(p.published_on)} · <span class="tag ${escapeHtml(p.status)}">${escapeHtml(p.status)}</span></small></div>
<a href="/admin/news?edit=${p.id}">Edit</a>
<form method="post" data-confirm="Delete this news item permanently?"><input type="hidden" name="id" value="${p.id}"><button name="delete" value="1">Delete</button></form>
</li>`).join('');
  return adminPage(data.role, 'News', `<p><a class="primary" href="/admin/news?new">+ Add news</a></p>
${rows ? `<ul class="list">${rows}</ul>` : '<p>No news yet.</p>'}`);
}

export async function onRequestPost({ request, env }) {
  const db = env.CONTENT_DB;
  const form = await request.formData();
  const id = form.get('id') || null;
  const existing = id ? await db.prepare('SELECT cover_id FROM posts WHERE id = ?').bind(id).first() : null;
  if (id && !existing) return new Response('Not found.', { status: 404 });
  const back = () => Response.redirect(new URL('/admin/news', request.url), 303);

  if (form.get('delete')) {
    if (existing) {
      await db.prepare('DELETE FROM posts WHERE id = ?').bind(id).run();
      await deleteImage(db, existing.cover_id);
    }
    return back();
  }

  const title = String(form.get('title') ?? '').trim().slice(0, 200);
  const date = String(form.get('published_on') ?? '');
  const status = form.get('status') === 'published' ? 'published' : 'draft';
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return new Response('Please give a title and a date.', { status: 400 });
  }
  const body = sanitize(form.get('body') ?? '');
  if (body.length > 100_000) return new Response('The text is too long.', { status: 400 });

  let uploaded;
  try {
    uploaded = await saveImage(db, form.get('cover'));
  } catch (error) {
    if (error instanceof RangeError) return new Response(error.message, { status: 400 });
    throw error;
  }
  const old = existing?.cover_id ?? null;
  const cover = uploaded ?? (form.get('remove_cover') ? null : old);

  if (id) {
    await db.prepare('UPDATE posts SET title = ?, published_on = ?, body = ?, cover_id = ?, status = ? WHERE id = ?')
      .bind(title, date, body, cover, status, id).run();
  } else {
    await db.prepare('INSERT INTO posts (title, published_on, body, cover_id, status) VALUES (?, ?, ?, ?, ?)')
      .bind(title, date, body, cover, status).run();
  }
  if (old && old !== cover) await deleteImage(db, old);
  return back();
}
