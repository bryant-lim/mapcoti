export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ALLOWED = new Set(['p', 'br', 'b', 'strong', 'i', 'em', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'a']);

const escapeText = (text) => text
  .replace(/&(?!(?:amp|lt|gt|quot|nbsp|#\d+|#x[0-9a-f]+);)/gi, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

// Rebuilds editor HTML from scratch: only the tags above are written out, with no
// attributes except a safe link address. Everything else becomes plain text.
export function sanitize(input) {
  const open = [];
  let out = '';
  const source = String(input).replace(/<(script|style)\b[\s\S]*?(<\/\1\s*>|$)/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const part of source.split(/(<\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>)/)) {
    const tag = part.match(/^<(\/?)([a-zA-Z0-9]+)([\s\S]*)>$/);
    if (!tag) {
      out += escapeText(part);
      continue;
    }
    const closing = tag[1] === '/';
    let name = tag[2].toLowerCase();
    if (name === 'div') name = 'p';
    if (!ALLOWED.has(name)) continue;
    if (name === 'br') {
      if (!closing) out += '<br>';
      continue;
    }
    if (closing) {
      const at = open.lastIndexOf(name);
      if (at >= 0) while (open.length > at) out += `</${open.pop()}>`;
      continue;
    }
    if (name === 'a') {
      const found = tag[3].match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const href = (found?.[1] ?? found?.[2] ?? '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
      out += /^(https?:\/\/|mailto:)/i.test(href)
        // Encoded as &amp; so that cleaning already-clean text leaves the address unchanged.
        ? `<a href="${href.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}" target="_blank" rel="noopener noreferrer">`
        : '<a>';
    } else {
      out += `<${name}>`;
    }
    open.push(name);
  }
  while (open.length) out += `</${open.pop()}>`;
  return out;
}
