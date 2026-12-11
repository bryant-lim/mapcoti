// Serves pictures uploaded through the admin. Ids are random, so drafts cannot be guessed.
export async function onRequestGet({ env, params }) {
  const row = await env.CONTENT_DB.prepare('SELECT content_type, data FROM media WHERE id = ?').bind(params.id).first();
  if (!row) return new Response('Not found.', { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      'Content-Type': row.content_type,
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
