// Sauvegardes par code court. Base D1 liée sous le nom DB, table saves(code, data, t).
// Le code sert de clé : qui le connaît peut reprendre et écraser la partie.
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // sans 0/O ni 1/I/L
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const tidy = c => { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 8 && [...c].every(x => ABC.includes(x)) ? c : null; };
function fresh() { let c = ''; while (c.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 248 && c.length < 8) c += ABC[b % 31]; return c; }

export async function onRequestGet({ request, env }) {
  const code = tidy(new URL(request.url).searchParams.get('code'));
  if (!code) return json({ error: 'code' }, 400);
  const row = await env.DB.prepare('SELECT data, t FROM saves WHERE code = ?').bind(code).first();
  return row ? json({ code, data: row.data, t: row.t }) : json({ error: 'inconnu' }, 404);
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'origine' }, 403);
  const text = await request.text();
  if (text.length > 30000) return json({ error: 'taille' }, 413);
  let body, save;
  try { body = JSON.parse(text); save = JSON.parse(body.data); } catch (e) { return json({ error: 'format' }, 400); }
  const floors = save && (save.floors || [save.grid]); // une grille par étage ; les anciennes parties n'en ont qu'une
  if (!Array.isArray(floors) || !floors.length || floors.length > 3 || floors.some(g => !Array.isArray(g) || g.length !== 36)) return json({ error: 'format' }, 400);
  const t = Date.now(), old = tidy(body.code);
  if (old && body.base !== undefined) { // enregistrement automatique : refusé si un autre appareil a enregistré depuis base
    const r = await env.DB.prepare('UPDATE saves SET data = ?, t = ? WHERE code = ? AND t = ?').bind(body.data, t, old, Number(body.base) || 0).run();
    if (r.meta.changes) return json({ code: old, t });
    const row = await env.DB.prepare('SELECT data, t FROM saves WHERE code = ?').bind(old).first();
    if (row) return json({ error: 'conflit', code: old, data: row.data, t: row.t }, 409);
  } else if (old) {
    const r = await env.DB.prepare('UPDATE saves SET data = ?, t = ? WHERE code = ?').bind(body.data, t, old).run();
    if (r.meta.changes) return json({ code: old, t });
  }
  for (let i = 0; i < 4; i++) {
    const code = fresh(), r = await env.DB.prepare('INSERT OR IGNORE INTO saves (code, data, t) VALUES (?, ?, ?)').bind(code, body.data, t).run();
    if (r.meta.changes) return json({ code, t });
  }
  return json({ error: 'réessaie' }, 503);
}
