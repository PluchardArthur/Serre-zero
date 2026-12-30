// Pixel art dessiné par le code. Chaque image a deux calques :
// a = matière (assombrie par la nuit), e = pixels lumineux (jamais assombris, ils alimentent le halo).
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Spr {
  // cpu : pour les grandes textures peintes pixel par pixel, bien plus rapide ; bake() en fait ensuite des images ordinaires
  constructor(w, h, cpu) { this.w = w; this.h = h; this.A = mk(w, h); this.E = mk(w, h); const o = cpu ? { willReadFrequently: true } : undefined; this.a = this.A.getContext('2d', o); this.e = this.E.getContext('2d', o); }
  static bake(c) { const d = mk(c.width, c.height); d.getContext('2d').drawImage(c, 0, 0); return d; }
  // tilt < 1 : l'image est vue de plus haut, les hauteurs se tassent vers le pied sans perdre de détail
  low(y, h) { return this.tilt ? [Math.round(OY - (OY - y) * this.tilt), Math.max(1, Math.round(h * this.tilt))] : [Math.round(y), h]; }
  p(x, y, c, w = 1, h = 1) { x = Math.round(x); [y, h] = this.low(y, h); this.a.fillStyle = c; this.a.fillRect(x, y, w, h); this.e.clearRect(x, y, w, h); }
  g(x, y, c, w = 1, h = 1) { x = Math.round(x); [y, h] = this.low(y, h); for (const k of [this.a, this.e]) { k.fillStyle = c; k.fillRect(x, y, w, h); } }
}

const PW = 30, PH = 40, OX = 15, OY = 37; // le pied de la plante est en (OX, OY)
// courbe de tige : rend la liste des points de la base vers la pointe
function curve(x0, y0, x1, y1, bend) {
  const n = Math.max(2, Math.ceil(Math.abs(y1 - y0) + Math.abs(x1 - x0))), r = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; r.push([u * u * x0 + 2 * u * t * (x0 + (x1 - x0) * bend) + t * t * x1, u * u * y0 + 2 * u * t * (y0 + (y1 - y0) * .75) + t * t * y1, t]); }
  return r;
}
function blob(s, cx, cy, rx, ry, dark, mid, light) {
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const d = (x * x) / ((rx + .3) ** 2) + (y * y) / ((ry + .3) ** 2);
    if (d <= 1) { const l = -x / (rx + 1) * .5 - y / (ry + 1); s.p(cx + x, cy + y, l > .45 ? light : l > -.35 ? mid : dark); }
  }
}

