// GET /api/photo/<id>     -> the image (cached by the browser, ids never change)
// DELETE /api/photo/<id>  -> remove it
const ID = /^[0-9a-f-]{36}$/;

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!ID.test(id)) return new Response('Not found', { status: 404 });
  const obj = await env.PHOTOS.get(id);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, {
    headers: {
      'Content-Type': (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': obj.httpEtag
    }
  });
}

export async function onRequestDelete({ params, env }) {
  const id = String(params.id || '');
  if (!ID.test(id)) return new Response(JSON.stringify({ success: false }), { status: 400 });
  await env.PHOTOS.delete(id);
  return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
}
