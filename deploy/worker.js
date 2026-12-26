// Cloudflare hands out the files of the game by itself; this program is asked only for what is not among them. Files of earlier versions still lie in the R2 bucket, for people who are playing while a new version goes out.
const TYPE = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const missing = () => new Response('Not here', { status: 404, headers: { 'cache-control': 'no-store' } });
export default {
  async fetch(req, env) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Only GET', { status: 405, headers: { allow: 'GET, HEAD' } });
    const key = new URL(req.url).pathname.slice(1); if (!/^(data-\w+|assets)\/[\w./-]+$/.test(key)) return missing();
    const old = await env.GAME.get(key); if (!old) return missing();
    return new Response(old.body, { headers: { 'content-type': TYPE[key.split('.').pop()] || 'application/octet-stream', etag: old.httpEtag, 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable' } });
  },
};