const DRAW = [
  // Lumiherbe : touffe de brins à perles
  (s, g, w, ripe) => {
    const B = [[-7, 9, .1], [6, 10, .1], [-4, 14, .2], [4, 13, .3], [-1, 17, .5], [2, 15, .2], [-9, 5, .2], [9, 6, .2]];
    B.slice(0, 3 + Math.round(g * 5)).forEach(([dx, h, b], i) => {
      const H = 3 + h * g, X = dx * (.4 + .6 * g) + w * (H / 12);
      const c = curve(OX + dx * .2, OY, OX + X, OY - H, b);
      for (const [x, y, t] of c) s.p(x, y, t < .35 ? '#0e5560' : t < .75 ? '#1fa3a8' : '#6fe9e4');
      const [x, y] = c[c.length - 1];
      s.g(x, y, '#3df5ff');
      if (ripe) { s.g(x - 1, y - 1, '#3df5ff', 3, 1); s.g(x, y - 2, '#e8ffff', 1, 2); s.g(x, y, '#19b9d6'); }
    });
  },
  // Champi-néon : trois chapeaux en cloche
  (s, g, w, ripe) => {
    const cap = (cx, base, H, R) => {
      const top = base - H, tx = Math.round(cx + w * H / 16);
      for (let y = 0; y <= H; y++) { const x = cx + (tx - cx) * y / H, k = H > 7 ? 1 : 0; s.p(x - k, base - y, '#7a5a86', 1 + k * 2); s.p(x - k, base - y, '#d9b7dc'); }
      const h = Math.max(2, Math.round(R * .85));
      for (let y = 0; y <= h; y++) {
        const r = Math.round(R * Math.sqrt(1 - (y / (h + .6)) ** 2));
        for (let x = -r; x <= r; x++) {
          const l = -x / (R + 1) + y / h * .6;
          const c = l > .75 ? '#ffb3dc' : l > 0 ? '#ff3fa4' : l > -.5 ? '#c81f84' : '#7d1263';
          ((ripe && l > .1 && l < .75) || y === 0) ? s.g(tx + x, top - y, c) : s.p(tx + x, top - y, c);
        }
      }
      for (let x = -R + 1; x < R; x += 2) s.g(tx + x, top + 1, '#ff8fd0');
      if (R > 3) { s.g(tx - 2, top - h + 2, '#fff0fa', 2, 1); s.g(tx + 2, top - 1, '#ffd3ec', 2, 2); s.g(tx - R + 2, top - 1, '#ffd3ec'); }
    };
    if (g > .55) cap(OX + 8, OY, Math.round(5 * g), Math.round(3.4 * g));
    cap(OX, OY - 1, Math.round(3 + 13 * g), Math.round(2 + 6 * g));
    if (g > .3) cap(OX - 7, OY + 1, Math.round(1 + 6 * g), Math.round(1 + 3.2 * g));
  },
  // Fougère fibre : frondes arquées, points de données au bout
  (s, g, w, ripe) => {
    const F = [[-12, 12], [12, 11], [-8, 19], [8, 18], [0, 23]];
    F.slice(0, 2 + Math.round(g * 3)).forEach(([dx, h], n) => {
      const c = curve(OX, OY, OX + dx * g + w, OY - 2 - h * g, .15);
      c.forEach(([x, y, t], i) => {
        s.p(x, y, t < .5 ? '#1f5a1d' : '#3f8f2a');
        if (i % 2 === 0 && t > .25) {
          const L = Math.max(1, Math.round((1 - t) * 4 * g + 1));
          for (let k = 1; k <= L; k++) {
            const col = k === L ? '#9dff4a' : '#4fae33';
            for (const sd of [-1, 1]) (k === L && (ripe || (i + n * 2) % 6 === 0)) ? s.g(x + sd * k, y + k * .5, col) : s.p(x + sd * k, y + k * .5, col);
          }
        }
      });
      const [x, y] = c[c.length - 1]; s.g(x, y, '#e9ffc4'); if (ripe) s.g(x, y - 1, '#9dff4a', 1, 1);
    });
  },
  // Cactus Tesla : colonne à nervures électriques
  (s, g, w, ripe) => {
    const col = (cx, base, H, r) => {
      for (let y = 0; y < H; y++) {
        const R = y > H - 2 ? r - 1 : r;
        for (let x = -R; x <= R; x++) s.p(cx + x, base - y, x < -R * .3 ? '#5fc7a0' : x < R * .5 ? '#2c8a74' : '#15504e');
        if (y % 3 === 1 && y < H - 1) { s.g(cx, base - y, '#ffd23f'); if (r > 2) s.g(cx + (y % 2 ? -2 : 2), base - y, ripe ? '#ffd23f' : '#c78a1e'); }
      }
      s.g(cx, base - H, '#fff4b8');
    };
    const H = Math.round(4 + 18 * g);
    if (g > .45) { const a = Math.round(7 * g); s.p(OX + 3, OY - 7, '#2c8a74', 5, 2); col(OX + 8, OY - 7, a, 1); }
    if (g > .7) { s.p(OX - 7, OY - 10, '#5fc7a0', 5, 2); col(OX - 7, OY - 10, Math.round(6 * g), 1); }
    col(OX, OY, H, Math.round(1.5 + 2 * g));
    if (ripe) { const t = OY - H; s.g(OX - 2, t - 2, '#ffd23f'); s.g(OX + 2, t - 2, '#ffd23f'); s.g(OX, t - 4, '#fff4b8', 1, 3); s.g(OX - 1, t - 1, '#ffd23f', 3, 1); }
  },
  // Lotus plasma : couronnes de pétales autour d'un coeur
  (s, g, w, ripe) => {
    s.p(OX - Math.round(10 * g) - 1, OY, '#1c5a63', Math.round(20 * g) + 3, 2); s.p(OX - Math.round(8 * g), OY - 1, '#2f8a86', Math.round(16 * g) + 1);
    const cy = OY - 2, petal = (ang, len, wd, d, m, l) => {
      const dx = Math.cos(ang), dy = Math.sin(ang);
      for (let i = 0; i <= len; i++) {
        const t = i / len, r = wd * Math.sin(Math.PI * Math.min(1, t * .85 + .12));
        for (let k = -r; k <= r; k += .5) { const x = OX + dx * i - dy * k * .9 + w * i / 20, y = cy - dy * i - dx * k * .6; (t > .8 && ripe) ? s.g(x, y, l) : s.p(x, y, t > .8 ? l : k < 0 ? m : d); }
      }
    };
    const L = 3 + 11 * g, W = .8 + 1.9 * g;
    for (const a of [.12, .88]) petal(Math.PI * a, L, W, '#2c1c7a', '#4b34b8', '#a892ff');
    for (const a of [.27, .73]) petal(Math.PI * a, L * 1.1, W, '#3a249a', '#6a4be0', '#c9baff');
    if (g > .3) { petal(Math.PI * .5, L * 1.2, W, '#4a30b8', '#7d5cf5', '#e0d6ff'); for (const a of [.38, .62]) petal(Math.PI * a, L * .8, W * .9, '#5a3cd0', '#9a7bff', '#efe9ff'); }
    const c = Math.round(1 + 2 * g); for (let y = 0; y <= c; y++) s.g(OX - c + y, cy - y, y > c / 2 ? '#ffffff' : '#ff9df0', (c - y) * 2 + 1);
    if (ripe) { s.g(OX, cy - 8, '#ffd9fb', 1, 3); s.g(OX - 3, cy - 6, '#ff9df0'); s.g(OX + 3, cy - 6, '#ff9df0'); }
  },
  // Arbre-étoile : tronc noueux, houppier de braises
  (s, g, w, ripe) => {
    const H = Math.round(5 + 14 * g), r = rng(7);
    for (let y = 0; y <= H; y++) { const k = y < 2 ? 2 : g > .5 && y < H * .6 ? 1 : 0, x = OX + Math.sin(y * .45) * g; s.p(x - k, OY - y, '#4a2536', k * 2 + 1); s.p(x - k, OY - y, '#a55f50'); }
    const T = OY - H, R = Math.round(2 + 6 * g), W = Math.round(w * .7);
    if (g > .35) { blob(s, OX - R + W, T + 1, Math.round(R * .75), Math.round(R * .6), '#4d1a3c', '#a13450', '#e8694e'); blob(s, OX + R + W, T + 2, Math.round(R * .7), Math.round(R * .55), '#4d1a3c', '#8a2a4a', '#d45a4a'); }
    blob(s, OX + W, T - Math.round(R * .5), R, Math.round(R * .85), '#5c1e40', '#b83c50', '#ff8a4a');
    for (let i = 0; i < 4 + 16 * g; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()), x = OX + W + Math.cos(a) * d * R * 1.5, y = T - 1 + Math.sin(a) * d * R * .8;
      if (ripe && i % 4 === 0) { s.g(x - 1, y, '#ff8a4a', 3); s.g(x, y - 1, '#ff8a4a', 1, 3); s.g(x, y, '#fffbe0'); } else s.g(x, y, i % 2 ? '#ffc46b' : '#ff8a4a');
    }
    if (ripe) { const y = T - R - 3; s.g(OX + W, y - 2, '#ffe9b0', 1, 5); s.g(OX + W - 2, y, '#ffe9b0', 5); s.g(OX + W, y, '#ffffff'); }
  },
];
// Hybrides : la silhouette d'un parent, repeinte avec une nouvelle rampe de couleurs, plus un détail propre.
function repaint(s, ramp) {
  const R4 = ramp.map(rgb);
  for (const k of [s.a, s.e]) {
    const d = k.getImageData(0, 0, s.w, s.h), p = d.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const l = (p[i] * .35 + p[i + 1] * .45 + p[i + 2] * .2) / 255, t = Math.min(2.99, Math.pow(l, .9) * 3), n = t | 0, f = t - n; for (let c = 0; c < 3; c++) p[i + c] = R4[n][c] + (R4[n + 1][c] - R4[n][c]) * f; }
    k.putImageData(d, 0, 0);
  }
}
const hybrid = (body, ramp, extra) => (s, g, w, ripe) => { DRAW[body](s, g, w, ripe); repaint(s, ramp); extra(s, g, Math.round(w * g), ripe); };
DRAW.push(
  hybrid(1, ['#06323a', '#12a08c', '#4dffc8', '#eafff8'], (s, g, w, ripe) => { for (const [x, h] of [[-11, 7], [-3, 5], [4, 6], [11, 8]]) { const y = Math.round(h * g); for (let i = 0; i < y; i++) s.p(OX + x * g, OY - i, '#1fa3a8'); if (ripe) s.g(OX + x, OY - y, '#c8fff0'); } }),
  hybrid(0, ['#5a3208', '#c8871a', '#ffe04d', '#fffbe0'], (s, g, w, ripe) => { if (ripe) for (let x = -10; x <= 10; x++) { const y = OY - 21 - Math.round(Math.sin(x * .5) * 2); s.g(OX + x + w, y, x % 3 ? '#ff8fd8' : '#9dffe0'); } }),
  hybrid(1, ['#3a1206', '#b8500f', '#ff9b1e', '#fff2c4'], (s, g, w) => { for (let y = 3; y < 13 * g; y += 3) { s.g(OX - 2, OY - y, '#ffd23f', 5, 1); s.p(OX - 3, OY - y + 1, '#8a4a12'); s.p(OX + 3, OY - y - 1, '#8a4a12'); } }),
  hybrid(2, ['#0a1f4a', '#1f5fc4', '#4d9bff', '#e2f0ff'], (s, g, w, ripe) => { for (const [x, y] of [[-10, 9], [9, 8], [-6, 17], [7, 16], [0, 23]]) { const X = OX + x * g + w * .5, Y = OY - y * g; if (g > .4) { s.p(X - 1, Y - 1, '#123a7a', 3, 3); s.g(X, Y, ripe ? '#ffffff' : '#4d9bff'); } } }),
  hybrid(4, ['#2c3a52', '#7f98b4', '#dbeeff', '#ffffff'], (s, g, w, ripe) => { if (ripe) for (let i = 0; i < 7; i++) s.g(OX - 6 + i * 2 + w, OY - 14 + (i % 2) * 2, i % 2 ? '#ffc4ea' : '#c4f4ff'); }),
  hybrid(4, ['#32063f', '#9a1fb8', '#e85bff', '#ffe6ff'], (s, g, w, ripe) => { if (g > .5) for (const x of [-6, 5]) { s.g(OX + x + w, OY - 19, '#ffe04d', 1, 2); s.g(OX + x + 1 + w, OY - 17, '#ffe04d', 1, 2); s.g(OX + x + w, OY - 15, ripe ? '#ffffff' : '#ffe04d', 1, 2); } }),
  hybrid(5, ['#06302a', '#128a68', '#39e0a8', '#eafff4'], (s, g, w, ripe) => { for (const x of [-11, -8, -5, 5, 8, 11]) { const L = Math.round((9 + (x * x) % 5) * g), Y = OY - Math.round(19 * g); for (let i = 0; i < L; i++) (ripe && i % 3 === 0) ? s.g(OX + x * g + w * .6, Y + i, '#b8ffe2') : s.p(OX + x * g + w * .6, Y + i, i % 2 ? '#1fae84' : '#128a68'); if (ripe) s.g(OX + x + w * .6, Y + L, '#ffffff'); } }),
  hybrid(5, ['#3a0620', '#c01f52', '#ff4d7e', '#fff0c4'], (s, g, w, ripe) => { if (g > .5) for (let a = 0; a < 6.28; a += .16) { const x = Math.cos(a) * 13 * g, y = Math.sin(a) * 4 * g; if (Math.sin(a) > -.3) s.g(OX + x + w * .6, OY - 23 * g + y, ripe ? '#ffd76a' : '#a8452f'); } }),
);
DRAW.push(
  // Bambou-pixel : trois cannes à noeuds lumineux
  (s, g, w, ripe) => { for (const [x, h, n] of [[-6, 20, 1], [5, 24, 2], [0, 29, 0]]) { const H = Math.round(4 + h * g - (g < .5 ? 2 : 0)); for (let y = 0; y < H; y++) { const X = OX + x * (.5 + .5 * g) + w * (y / 26); s.p(X - 1, OY - y, '#1c6b3f', 3); s.p(X - 1, OY - y, '#63c463'); if (y % 6 === 5) { s.p(X - 1, OY - y, '#0f4530', 3); (ripe || y > H - 8) && s.g(X - 1, OY - y, '#7dff8a', 3); } } const X = OX + x * (.5 + .5 * g) + w, Y = OY - H; for (const [a, b, l] of [[1, 2, 4], [-1, 5, 4], [1, 9, 3]]) if (H > b + 5) for (let q = 1; q <= l; q++) q === l && ripe ? s.g(X + a * (q + 1), Y + b + q * .6, '#d8ffc4') : s.p(X + a * (q + 1), Y + b + q * .6, q < 3 ? '#3f9d4c' : '#8fe07a'); } },
  // Sakura holo : tronc penché, nuage de fleurs
  (s, g, w, ripe) => {
    const H = Math.round(4 + 12 * g), r = rng(3); for (let y = 0; y <= H; y++) { const x = OX - 3 * g + Math.sin(y * .28) * 3 * g; s.p(x - (y < 3 ? 1 : 0), OY - y, '#4a2a3e', y < 3 ? 3 : 2); s.p(x, OY - y, '#8a5a6a'); }
    const T = OY - H, R0 = 2 + 5 * g; blob(s, OX - R0 + w, T + 1, Math.round(R0 * .8), Math.round(R0 * .6), '#8a2f62', '#d9609c', '#ff9ccc'); blob(s, OX + R0 + w, T, Math.round(R0 * .9), Math.round(R0 * .65), '#8a2f62', '#e070a8', '#ffb0dc'); blob(s, OX + w, T - Math.round(R0 * .7), Math.round(R0), Math.round(R0 * .75), '#a83c76', '#f088bc', '#ffd0ea');
    for (let i = 0; i < 5 + 16 * g; i++) { const a = r() * 6.28, d = Math.sqrt(r()), x = OX + w + Math.cos(a) * d * R0 * 1.7, y = T - 2 + Math.sin(a) * d * R0; s.g(x, y, i % 3 ? '#ffb0dc' : '#ffffff'); if (ripe && i % 5 === 0) { s.g(x - 1, y, '#ffb0dc', 3); s.g(x, y - 1, '#ffb0dc', 1, 3); s.g(x, y, '#fffbe0'); } }
  },
  // Courge-lanterne : fruit côtelé qui luit de l'intérieur
  (s, g, w, ripe) => {
    for (const c of [curve(OX + 1, OY, OX + 10 * g + 1, OY - 6 * g - 1, .2), curve(OX - 1, OY, OX - 9 * g - 1, OY - 4 * g - 1, .2)]) for (const [x, y, t] of c) { s.p(x, y, '#3a7a3a'); if (t > .8) s.p(x - 1, y - 1, '#6fc45a', 3, 2); }
    const q = Math.round(2 + 7 * g), h = Math.round(1.6 + 5 * g), cy = OY - h - 1; blob(s, OX, cy, q, h, '#7a3208', '#d9701c', '#ffb340');
    for (const f of [-.62, 0, .62]) for (let y = -h + 1; y < h; y++) { const x = OX + f * q * Math.sqrt(1 - (y / (h + .5)) ** 2); (ripe || f === 0 || y % 2) ? s.g(x, cy + y, ripe ? '#fff0b0' : '#ffb340') : s.p(x, cy + y, '#8a3c0a'); }
    if (ripe) { s.g(OX - 4, cy - 1, '#ffffff', 2, 2); s.g(OX + 3, cy - 1, '#ffffff', 2, 2); }
    s.p(OX, cy - h - 3, '#4f8a3a', 2, 3); s.p(OX + 1, cy - h - 4, '#6fc45a', 2, 1);
  },
  // Corail-synthé : branches qui se divisent
  (s, g, w, ripe) => {
    const br = (x, y, a, l, d) => { for (let i = 0; i < l; i++) { x += Math.cos(a) * .95; y -= Math.sin(a) * .95; const o = w * (OY - y) / 26; s.p(x + o, y, d > 1 ? '#8a2038' : '#d9404c', d > 1 ? 2 : 1, d > 2 ? 2 : 1); s.p(x + o, y, d > 1 ? '#ff6464' : '#ff9a8a'); } if (d) { const n = l * .74; br(x, y, a + .5, n, d - 1); br(x, y, a - .45, n, d - 1); } else { const o = w * (OY - y) / 26; s.g(x + o, y, ripe ? '#ffffff' : '#ffb0a0'); if (ripe) { s.g(x + o - 1, y + 1, '#ff6464', 3, 1); s.g(x + o, y - 1, '#ffd0c4'); } } };
    br(OX, OY + 1, 1.62, 2 + 7 * g, g > .75 ? 3 : g > .35 ? 2 : 1);
  },
  // Espèces nées des nouvelles graines
  hybrid(14, ['#0a3a44', '#2aa0a0', '#a8fff0', '#ffffff'], (s, g, w, ripe) => { if (g > .5) for (const x of [-9, 9]) { s.p(OX + x + w * .6, OY - 22 * g, '#7a5a3a', 1, 4); s.g(OX + x - 1 + w * .6, OY - 22 * g + 4, ripe ? '#ffe04d' : '#c79a3a', 3, 3); s.g(OX + x + w * .6, OY - 22 * g + 8, '#ff8fd0'); } }),
  hybrid(15, ['#1c0a3f', '#5a2fb0', '#b06bff', '#f0e0ff'], (s, g, w, ripe) => { if (ripe) for (const [x, y] of [[-12, 20], [11, 24], [2, 30], [-6, 27]]) { s.g(OX + x, OY - y, '#ffffff'); s.g(OX + x - 1, OY - y, '#8fb4ff'); s.g(OX + x + 1, OY - y, '#8fb4ff'); } }),
  hybrid(16, ['#1c4a3c', '#6fb09a', '#d8ffe0', '#ffffff'], (s, g, w, ripe) => { const h = Math.round(1.6 + 5 * g), c = OY - h - 1; if (g > .4) { s.p(OX - 4, c - 1, '#0a2a24', 2, 3); s.p(OX + 3, c - 1, '#0a2a24', 2, 3); s.p(OX - 1, c + 3, '#0a2a24', 3, 1); } if (ripe) for (const x of [-8, 8]) for (let i = 0; i < 5; i++) s.g(OX + x + Math.sin(i) * 1.5, OY - 14 - i, '#a8ffd8'); }),
  hybrid(17, ['#4a0410', '#c0101c', '#ff3b3b', '#ffe0d0'], (s, g, w, ripe) => { if (ripe) { s.g(OX - 14, OY - 13, '#ff3b3b', 29, 1); s.g(OX - 9, OY - 13, '#ffffff', 19, 1); } }),
  hybrid(5, ['#0a3a2c', '#22a070', '#8affc1', '#ffffff'], (s, g, w, ripe) => { s.p(OX - 8, OY, '#5a4a7a', 17, 2); s.p(OX - 8, OY, '#a08fd0', 17, 1); if (g > .6) for (const [x, y] of [[-11, 15], [11, 19], [0, 31]]) { s.g(OX + x, OY - y, '#ff8fd0', 2, 2); s.g(OX + x, OY - y, '#ffffff'); } }),
  hybrid(4, ['#6a3a08', '#e0a020', '#fff0a0', '#ffffff'], (s, g, w, ripe) => { const c = ['#ff5a78', '#ffb340', '#7dff8a', '#4db8ff', '#c98cff']; if (g > .4) c.forEach((q, i) => { for (let a = .35; a < 2.8; a += .09) (ripe || i % 2) && s.g(OX + Math.cos(a) * (10 + i) * g + w, OY - 12 * g - Math.sin(a) * (9 + i) * g, q); }); }),
);
const STAGES = 7, SWAY = [-1.5, -.7, 0, .7, 1.5];
function plantSpr(k, st, w, tilt) { const s = new Spr(PW, PH); s.tilt = tilt; DRAW[k](s, st === STAGES - 1 ? 1 : .12 + .8 * st / (STAGES - 1), w, st === STAGES - 1); return s; }
const SPR = PLANTS.map((_, k) => Array.from({ length: STAGES }, (_, st) => SWAY.map(w => plantSpr(k, st, w, .7))));
// Variantes rares : même plante, autre matière. Fabriquées à la demande.
const VSPR = {}, VRAMP = [['#3a2406', '#b8791a', '#ffd84a', '#fffbe0'], null, ['#07030f', '#24103f', '#7a2cff', '#ffffff']];
const hue = h => { const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (1 - .62 * Math.max(0, Math.min(k, 4 - k, 1)))); }; return [f(5), f(3), f(1)]; };
function varSpr(k, st, sw, q, tilt = .7) {
  const id = [k, st, sw, q, tilt].join(); if (VSPR[id]) return VSPR[id]; const s = plantSpr(k, st, SWAY[sw], tilt);
  if (q !== 2) repaint(s, VRAMP[q - 1]); else for (const c of [s.a, s.e]) { const d = c.getImageData(0, 0, s.w, s.h), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const n = i / 4, l = Math.min(1.25, .35 + (p[i] + p[i + 1] + p[i + 2]) / 480), h = hue((((n / s.w | 0) * .045 + (n % s.w) * .03 + sw * .12) % 1)); for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, h[j] * l); } c.putImageData(d, 0, 0); }
  return VSPR[id] = s;
}
// Décorations 9x10, une lettre par couleur ; les majuscules brillent dans le noir.
const DPAL = { r: '#c8283c', w: '#f2ece0', k: '#20242e', y: '#d9a020', Y: '#ffd84a', R: '#ff4a5a', b: '#2f6fae', B: '#7fe0ff', o: '#d96a28', O: '#ffb04a', g: '#3f9a52', p: '#e88aa8', P: '#ff7ad0', n: '#7a4a30', G: '#8dff9a', s: '#8ea4b4' };
const DECO = ['..w...w..|.wpw.wpw.|.wwwwwww.|ywkwwwkw.|wwwwpwww.|w.wwwww..|w.rrYrr..|wwwwwwww.|.wwwwwwww|.www.www.', '...kkk...|....s....|..rRRRr..|.rRYYYRr.|.RRYYYRR.|.RRYYYRR.|.rRYYYRr.|..rRRRr..|...kkk...|....Y....', '.........|...rrr...|..rrrrr..|.rrwwwrr.|.rwkwkwr.|rrwwwwwrr|rrwkkkwrr|rrryyyrrr|.rrrrrrr.|..rrrrr..', 'kkkkkkkkk|k...k...k|....b....|...BBB...|..BwBwB..|..BBBBB..|....k....|....w....|...www...|...wrw...', '.........|..BBBBB..|.B.....B.|B..OO...B|B.OOOOO.B|B..OO...B|Bb.....bB|BbbbbbbbB|.BgbbgbB.|..BBBBB..', '.kkkkkkk.|.kPPPPPk.|.kkkkkkk.|.kBBBBBk.|.kBYBBBk.|.kBBGBBk.|.kkkkkkk.|kkRkkYkkk|.kbbbbbk.|.kbbbbbk.', '..w...w..|...w...w.|..w...w..|.......k.|.wOOoOkw.|rrYwOkOrr|rrrrrrrrr|.rwrwrwr.|..rrrrr..|...rrr...', 'rrrrrrrrr|kRRRRRRRk|..r...r..|.rrrrrrr.|..r.r.r..|..r...r..|..r...r..|..r...r..|..r...r..|.kkk.kkk.'];
function drawDeco(a, e, i, x, y, z = 1) { DECO[i].split('|').forEach((l, r) => [...l].forEach((ch, c) => { if (ch === '.') return; a.fillStyle = DPAL[ch]; a.fillRect(x + c * z, y + r * z, z, z); if (e) { if (ch < 'a') { e.fillStyle = DPAL[ch]; e.fillRect(x + c * z, y + r * z, z, z); } else e.clearRect(x + c * z, y + r * z, z, z); } })); }
const stageOf = g => g >= 1 ? STAGES - 1 : Math.min(STAGES - 2, Math.floor(g * (STAGES - 1)));

