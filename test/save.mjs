// Vérifie la sauvegarde par code avec une base en mémoire : node test/save.mjs
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert';
import { onRequestGet as get, onRequestPost as post } from '../functions/api/save.js';
const q = new DatabaseSync(':memory:'); q.exec('CREATE TABLE saves (code TEXT PRIMARY KEY, data TEXT NOT NULL, t INTEGER NOT NULL)');
const DB = { prepare: s => ({ bind: (...a) => ({ first: async () => q.prepare(s).get(...a) || null, run: async () => ({ meta: { changes: Number(q.prepare(s).run(...a).changes) } }) }) }) };
const U = 'https://x.test/api/save', P = (b, o = 'https://x.test') => post({ env: { DB }, request: new Request(U, { method: 'POST', headers: { origin: o }, body: typeof b === 'string' ? b : JSON.stringify(b) }) });
const G = c => get({ env: { DB }, request: new Request(U + '?code=' + encodeURIComponent(c)) });
const data = JSON.stringify({ grid: Array(36).fill(null), lm: 5 }), d2 = data.replace('5', '9');
const a = await (await P({ data })).json(); assert.match(a.code, /^[2-9A-HJKMNP-Z]{8}$/);
const b = await (await P({ data: d2, code: a.code })).json(); assert.equal(b.code, a.code);
assert.equal((await (await G(a.code.slice(0, 4).toLowerCase() + '-' + a.code.slice(4))).json()).data, d2);
assert.equal((await G('22222222')).status, 404); assert.equal((await G("' OR 1=1")).status, 400);
assert.equal((await P('zut')).status, 400); assert.equal((await P({ data: '{}' })).status, 400); assert.equal((await P({ data: 'x'.repeat(39999) })).status, 413);
assert.equal((await P({ data }, 'https://autre.test')).status, 403); assert.notEqual((await (await P({ data, code: '22222222' })).json()).code, '22222222');
const G36 = Array(36).fill(null); assert.equal((await P({ data: JSON.stringify({ floors: [G36, G36, G36] }) })).status, 200); assert.equal((await P({ data: JSON.stringify({ floors: [G36, []] }) })).status, 400);
// automatique : base périmée refusée, et on rend la partie du serveur
const s1 = await (await P({ data })).json(), s2 = await P({ data: d2, code: s1.code, base: s1.t }); assert.equal(s2.status, 200); const t2 = (await s2.json()).t;
await new Promise(r => setTimeout(r, 3));
const s3 = await P({ data, code: s1.code, base: s1.t - 1 }); assert.equal(s3.status, 409); const k = await s3.json(); assert.equal(k.data, d2); assert.equal(k.t, t2);
console.log('sauvegarde par code : ok');
