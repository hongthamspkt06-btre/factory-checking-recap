// POST /api/data   body: { action: 'getData', since? } | { action: 'saveData', data: { days: { 'yyyy-mm-dd': {tabs, rows} | null } } }
// Bindings (Pages > Settings > Bindings):  DB = D1 database,  PHOTOS = R2 bucket

const RETENTION_MONTHS = 6;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAY_JSON = 1500000;   // D1 row limit is 2 MB

const reply = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

async function getVersion(env) {
  const v = await env.DB.prepare("SELECT value FROM meta WHERE key = 'ver'").first('value');
  return v || '0';
}

function setVersion(env, ver) {
  return env.DB.prepare("INSERT INTO meta (key, value) VALUES ('ver', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(ver);
}

async function getData(env, since) {
  const ver = await getVersion(env);
  if (since !== undefined && since !== null && String(since) === ver) {
    return reply({ success: true, unchanged: true, version: ver });          // nothing changed: one tiny read
  }
  const { results } = await env.DB.prepare('SELECT day, json FROM days ORDER BY day').all();
  // the stored JSON is stitched in as text: no parse + stringify of the whole history (keeps CPU time tiny)
  const parts = results.map(r => JSON.stringify(r.day) + ':' + r.json);
  const body = '{"success":true,"version":' + JSON.stringify(ver) + ',"data":{"days":{' + parts.join(',') + '}}}';
  return new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

async function saveData(env, ctx, data) {
  const days = (data && data.days) || {};
  const stmts = [];
  for (const day of Object.keys(days)) {
    if (!DAY.test(day)) continue;
    const val = days[day];
    if (val === null || val === undefined) {
      stmts.push(env.DB.prepare('DELETE FROM days WHERE day = ?').bind(day));
    } else {
      const s = JSON.stringify(val);
      if (s.length > MAX_DAY_JSON) return reply({ success: false, error: 'Day ' + day + ' is too large' }, 413);
      stmts.push(env.DB.prepare('INSERT INTO days (day, json) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET json = excluded.json').bind(day, s));
    }
  }
  if (!stmts.length) return reply({ success: true, version: await getVersion(env) });
  const ver = String(Date.now());
  stmts.push(setVersion(env, ver));
  await env.DB.batch(stmts);                                                 // one round trip for everything
  ctx.waitUntil(maybeCleanup(env).catch(() => {}));
  return reply({ success: true, version: ver });
}

// Retention: once a day (triggered by the first save of the day) delete days older than 6 months and their photos
async function maybeCleanup(env) {
  const today = new Date().toISOString().slice(0, 10);
  const last = await env.DB.prepare("SELECT value FROM meta WHERE key = 'cleanup'").first('value');
  if (last === today) return;
  await env.DB.prepare("INSERT INTO meta (key, value) VALUES ('cleanup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(today).run();

  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - RETENTION_MONTHS);
  const cutoff = d.toISOString().slice(0, 10);
  const { results } = await env.DB.prepare('SELECT day, json FROM days WHERE day < ?').bind(cutoff).all();
  if (!results.length) return;

  const ids = [];
  for (const r of results) {
    try {
      const o = JSON.parse(r.json);
      (o.rows || []).forEach(x => (x.photos || []).forEach(id => { if (typeof id === 'string') ids.push(id); }));
    } catch (e) { /* ignore a broken day */ }
  }
  for (let i = 0; i < ids.length; i += 500) await env.PHOTOS.delete(ids.slice(i, i + 500));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM days WHERE day < ?').bind(cutoff),
    setVersion(env, String(Date.now()))
  ]);
}

export async function onRequestPost(ctx) {
  try {
    const req = JSON.parse(await ctx.request.text());
    if (req.action === 'getData') return await getData(ctx.env, req.since);
    if (req.action === 'saveData') return await saveData(ctx.env, ctx, req.data);
    return reply({ success: false, error: 'Unknown action' }, 400);
  } catch (err) {
    return reply({ success: false, error: String((err && err.message) || err) }, 500);
  }
}
