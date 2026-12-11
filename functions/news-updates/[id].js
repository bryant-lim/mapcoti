import { escapeHtml, sanitize } from '../../lib/html.js';
import { renderInto, formatDate } from '../../lib/content.js';

export async function onRequestGet(context) {
  const post = /^\d+$/.test(context.params.id) && await context.env.CONTENT_DB
    .prepare("SELECT * FROM posts WHERE id = ? AND status = 'published'").bind(context.params.id).first();
  if (!post) {
    return renderInto(context, '/news-updates/', '<p class="center lead">This news item is not available. <a href="/news-updates/">See all news</a></p>', { status: 404 });
  }
  const content = `<article class="narrow article">
<p><a class="more" href="/news-updates/">&larr; All news</a></p>
<small>${formatDate(post.published_on)}</small>
<h2>${escapeHtml(post.title)}</h2>
${post.cover_id ? `<img class="wide" src="/media/${escapeHtml(post.cover_id)}" alt="">` : ''}
${sanitize(post.body)}
</article>`;
  return renderInto(context, '/news-updates/', content, { title: post.title });
}
