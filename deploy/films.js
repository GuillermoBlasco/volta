/** The answer to /films/<name>.mp4 out of the R2 bucket. A player may ask for a part of a film, which Safari needs to play it at all and everybody needs to jump in it. */
export async function film(req, bucket, key) {
  const part = req.headers.get('range'), found = req.method === 'HEAD' ? await bucket.head(key) : await bucket.get(key, part ? { range: req.headers } : {}).catch(() => null);
  if (!found) return new Response('Not here', { status: 404, headers: { 'cache-control': 'no-store' } });
  const headers = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', etag: found.httpEtag, 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=3600' };
  if (!part || req.method === 'HEAD') return new Response(found.body ?? null, { headers: { ...headers, 'content-length': String(found.size) } });
  const { offset = 0, length = found.size - offset } = found.range;
  return new Response(found.body, { status: 206, headers: { ...headers, 'content-length': String(length), 'content-range': `bytes ${offset}-${offset + length - 1}/${found.size}` } });
}
