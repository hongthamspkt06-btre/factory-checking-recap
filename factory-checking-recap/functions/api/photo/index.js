// POST /api/photo   body = the (already compressed) image bytes, Content-Type: image/*  ->  { success, fileId }
// Photos are stored in D1 (table `photos`) and deleted automatically after PHOTO_RETENTION_MONTHS.
const MAX_BYTES = 1500 * 1024; // D1 rows are limited to ~2 MB; the app compresses photos to ~100-250 KB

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
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare('INSERT INTO photos (id, day, type, data) VALUES (?, ?, ?, ?)')
      .bind(id, day, type, buf).run();
    return reply({ success: true, fileId: id });
  } catch (err) {
    return reply({ success: false, error: String((err && err.message) || err) }, 500);
  }
}