const DRONE = [0, 1].map(f => {
  const s = new Spr(15, 9);
  s.p(3, 3, '#8fb3c4', 9, 3); s.p(3, 3, '#e4f6ff', 9); s.p(4, 6, '#48667c', 7); s.p(1, 2, '#48667c', 2); s.p(12, 2, '#48667c', 2);
  if (f) { s.p(0, 1, '#bfe4f2', 4); s.p(11, 1, '#bfe4f2', 4); } else { s.p(1, 1, '#7fa6b8', 2); s.p(12, 1, '#7fa6b8', 2); }
  s.g(4, 3, '#ffffff', 7); s.g(6, 5, '#3df5ff', 3); s.g(7, 7, '#ff3fa4');
  return s;
});

// Halo de lumière prédessiné par couleur
const LIGHTS = {};
function lightSpr(col) {
  if (LIGHTS[col]) return LIGHTS[col];
  const c = mk(128, 128), k = c.getContext('2d'), g = k.createRadialGradient(64, 64, 0, 64, 64, 64), [r, v, b] = rgb(col);
  for (const [o, a] of [[0, 1], [.12, .8], [.3, .42], [.55, .15], [.8, .035], [1, 0]]) g.addColorStop(o, `rgba(${r},${v},${b},${a})`);
  k.fillStyle = g; k.fillRect(0, 0, 128, 128);
  return LIGHTS[col] = c;
}

