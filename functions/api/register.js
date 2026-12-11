import { FIELDS, REQUIRED, CATEGORIES } from '../../lib/fields.js';

const LIMIT = 1.5 * 1024 * 1024;

const reply = (status, body) => Response.json(body, { status });
const bad = (error) => reply(400, { error });

// Trust the file's first bytes, not the type the browser claims.
function detectType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf';
  return null;
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: 'Request not allowed.' });
  if (Number(request.headers.get('Content-Length') || 0) > LIMIT + 100_000) return bad('The upload is too large.');

  let form;
  try {
    form = await request.formData();
  } catch {
    return bad('The form could not be read.');
  }
  if (form.get('website_url')) return bad('Submission rejected.'); // honeypot: only bots fill this

  const values = {};
  for (const name of Object.keys(FIELDS)) {
    const value = form.get(name);
    values[name] = typeof value === 'string' ? value.trim().slice(0, 500) : '';
  }
  const missing = REQUIRED.filter((name) => !values[name]);
  if (missing.length) return bad(`Please fill in: ${missing.map((name) => FIELDS[name]).join(', ')}.`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return bad('Please enter a valid email address.');
  if (!CATEGORIES.includes(values.membership_category)) return bad('Please choose a membership category.');
  if (form.get('agree') !== '1') return bad('Please accept the declaration.');

  const file = form.get('payment_proof');
  if (!file || typeof file === 'string' || !file.size) return bad('Please upload your payment proof.');
  if (file.size > LIMIT) return bad('The payment proof is too large. Please upload a file under 1.5 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectType(bytes);
  if (!type) return bad('The payment proof must be a JPG, PNG or PDF file.');

  const reference = `MAP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const names = Object.keys(FIELDS);
  try {
    // batch() is one transaction: a member is never saved without the receipt.
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO members (reference, ${names.join(', ')}) VALUES (?, ${names.map(() => '?').join(', ')})`)
        .bind(reference, ...names.map((name) => values[name])),
      env.DB.prepare('INSERT INTO receipts (reference, content_type, data) VALUES (?, ?, ?)')
        .bind(reference, type, bytes.buffer),
    ]);
  } catch (error) {
    console.error('registration failed', error);
    return reply(500, { error: 'We could not save your application. Please email enquiry@mapcoti.org.' });
  }
  return reply(200, { reference });
}
