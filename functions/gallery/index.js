import { escapeHtml } from '../../lib/html.js';
import { renderInto } from '../../lib/content.js';

export async function onRequestGet(context) {
  const { results } = await context.env.CONTENT_DB.prepare('SELECT src, caption FROM photos ORDER BY id DESC').all();
  const photos = results.map((p, i) => `<figure><a href="${escapeHtml(p.src)}" data-zoom><img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.caption || `MAPCOTI event photo ${i + 1}`)}" loading="lazy"></a>
${p.caption ? `<figcaption>${escapeHtml(p.caption)}</figcaption>` : ''}</figure>`).join('');
  return renderInto(context, '/gallery/', photos ? `<div class="gallery">${photos}</div>` : '<p class="center lead">Photos will be added soon.</p>');
}
