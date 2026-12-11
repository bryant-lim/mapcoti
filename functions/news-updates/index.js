import { escapeHtml } from '../../lib/html.js';
import { renderInto, formatDate } from '../../lib/content.js';

export async function onRequestGet(context) {
  const { results } = await context.env.CONTENT_DB
    .prepare("SELECT id, title, published_on, body, cover_id FROM posts WHERE status = 'published' ORDER BY published_on DESC, id DESC LIMIT 60")
    .all();
  const excerpt = (html) => {
    const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return text.length > 150 ? `${text.slice(0, 150).replace(/\s*\S*$/, '')}…` : text;
  };
  const cards = results.map((p) => `<a class="card link news" href="/news-updates/${p.id}">
${p.cover_id ? `<img src="/media/${escapeHtml(p.cover_id)}" alt="" loading="lazy">` : ''}
<small>${formatDate(p.published_on)}</small><h3>${escapeHtml(p.title)}</h3><p>${excerpt(p.body)}</p><span>Read more &rarr;</span></a>`).join('');
  const content = cards ? `<div class="grid g3">${cards}</div>`
    : '<p class="center narrow lead">News from the Chamber will be posted here soon.</p>';
  return renderInto(context, '/news-updates/', content);
}
