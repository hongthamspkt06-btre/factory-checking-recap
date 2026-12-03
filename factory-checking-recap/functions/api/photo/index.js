// POST /api/photo   body = the image bytes (Content-Type: image/*)  ->  { success, fileId }
const MAX_BYTES = 8 * 1024 * 1024;

const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

export async function onRequestPost({ request, env }) {
  try {
    const type = (request.headers.get('content-type') || '').split(';')[0].trim();
    if (type.indexOf('image/') !== 0) return reply({ success: false, error: 'Not an image' }, 415);
    const buf = await request.arrayBuffer();
    if (!buf.byteLength) return reply({ success: false, error: 'Empty file' }, 400);
    if (buf.byteLength > MAX_BYTES) return reply({ success: false, error: 'Image too large' }, 413);
    const id = crypto.randomUUID();
    await env.PHOTOS.put(id, buf, { httpMetadata: { contentType: type } });
    return reply({ success: true, fileId: id });
  } catch (err) {
    return reply({ success: false, error: String((err && err.message) || err) }, 500);
  }
}
