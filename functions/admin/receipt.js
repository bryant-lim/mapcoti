const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };

export async function onRequestGet({ request, env }) {
  const reference = new URL(request.url).searchParams.get('reference');
  const row = reference && await env.DB.prepare('SELECT content_type, data FROM receipts WHERE reference = ?')
    .bind(reference).first();
  if (!row) return new Response('Not found.', { status: 404 });
  // D1 returns blobs as an array of byte values.
  return new Response(new Uint8Array(row.data), {
    headers: {
      'Content-Type': row.content_type,
      'Content-Disposition': `inline; filename="${reference.replace(/[^A-Z0-9-]/gi, '')}.${EXTENSIONS[row.content_type]}"`,
    },
  });
}
