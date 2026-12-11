import { escapeHtml } from '../../lib/html.js';
import { adminPage, saveImage, deleteImage } from '../../lib/content.js';

export async function onRequestGet({ env, data }) {
  const { results } = await env.CONTENT_DB.prepare('SELECT * FROM photos ORDER BY id DESC').all();
  const tiles = results.map((p) => `<figure>
<img src="${escapeHtml(p.src)}" alt="" loading="lazy">
<form method="post"><input type="hidden" name="id" value="${p.id}">
<input name="caption" maxlength="200" placeholder="Caption (optional)" value="${escapeHtml(p.caption)}">
<button name="action" value="caption">Save caption</button></form>
<form method="post" data-confirm="Delete this photo permanently?"><input type="hidden" name="id" value="${p.id}"><button name="action" value="delete">Delete</button></form>
</figure>`).join('');
  return adminPage(data.role, 'Gallery', `<form method="post" enctype="multipart/form-data" data-upload>
<label>Add photos (you can choose several)<input name="photo" type="file" accept="image/jpeg,image/png" multiple required></label>
<p><button class="primary">Upload</button></p></form>
<div class="tiles">${tiles || '<p>No photos yet.</p>'}</div>`);
}

export async function onRequestPost({ request, env }) {
  const db = env.CONTENT_DB;
  const form = await request.formData();
  const action = form.get('action');
  const id = form.get('id');

  if (action === 'caption') {
    await db.prepare('UPDATE photos SET caption = ? WHERE id = ?').bind(String(form.get('caption') ?? '').trim().slice(0, 200), id).run();
  } else if (action === 'delete') {
    const photo = await db.prepare('SELECT src FROM photos WHERE id = ?').bind(id).first();
    if (photo) {
      await db.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
      if (photo.src.startsWith('/media/')) await deleteImage(db, photo.src.slice('/media/'.length));
    }
  } else {
    // The browser sends one photo per request to stay within upload limits.
    try {
      const media = await saveImage(db, form.get('photo'));
      if (!media) return new Response('Choose a photo.', { status: 400 });
      await db.prepare('INSERT INTO photos (src) VALUES (?)').bind(`/media/${media}`).run();
    } catch (error) {
      if (error instanceof RangeError) return new Response(error.message, { status: 400 });
      throw error;
    }
  }
  return Response.redirect(new URL('/admin/gallery', request.url), 303);
}
