// GET /api/photo/<id>     -> the image (cached by the browser, ids never change)
// DELETE /api/photo/<id>  -> remove it
const ID = /^[0-9a-f-]{36}$/;

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!ID.test(id)) return new Response('Not found', { status: 404 });
  const row = await env.DB.prepare('SELECT type, data FROM photos WHERE id = ?').bind(id).first();
  if (!row) return new Response('Not found', { status: 404 });
  const bytes = row.data instanceof ArrayBuffer ? new Uint8Array(row.data) : new Uint8Array(row.data || []);
  return new Response(bytes, {
    headers: {
      'Content-Type': row.type || 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  });
}

export async function onRequestDelete({ params, env }) {
  const id = String(params.id || '');
  if (!ID.test(id)) return new Response(JSON.stringify({ success: false }), { status: 400 });
  await env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(id).run();
  return new Response(JSON.stringify({ success: true }), { headers: { 'Content-Type': 'application/json' } });
}