// Chiffres 3x5 pour les gains flottants
const GLYPH = Object.fromEntries(Object.entries({ '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001011001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', ',': '000000000010100', k: '100101110101101', M: '101111111101101', d: '001001111101111', B: '110101110101110', n: '000110101101101', T: '111010010010010', Q: '111101101111001', a: '000011101101011', i: '010000010010010', x: '000101010101000' }));
function pixText(k, str, x, y, col) {
  k.fillStyle = col;
  for (const ch of str) { const g = GLYPH[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') k.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); x += ch === ' ' ? 2 : 4; }
}

// Icônes 8x8, une ligne = un octet
const ICONS = { pause: '0066666666666600', combo: 'c0c8147ad1160303', cadeau: '663cffe77e66667e', capsule: '3c7effff81bd7e3c', bobine: '3c4299a1a59a4438', terrasse: 'ff9999ffff9999ff', engrais: '10183c7e7e7e3c00', nutri: '183c7e183c7e1818', reflet: '185a3cffff3c5a18', prisme: '18182424424281ff', drone: 'c3c3187e7e182442', rotor: 'c3e73c18183ce7c3', main: '1818185a7e7e3c3c', batterie: '3c7e427e427e427e', luciole: '4224187edb183c18', seve: '081c3e7f77633e1c', racine: '18183c5a9999a581', eclair: '0c18307e0c183020', mutation: 'c3663c183c66c366', memoire: '5aff42dbdb42ff5a', halo: '3c4299a5a599423c', arrache: 'c3e77e3c3c7ee7c3', son: '08186c6d6d6c1808', muet: '0818686a646a1808', disque: 'febbbb81bda5bdff', croix: '183c7edb18183c66', livre: '7e81bda5bd81bd7e', pollen: '185a3ce7e73c5a18', note: '0f0909090929f060', plein: 'e7818100008181e7', surcharge: '1c38707e0e1c3860' };
const icon = n => { let r = ''; for (let y = 0; y < 8; y++) { const b = parseInt(ICONS[n].substr(y * 2, 2), 16); for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) r += `M${x} ${y}h1v1h-1z`; } return `<svg viewBox="0 0 8 8" aria-hidden="true"><path d="${r}"/></svg>`; };
