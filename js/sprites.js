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
/* ---------- Deuxième vague ---------- */
// tige courbe ; rend la position de la pointe
function stalk(s, x0, dx, H, w, d, l, wide) { let t; for (const [x, y] of curve(OX + x0, OY, OX + x0 + dx + w * H / 24, OY - H, .15)) { s.p(x, y, d, wide ? 2 : 1, 2); if (wide) s.p(x, y, l); t = [x, y]; } if (!wide) s.p(t[0], t[1], l); return t; }
function leaf(s, x, y, dir, len, d, l, up = .5) { for (let q = 0; q <= len; q++) { const h = q > len * .25 && q < len * .75 ? 2 : 1; s.p(x + dir * q, y - q * up + (q * q) * .06, d, 1, h); s.p(x + dir * q, y - q * up + (q * q) * .06, l); } }
// fleur vue de face : n pétales de longueur r, couleurs du bord vers le coeur
function bloom(s, x, y, n, r, wd, cols, ripe, turn = 0, flat = 1) {
  for (let i = 0; i < n; i++) { const a = turn + i / n * 6.283, dx = Math.cos(a), dy = Math.sin(a); for (let q = r; q >= 0; q -= .6) { const t = q / r, W = wd * Math.sin(Math.PI * Math.min(1, t * .8 + .18)); for (let k = -W; k <= W; k += .6) { const X = x + dx * q - dy * k, Y = y + (dy * q + dx * k) * flat, c = cols[t > .72 ? 2 : k < 0 ? 1 : 0]; ripe && t > .72 ? s.g(X, Y, c) : s.p(X, Y, c); } } }
}
const spark = (s, x, y, c) => { s.g(x - 1, y, c, 3); s.g(x, y - 1, c, 1, 3); s.g(x, y, '#ffffff'); };
DRAW.push(
  // Trèfle-puce : trois folioles carrées à pistes, une puce au centre
  (s, g, w, ripe) => { for (const [x, h, n] of [[-8, 9, 2], [8, 11, 1], [0, 17, 0]]) { if (g < .25 && n) continue; const [X, Y] = stalk(s, x * .3, x * .7 * g, 3 + h * g, w, '#1c6b46', '#3fae6e'), r = Math.max(1, Math.round((n ? 2 : 3) * g)); for (const [a, b] of [[-r - 1, 0], [r + 1, 0], [0, -r - 1]]) { s.p(X + a - r + 1, Y + b - r, '#12804a', r * 2 - 1, r * 2 + 1); s.p(X + a - r + 1, Y + b - r, '#2fd07a', r * 2 - 1, 1); s.p(X + a, Y + b, '#8dffba', 1, r); } s.g(X - 1, Y - 1, ripe ? '#ffffff' : '#5dff9d', 2, 2); if (ripe) { s.g(X - r * 2 - 1, Y, '#5dff9d', 1, 2); s.g(X + r * 2 + 1, Y, '#5dff9d', 1, 2); s.g(X, Y - r * 2 - 2, '#5dff9d'); } } },
  // Iris d'encre : feuilles en lame, pétales dressés et retombants
  (s, g, w, ripe) => { for (const [x, h] of [[-7, 15], [6, 17], [-3, 20], [9, 10]]) stalk(s, x * .25, x * g, 3 + h * g, w * .6, '#1c4a5a', '#3f9aa0', g > .5); const [X, Y] = stalk(s, 0, 1, 4 + 19 * g, w, '#1f6a5a', '#4dc0a0'); if (g < .3) return; const r = Math.round(2 + 4 * g); for (const d of [-1, 1]) for (let q = 0; q <= r + 1; q++) { const y = Y + q * q * .22; s.p(X + d * q, y - 1, '#2a2f9a', 1, 3); s.p(X + d * q, y - 1, '#4d57e0'); (q > r - 1) && s.g(X + d * q, y + 1, '#9fa8ff'); } for (const d of [-1, 0, 1]) for (let q = 0; q <= r + 2; q++) { s.p(X + d * (1 + q * .45), Y - q, d ? '#4d57e0' : '#8a94ff', 2); if (q > r) s.g(X + d * (1 + q * .45), Y - q, '#c4caff'); } s.g(X, Y, ripe ? '#ffffff' : '#ffd23f', 1, 3); if (ripe) for (const d of [-3, 3]) s.g(X + d, Y + 1, '#ffd23f'); },
  // Mimosa-bulle : rameaux chargés de boules
  (s, g, w, ripe) => { const r = rng(5); for (const [x, h] of [[-9, 14], [9, 15], [-4, 21], [5, 22], [0, 26]]) { if (g < .3 && h < 20) continue; const [X, Y] = stalk(s, 0, x * g, 3 + h * g, w, '#5a5a2a', '#8a9a4a'); for (let i = 0; i < 1 + 5 * g; i++) { const a = X + (r() - .5) * 8 * g, b = Y + (r() - .3) * 9 * g, R = r() > .45 && g > .4 ? 1 : 0; s.p(a - R, b - R, '#c79a1e', R * 2 + 1, R * 2 + 1); s.p(a - R, b - R, '#ffe97a', R + 1, R + 1); if (ripe || i === 0) s.g(a, b - R, i % 2 ? '#fff6c4' : '#ffe97a'); } } },
  // Pivoine-vapeur : grosse fleur ronde et basse
  (s, g, w, ripe) => { leaf(s, OX, OY - 2, -1, Math.round(11 * g) + 1, '#14503c', '#3f9a6a'); leaf(s, OX, OY - 2, 1, Math.round(11 * g) + 1, '#14503c', '#3f9a6a'); leaf(s, OX, OY - 6 * g, 1, Math.round(9 * g), '#14503c', '#3f9a6a', .8); const [X, Y] = stalk(s, 0, 0, 3 + 11 * g, w, '#1f6a4a', '#4fb07a', 1), R = Math.round(1 + 8 * g); blob(s, X, Y - Math.round(R * .3), R, Math.round(R * .85), '#8a1f4f', '#e0508a', '#ff9cc0'); if (g > .4) { for (const q of [.85, .55]) for (let a = 0; a < 6.28; a += .14) if (Math.sin(a * 5) > -.55) s.p(X + Math.cos(a) * R * q, Y - R * .3 + Math.sin(a) * R * .8 * q, a > 3.14 ? '#ffc4da' : '#b8306a'); blob(s, X, Y - Math.round(R * .35), 2, 1, '#ff7fae', '#ffd0e2', '#ffffff'); s.g(X - 1, Y - Math.round(R * .35), '#fff0c4', 3); } if (ripe) for (const x of [-5, 0, 5]) for (let i = 0; i < 6; i++) s.g(X + x + Math.sin(i * .9 + x) * 1.6, Y - R - 4 - i - (x ? 0 : 3), i % 2 ? '#ffd9e6' : '#ff9cc0'); },
  // Tournesol-radar : disque à balayage
  (s, g, w, ripe) => { const [X, Y] = stalk(s, 0, 0, 4 + 20 * g, w, '#2f6a1f', '#7ab83f', 1); leaf(s, OX, OY - 7 * g, -1, Math.round(8 * g), '#2f6a1f', '#7ab83f', .7); leaf(s, OX + 1, OY - 11 * g, 1, Math.round(8 * g), '#2f6a1f', '#7ab83f', .7); const r = 2 + 7 * g; bloom(s, X, Y, 12, r, 1.1, ['#b86a08', '#f0a010', '#ffd84a'], ripe); const c = Math.max(1, Math.round(r * .5)); blob(s, X, Y, c, c, '#0f2a1c', '#12402a', '#1c5a3a'); for (let i = 0; i <= c; i++) s.g(X + i * .7, Y - i * .7, '#8dff9a'); if (ripe) { for (let a = 0; a < 6.28; a += .5) s.g(X + Math.cos(a) * c, Y + Math.sin(a) * c, '#3dff7a'); s.g(X - 2, Y + 1, '#ffffff'); } },
  // Glycine-câble : potence de bois, grappes de câbles lumineux
  (s, g, w, ripe) => { const H = Math.round(6 + 21 * g); for (let y = 0; y < H; y++) { const x = OX - 6 * g + Math.sin(y * .35) * 1.6 * g; s.p(x, OY - y, '#4a3550', g > .5 ? 3 : 2); s.p(x, OY - y, '#8a6a86'); } const T = OY - H, L = Math.round(12 * g); for (let x = -Math.round(8 * g); x <= L; x++) { const y = T + Math.sin(x * .5) * .8; s.p(OX + x, y, '#4a3550', 1, 2); s.p(OX + x, y - 1, x % 3 ? '#4f9a5a' : '#8fe07a'); } for (const [x, n] of [[-11, 8], [-1, 13], [4, 10], [8, 15], [12, 9]]) { const l = Math.round(n * g); for (let i = 0; i < l; i++) { const X = OX + x * g + w * i / 12, W = Math.max(0, Math.round(1.4 * (1 - i / l))); s.p(X - W, T + 2 + i, i % 3 === 2 ? '#d9c4ff' : i % 2 ? '#8a5ae0' : '#5f34b0', W * 2 + 1); if (i % 3 === 0 && (ripe || i > l - 4)) s.g(X, T + 2 + i, '#b48cff'); } if (l) s.g(OX + x * g + w * l / 12, T + 2 + l, ripe ? '#ffffff' : '#b48cff'); } },
  // Dahlia-turbine : pales en spirale autour d'un moyeu
  (s, g, w, ripe) => { const [X, Y] = stalk(s, 0, 0, 4 + 17 * g, w, '#4a3a4a', '#9a8a9a', 1); leaf(s, OX, OY - 4 * g, -1, Math.round(8 * g), '#1f5a4a', '#4fa07a'); leaf(s, OX + 1, OY - 4 * g, 1, Math.round(8 * g), '#1f5a4a', '#4fa07a'); const R = 2 + 8.5 * g; for (let b = 0; b < 7; b++) for (let q = 0; q < R; q += .4) for (let k = 0; k < 1 + q * .32; k += .5) { const a = b * .8976 + q * .13 + k / (q + 1.2), t = q / R, c = k < .5 ? '#ffb09a' : t > .6 ? '#ff5a4d' : k > q * .25 ? '#7a1420' : '#c42a30'; ripe && k < .5 && t > .4 ? s.g(X + Math.cos(a) * q, Y + Math.sin(a) * q, '#ffd0b8') : s.p(X + Math.cos(a) * q, Y + Math.sin(a) * q, c); } s.p(X - 1, Y - 1, '#e8e8f0', 3, 3); s.g(X, Y, '#ffd23f'); if (ripe) for (let a = .3; a < 6.3; a += .9) s.g(X + Math.cos(a) * (R + 2), Y + Math.sin(a) * (R + 2), '#ff8a6a'); },
  // Méduse-ballon : cloche qui flotte au bout d'un fil
  (s, g, w, ripe) => { const H = 5 + 20 * g, X = OX + w * 1.2, Y = OY - H, R = Math.round(2 + 7 * g), h = Math.round(R * .9); stalk(s, 0, w * .4, H, w, '#2a5a7a', '#5fa8d0'); s.p(OX - 3, OY, '#3a6a8a', 7, 2); for (const x of [-.75, -.4, .4, .75]) for (let i = 0; i < 9 * g; i++) { const a = X + x * R + Math.sin(i * .8 + x * 5) * 1.3; i % 3 === 2 ? s.g(a, Y + 1 + i, ripe ? '#ff9df0' : '#7fd8ff') : s.p(a, Y + 1 + i, '#4a9ac8'); } for (let y = 0; y <= h; y++) { const r = Math.round(R * Math.sqrt(1 - (y / (h + .5)) ** 2)); for (let x = -r; x <= r; x++) { const e = Math.abs(x) >= r - 1 || y === h; s.p(X + x, Y - y, e ? '#7fd8ff' : -x / R + y / h > .7 ? '#c4f0ff' : (x + y) % 4 ? '#246a9a' : '#2f80b4'); if (e && (ripe || y === h)) s.g(X + x, Y - y, '#7fd8ff'); } } for (let x = -R; x <= R; x += 2) s.g(X + x, Y + 1, '#e2faff'); blob(s, X, Y - Math.round(h * .4), Math.max(1, R >> 2), 1, '#ff7ad0', '#ffb0e4', '#ffffff'); s.g(X - 1, Y - Math.round(h * .4), '#ff9df0', 3); },
  // Érable-braise : étages de feuillage anguleux, feuilles qui tombent
  (s, g, w, ripe) => { const H = Math.round(5 + 22 * g); for (let y = 0; y < H; y++) { const x = OX + Math.sin(y * .3) * g; s.p(x - (y < 3 ? 1 : 0), OY - y, '#3a1c1c', y < 3 ? 4 : 2); s.p(x, OY - y, '#8a4a38'); } const r = rng(11); for (const [y0, W, x0] of [[.42, 8, -5], [.55, 9, 5], [.76, 9, -2], [1, 6, 0]]) { const y = OY - H * y0, R = W * g + 1; for (let b = 0; b < 4 * g + 1; b++) { const q = R * (1 - b / (4 * g + 1.6)); for (let x = -q; x <= q; x++) { const j = (Math.round(x + b) % 3 === 0) ? 1 : 0, c = b > 2 * g + .5 ? '#ff9a4a' : x < 0 ? '#e0481c' : '#9a2414'; s.p(OX + x0 * g + x + w * y0, y - b + j, c); } } for (let i = 0; i < 4 * g; i++) s.g(OX + x0 * g + (r() - .5) * R * 1.8 + w * y0, y - r() * 3 * g, ripe ? '#ffe08a' : '#ff6b2e'); } if (ripe) for (const [x, y] of [[-11, 4], [9, 7], [12, 2], [-7, 9]]) { s.g(OX + x, OY - y, '#ff8a3a', 2, 1); s.g(OX + x, OY - y - 1, '#ffd08a'); } },
  // Ginkgo d'or : feuilles en éventail
  (s, g, w, ripe) => { const H = Math.round(4 + 13 * g); for (let y = 0; y < H; y++) { s.p(OX - 1, OY - y, '#4a3a22', 2 + (y < 2)); s.p(OX - 1, OY - y, '#9a7a4a'); } const fan = (x, y, a, r) => { for (const [X, Y] of curve(OX, OY - H + 1, x, y, .3)) s.p(X, Y, '#7a5f38'); for (let q = 0; q <= r; q += .6) for (let t = -.85; t <= .85; t += .7 / (q + 1)) { const c = Math.abs(t) < .09 && q > r * .5 ? null : q > r - 1 ? '#ffee9a' : (Math.round(t * 9) & 1) ? '#c4941e' : '#f0c030'; if (c) q > r - 1 && ripe ? s.g(x + Math.cos(a + t) * q, y - Math.sin(a + t) * q, c) : s.p(x + Math.cos(a + t) * q, y - Math.sin(a + t) * q, c); } s.g(x, y, '#fff6c4'); }; const T = OY - H, r = 1 + 6.5 * g; if (g > .35) { fan(OX - 7 * g + w, T + 2, 2.7, r); fan(OX + 7 * g + w, T + 1, .45, r); } if (g > .6) { fan(OX - 5 * g + w, T - 6 * g, 2.1, r * .9); fan(OX + 5 * g + w, T - 7 * g, 1.05, r * .9); } fan(OX + w, T - 9 * g, 1.57, r * .95); },
  // Edelweiss-givre : étoiles blanches et cristaux
  (s, g, w, ripe) => { for (const [x, h] of [[-12, 6], [12, 8], [-4, 5], [5, 4]]) for (let y = 0; y < h * g; y++) { s.p(OX + x * g, OY - y, '#5a9ac4', y < h * g * .6 ? 2 : 1); s.g(OX + x * g, OY - y, y > h * g - 2 ? '#ffffff' : '#9fdcff'); } for (const [x, h, r, t] of [[-8, 9, 4.5, .3], [8, 12, 4.5, .1], [0, 20, 6.5, -.26]]) { if (g < .3 && x) continue; const [X, Y] = stalk(s, x * .3, x * .7 * g, 2 + h * g, w, '#4a7a78', '#9ac8bc'); bloom(s, X, Y, 6, 1 + r * g, 1.2, ['#8fa8c4', '#dfeaf4', '#ffffff'], ripe, t); s.p(X - 1, Y - 1, '#e0c04a', 3, 2); s.g(X, Y - 1, '#fff0a0'); } if (ripe) for (const [x, y] of [[-12, 20], [11, 25], [-6, 28]]) spark(s, OX + x, OY - y, '#9fdcff'); },
  // Papyrus-code : ombelles de fils, un et zéro au bout
  (s, g, w, ripe) => { [[-8, 18, 5], [8, 21, 5], [0, 25, 7], [-3, 11, 4]].forEach(([x, h, r], n) => { if (g < .3 && n !== 2) return; const [X, Y] = stalk(s, x * .3, x * .7 * g, 3 + h * g, w, '#2f6a24', '#7ac24a', g > .6 && r > 4), R = r * g + 1; for (let i = 0; i <= 8; i++) { const a = -.35 + i / 8 * 3.84; for (let q = 1; q <= R; q++) { const X1 = X + Math.cos(a) * q * 1.15, Y1 = Y - Math.sin(a) * q * .85 + q * q * .03; q > R - 1 ? s.g(X1, Y1, i % 2 ? '#e8ffb0' : '#8dff5a', 1, ripe && i % 2 ? 2 : 1) : s.p(X1, Y1, i % 2 ? '#5fa83a' : '#8fd45a'); } } s.g(X, Y, '#e8ffb0'); }); },
  // Anémone-pulsar : bras souples autour d'un coeur qui bat
  (s, g, w, ripe) => { blob(s, OX, OY - 2, Math.round(2 + 4 * g), 2, '#5a1450', '#a8348a', '#e060c0'); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; const c = curve(OX + u * 4 * g, OY - 3, OX + u * 13 * g + w * 1.2, OY - 4 - (17 - Math.abs(u) * 9) * g, .1 + (i % 2) * .3); c.forEach(([x, y, t], n) => { s.p(x, y, t < .4 ? '#8a2474' : '#d94cb4', t < .5 && g > .5 ? 2 : 1); if (t > .5 && n % 3 === 0) s.g(x, y, '#ff9fe4'); }); const [x, y] = c[c.length - 1]; s.g(x - 1, y - 1, '#ff6fd8', 2, 2); s.g(x, y - 1, '#ffffff'); } if (g > .4) { const y = OY - 10 * g; blob(s, OX + w * .5, y, 2, 2, '#ff6fd8', '#ffb0ea', '#ffffff'); s.g(OX - 1 + w * .5, y - 1, '#ffffff', 2, 2); if (ripe) for (const R of [5, 8]) for (let a = 0; a < 6.28; a += 1.8 / R) s.g(OX + w * .5 + Math.cos(a) * R, y + Math.sin(a) * R * .8, R > 5 ? '#c44aa0' : '#ff9fe4'); } },
  // Tulipe-réacteur : coupe d'où sort une flamme
  (s, g, w, ripe) => { for (const d of [-1, 1]) for (const [x, y, t] of curve(OX, OY, OX + d * 9 * g + w * .5, OY - 14 * g, -.2)) { s.p(x - 1, y, '#1c5a5a', t > .85 ? 1 : 3); s.p(x - 1, y, '#4fb0a0'); } const [X, Y] = stalk(s, 0, 0, 4 + 13 * g, w, '#3a4a5a', '#8aa0b0', 1), R = Math.round(1 + 5.5 * g), H = Math.round(2 + 9 * g); if (ripe) for (let i = 0; i < 9; i++) { const W = Math.round((1 - i / 9) * 3 + Math.sin(i * 1.7)); s.g(X - W, Y - H + 1 - i, i > 5 ? '#ff8f3a' : i > 2 ? '#ffd84a' : '#ffffff', W * 2 + 1); } for (let y = 0; y <= H; y++) { const r = Math.round(R * Math.sqrt(Math.min(1, (y + 1) / (H * .45)))); for (let x = -r; x <= r; x++) { const f = Math.abs(x) / (R + .1), tip = y > H - 3 && (Math.abs(x) + y) % 4 > 1; if (tip) continue; const c = x < -r * .4 ? '#ffb04a' : x < r * .35 ? '#f06a1c' : '#a83410'; f < .22 && y > 1 ? s.g(X + x, Y - y, y > H * .5 ? '#fff0b8' : '#ffc23f') : s.p(X + x, Y - y, c); } } s.p(X - R + 1, Y - 1, '#5a6a7a', R * 2 - 1, 2); s.g(X - R + 2, Y - 1, '#7fe9ff', R * 2 - 3); },
  // Aloès-prisme : rosette de feuilles à facettes
  (s, g, w, ripe) => { const cols = ['#ff7ad0', '#ffb340', '#fff05a', '#7dff8a', '#4dd8ff', '#8a8aff', '#d98aff']; [[-13, 8], [13, 9], [-10, 15], [10, 16], [-5, 21], [5, 20], [0, 25]].forEach(([dx, h], i) => { const c = curve(OX, OY, OX + dx * g + w, OY - 2 - h * g, .35); for (const [x, y, t] of c) { const W = Math.max(0, Math.round((1 - t) * 2.6 * g + .3)); s.p(x - W, y, '#0f6a66', W * 2 + 1); s.p(x - W, y, '#7dffe4', Math.max(1, W)); if (W > 1) s.p(x + W, y, '#0a4048'); } const [x, y] = c[c.length - 1]; if (g > .4) { s.g(x, y - 1, cols[i], 1, 2); if (ripe) { s.g(x - 1, y - 3, cols[i], 3, 2); s.g(x, y - 3, '#ffffff'); } } }); },
  // Rose noire de Ginza : pétales sombres bordés de néon
  (s, g, w, ripe) => { const [X, Y] = stalk(s, 0, 1, 5 + 18 * g, w, '#14382c', '#2f7a58', 1); for (let y = 4; y < 16 * g; y += 4) s.p(OX + (y % 8 ? -1 : 2), OY - y, '#7ab89a'); leaf(s, OX, OY - 6 * g, -1, Math.round(8 * g), '#14382c', '#2f7a58', .7); leaf(s, OX + 1, OY - 9 * g, 1, Math.round(8 * g), '#14382c', '#2f7a58', .7); const R = Math.round(1 + 6.5 * g); blob(s, X, Y, R, Math.round(R * .9), '#14060f', '#2c0c1c', '#4a142c'); for (let a = 0; a < 6.28 * 2.6; a += .1) { const q = R * (1 - a / 17), k = Math.floor(a / 1.35) % 2; (k || ripe) ? s.g(X + Math.cos(a) * q, Y + Math.sin(a) * q * .88, a > 10 ? '#ffb0c0' : ripe ? '#ff2f5f' : '#c41c44') : s.p(X + Math.cos(a) * q, Y + Math.sin(a) * q * .88, '#6a1430'); } if (ripe) { s.g(X, Y, '#ffffff'); for (const [x, y] of [[-9, 3], [9, 6]]) s.g(X + x, Y + y, '#ff5a7f', 2, 1); } },
  // Passiflore-horloge : cadran à douze heures sur une liane
  (s, g, w, ripe) => { for (const [d, h] of [[-1, 15], [1, 19]]) curve(OX, OY, OX + d * 10 * g, OY - h * g, -.3).forEach(([x, y], i) => { s.p(x + Math.sin(i * .6), y, '#2f7a4a'); if (i % 5 === 3) s.p(x + d, y - 1, '#6fd08a', 2, 2); }); const X = OX + w, Y = OY - 3 - 14 * g, R = 2 + 8 * g; stalk(s, 0, 0, 12 * g, w, '#2f7a4a', '#6fd08a'); bloom(s, X, Y, 10, R, 1.5, ['#6a4aa0', '#a884e0', '#e4d4ff'], false, .3); const c = Math.round(R * .62); for (let y = -c; y <= c; y++) for (let x = -c; x <= c; x++) { const d = Math.hypot(x, y); if (d <= c + .3) s.p(X + x, Y + y, d > c - 1 ? '#3a1f6a' : '#f4ecff'); } if (g > .45) { for (let i = 0; i < 12; i++) s.g(X + Math.round(Math.cos(i * .5236) * (c - 1)), Y + Math.round(Math.sin(i * .5236) * (c - 1)), i % 3 ? '#a06aff' : '#ff4fa8'); for (let i = 0; i < c - 1; i++) s.p(X, Y - i, '#2a1450'); for (let i = 0; i < c - 2; i++) s.p(X + i, Y + i * .4, '#2a1450'); s.g(X, Y, '#ffd23f'); } if (ripe) for (let i = 0; i < 12; i++) s.g(X + Math.cos(i * .5236) * (R + 2), Y + Math.sin(i * .5236) * (R + 2), '#c9a2ff'); },
  // Lys-satellite : parabole et anneau d'orbite
  (s, g, w, ripe) => { const [X, Y] = stalk(s, 0, 1, 4 + 15 * g, w, '#4a5a78', '#a8bcd8', 1); for (const d of [-1, 1]) for (let i = 1; i <= 7 * g; i++) { s.p(OX + d * i + (d > 0 ? 1 : 0), OY - 5 * g - (i & 1), i % 3 ? '#2a4a9a' : '#7f9ae0', 1, 3); } const R = Math.round(2 + 7 * g); for (let q = 0; q <= R; q++) for (let x = -q; x <= q; x++) { const y = Y - q * .9 + Math.abs(x) * .25; s.p(X + x, y, q > R - 1 ? '#ffffff' : x < -q * .3 ? '#d4ecff' : x < q * .4 ? '#8fb4d8' : '#4a6a98'); if (q > R - 1 && ripe) s.g(X + x, y, '#c4f0ff'); } for (let i = 0; i < R * .9; i++) s.p(X, Y - R * .7 - i, '#e8eef8'); s.g(X - 1, Y - R * 1.6 - 1, ripe ? '#ff4f6a' : '#9fe8ff', 2, 2); if (g > .6) for (let a = 0; a < 6.28; a += .11) { const x = Math.cos(a) * 14 * g, y = Math.sin(a) * 4 * g; if (Math.sin(a) > -.2 || Math.abs(x) > R + 1) (ripe || Math.round(a * 9) % 3) && s.g(X + x, Y - R * .4 + y + x * .16, '#5fc8ff'); } if (ripe) { s.p(X + 11, Y + 2, '#e8eef8', 3, 2); s.g(X + 12, Y + 2, '#ffd23f'); } },
  // Magnolia-cathédrale : branches en candélabre, une coupe à chaque bout
  (s, g, w, ripe) => { const H = Math.round(4 + 8 * g); for (let y = 0; y < H; y++) { s.p(OX - 1, OY - y, '#3f3040', 3); s.p(OX - 1, OY - y, '#8a7488'); } for (const [x, h] of [[-12, 17], [12, 17], [-7, 22], [7, 22], [0, 27]]) { if (g < .35 && x) continue; const Y0 = OY - H + 2, X1 = OX + x * g, Y1 = OY - h * g - 2; for (let i = 0; i <= Math.abs(X1 - OX); i++) { const a = i / Math.max(1, Math.abs(X1 - OX)); s.p(OX + Math.sign(x) * i, Y0 - Math.pow(a, 3) * 5, '#6a5468'); } for (let y = Y1; y < Y0 - (x ? 4 : 0); y++) s.p(X1, y, '#6a5468'); const X = X1 + w * .6, r = Math.round(1 + 2 * g); for (let y = 0; y <= r * 2; y++) { const W = y < 2 ? y + 0 : y > r * 2 - 1 ? r - 1 : r; for (let q = -W; q <= W; q++) { if (y >= r * 2 - 1 && q === 0) continue; const c = q < 0 ? '#ffffff' : q ? '#d98ab4' : '#ffd0e6'; ripe && y > r ? s.g(X + q, Y1 - y, q < 0 ? '#ffffff' : '#ffc0de') : s.p(X + q, Y1 - y, c); } } s.g(X, Y1 - r * 2, ripe ? '#fff0a0' : '#ffd0e6'); } if (ripe) for (let a = .25; a < 2.95; a += .13) s.g(OX + Math.cos(a) * 14, OY - 20 - Math.sin(a) * 13, Math.round(a * 8) % 2 ? '#ffe3f4' : '#ff9fd0'); },
  // Arbre-monde Zéro : racines, houppier immense et un zéro de lumière
  (s, g, w, ripe) => { const H = Math.round(5 + 13 * g); for (const x of [-9, -5, 5, 9]) for (const [a, b] of curve(OX, OY - 5 * g, OX + x * g, OY + 1, .7)) s.p(a, b, '#2f4a5a'); for (let y = 0; y < H; y++) { const k = Math.round((y < 3 ? 3 : 2) * g); s.p(OX - k, OY - y, '#1f3444', k * 2 + 1); s.p(OX - k, OY - y, '#6a9aac'); if (y % 3 === 0) s.g(OX, OY - y, '#4dd8e8'); } const T = OY - H, R = 2 + 6 * g; for (const [x, y, q] of [[-8, 1, .75], [8, 0, .75], [-5, -7, .8], [5, -8, .8], [0, -3, 1]]) blob(s, OX + x * g + w * .7, T + y * g, Math.round(R * q), Math.round(R * q * .75), '#0f4a5a', '#2a9aa8', '#7fe8e4'); const r = rng(21); for (let i = 0; i < 6 + 18 * g; i++) { const a = r() * 6.28, d = Math.sqrt(r()); s.g(OX + Math.cos(a) * d * 13 * g + w * .7, T - 4 * g + Math.sin(a) * d * 9 * g, i % 3 ? '#aef7ff' : '#ffffff'); } if (g > .55) { const y = T - 4 * g; for (let a = 0; a < 6.28; a += .12) { const X = OX + Math.cos(a) * 4 + w * .7, Y = y + Math.sin(a) * 6.5; s.g(X, Y, ripe ? '#ffffff' : '#7fe8ff', 2, 1); } if (ripe) for (let i = -3; i <= 3; i++) s.g(OX + i * .7 + w * .7, y - i * 1.2, '#ffd23f'); } },
);
// Deuxième génération : le corps d'un parent, l'autre parent plus petit derrière, chacun avec sa rampe, puis un détail propre.
const fuse = (a, ra, b, rb, k, extra) => (s, g, w, ripe) => {
  if (g > .3) { DRAW[b](s, g * k, w, ripe); repaint(s, rb); }
  const t = new Spr(s.w, s.h); t.tilt = s.tilt; DRAW[a](t, g, w, ripe); repaint(t, ra);
  for (const [c, o] of [[s.a, t.A], [s.e, t.E]]) { if (c === s.e) { c.globalCompositeOperation = 'destination-out'; c.drawImage(t.A, 0, 0); c.globalCompositeOperation = 'source-over'; } c.drawImage(o, 0, 0); }
  extra(s, g, Math.round(w * g), ripe);
};
const ring = (s, x, y, rx, ry, c, n = .12, from = 0, to = 6.28) => { for (let a = from; a < to; a += n) s.g(x + Math.cos(a) * rx, y + Math.sin(a) * ry, typeof c === 'string' ? c : c[Math.round(a / n) % c.length]); };
DRAW.push(
  fuse(0, ['#0a3a3a', '#1fa07a', '#7dffb8', '#f0fff4'], 1, ['#1c0a3a', '#6a3fc0', '#b48cff', '#f0e4ff'], .55, (s, g, w, ripe) => { if (g > .5) for (let x = -12; x <= 12; x++) { const y = OY - 27 * g + Math.sin(x * .45) * 2.5; for (let i = 0; i < (ripe ? 5 : 2); i++) s.g(OX + x + w, y + i, ['#e8fff0', '#7dffb8', '#4dd8c8', '#8a7aff', '#b46aff'][i]); } }),
  fuse(1, ['#2a3410', '#7a9a2a', '#d9e07a', '#fffbe0'], 14, ['#3a2410', '#8a5a2a', '#d9a04a', '#ffe9b0'], .8, (s, g, w, ripe) => { if (g < .5) return; const y = OY - 27 * g; s.p(OX - 10, y - 5, '#8a3a24', 21, 2); s.p(OX - 10, y - 5, '#d9704a', 21, 1); blob(s, OX + w, y + 2, 4, 4, '#8a5a14', '#d9a03a', '#ffe08a'); s.g(OX - 1 + w, y + 1, '#fff6c4', 3, 2); if (ripe) { ring(s, OX + w, y + 2, 7, 6, '#ffd98a'); ring(s, OX + w, y + 2, 10, 8, ['#ffd98a', '#c78a3a'], .2); } }),
  fuse(14, ['#4a3a08', '#b88a14', '#fff04d', '#fffde0'], 0, ['#4a2408', '#c86a14', '#ffb03a', '#fff0c4'], .8, (s, g, w, ripe) => { if (g < .5) return; const X = OX + w + 8, Y = OY - 29 * g; blob(s, X, Y, 3, 3, '#ff9a1e', '#ffd23f', '#fffbe0'); s.g(X - 2, Y - 1, '#fff6b0', 4, 3); if (ripe) for (let i = 0; i < 8; i++) s.g(X + Math.cos(i * .785) * 6, Y + Math.sin(i * .785) * 6, '#ffe04d', 1, i % 2 ? 1 : 2); }),
  fuse(16, ['#3a1404', '#b84a0a', '#ff8a1e', '#ffe9b0'], 1, ['#062a24', '#1f8a6a', '#8affc4', '#ffffff'], .75, (s, g, w, ripe) => { const h = Math.round(1.6 + 5 * g), y = OY - h - 1, R = Math.round(4 + 7 * g); for (const d of [-3, 0, 3]) { for (let x = -R; x <= R; x++) { const Y = y + d + Math.sqrt(1 - (x / (R + .5)) ** 2) * 2.5; s.p(OX + x, Y, x < 0 ? '#ffc48a' : '#a85a24'); if (ripe && x % 3 === 0) s.g(OX + x, Y, '#ffe9b0'); } } if (ripe) for (const d of [-1, 1]) for (let i = 0; i < 6; i++) s.g(OX + d * (12 + (i & 1)), y - 4 + i * 1.6, '#7fe9ff', 1, 2); }),
  fuse(2, ['#2a2408', '#6a7a24', '#b8c45a', '#fff0c4'], 14, ['#2a1a10', '#7a5030', '#c08a50', '#ffe0b0'], .7, (s, g, w, ripe) => { if (g > .4) for (const [x, y] of [[-11, 11], [11, 10], [-6, 19], [7, 18], [0, 26]]) { const X = OX + x * g + w * .6, Y = OY - y * g; s.p(X, Y - 3, '#6a5030', 1, 2); s.p(X - 1, Y - 1, '#c88a3a', 3, 4); s.g(X - 1, Y, ripe ? '#ffd88a' : '#d9983a', 3, 2); s.g(X, Y, '#ffffff', 1, 2); } }),
  fuse(15, ['#0a0628', '#2f2a8a', '#6a5cff', '#d9d4ff'], 2, ['#04201c', '#0f5a4a', '#2fa07a', '#a8ffd8'], .9, (s, g, w, ripe) => { if (g > .5) { for (const x of [-10, -6, 7, 11]) for (let i = 0; i < 9 * g; i++) s.p(OX + x + Math.sin(i) * .7 + w * .5, OY - 15 * g + i, i % 3 ? '#1f7a5a' : '#5fd0a0', i % 3 === 1 ? 2 : 1); const X = OX + 9, Y = OY - 28; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.4 && Math.hypot(x - 2, y + 1) > 3) s.g(X + x, Y + y, '#fff6d4'); } if (ripe) for (const [x, y] of [[-11, 27], [-3, 31], [-8, 20]]) spark(s, OX + x, OY - y, '#8f84ff'); }),
  fuse(4, ['#0a1c5a', '#1f6ad0', '#5ab4ff', '#f0faff'], 14, ['#1c1c4a', '#4a4aa0', '#8f8fe0', '#e4e4ff'], .5, (s, g, w, ripe) => { if (g < .45) return; const Y = OY - 27 * g; for (const [x, r] of [[-5, 4], [5, 4], [0, 5]]) blob(s, OX + x, Y - (r > 4 ? 2 : 0), r, r > 4 ? 3 : 2, '#2c3458', '#55608c', '#a4b0d8'); s.g(OX - 1, Y + 3, '#ffe04d', 2, 2); s.g(OX - 2, Y + 5, '#ffe04d', 2, 2); if (ripe) { s.g(OX - 1, Y + 7, '#ffffff', 2, 3); for (const x of [-7, 7]) s.g(OX + x, Y + 4, '#8fd0ff', 1, 4); } }),
  fuse(17, ['#0f4a40', '#5ab8a0', '#c8ffe8', '#ffffff'], 16, ['#4a0a1c', '#c02a4a', '#ff6a7a', '#ffe0d8'], .7, (s, g, w, ripe) => { if (g > .45) for (const [x, y, r] of [[-9, 24, 2], [9, 20, 2], [1, 29, 3]]) { const X = OX + x * g + w, Y = OY - y * g; blob(s, X, Y, r, r, '#a8e8d8', '#e0fff4', '#ffffff'); for (let q = -r; q <= r; q += 2) s.p(X + q, Y + r + 1, '#c8ffe8', 1, 2); s.p(X - 1, Y - 1, '#0a2a24', 1, 2); s.p(X + 1, Y - 1, '#0a2a24', 1, 2); if (ripe) s.g(X - r, Y - r + 1, '#eafff8', 1, r + 2); } }),
  fuse(4, ['#1c0428', '#5a1470', '#b03ac0', '#ffe0a8'], 15, ['#0c0618', '#2c1a4a', '#5a3a8a', '#c0a0ff'], .75, (s, g, w, ripe) => { if (g < .4) return; const Y = OY - 25 * g; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d < 4.6) s.p(OX + x + w, Y + y, '#0a0410'); else if (d < 5.7) s.g(OX + x + w, Y + y, x + y < -4 ? '#ffffff' : '#ff9a3d'); } if (ripe) { ring(s, OX + w, Y, 8, 8, ['#ff9a3d', '#7a2c14', '#ffc46a'], .16); s.g(OX - 4 + w, Y - 4, '#ffffff', 2, 2); } }),
  fuse(5, ['#1c2a4a', '#5a7ab0', '#c4dcff', '#ffffff'], 4, ['#0a3a34', '#2aa08a', '#8affe0', '#ffffff'], .7, (s, g, w, ripe) => { for (const [x, l] of [[-12, 12], [-8, 15], [-4, 9], [5, 10], [9, 15], [12, 11]]) { const X = OX + x * g + w * .6, Y = OY - 20 * g, L = Math.round(l * g); for (let i = 0; i < L; i++) s.p(X, Y + i, i % 2 ? '#7a9ac8' : '#a8c4e8'); if (g > .5) { s.p(X - 1, Y + L, '#8fb0d8', 3, 4); s.p(X - 1, Y + L, '#ffffff', 1, 3); s.g(X, Y + L + 1, ripe ? '#ffffff' : '#c4dcff', 1, 2); } } }),
  fuse(14, ['#062a4a', '#1480b0', '#4de0ff', '#f0ffff'], 5, ['#06302a', '#128a68', '#39e0a8', '#eafff4'], .55, (s, g, w, ripe) => { if (g < .45) return; for (let i = 0; i < 20; i++) { const t = i / 20, W = Math.round((1 - t) * 2.4); s.g(OX + 9 - i, OY - 29 * g - 1 + i * .32 - W / 2, t < .15 ? '#ffffff' : t < .45 ? '#8ff0ff' : '#2f9ad0', 1, ripe ? W + 1 : 1); } s.g(OX + 8, OY - 29 * g - 3, '#ffffff', 4, 4); if (ripe) spark(s, OX + 11, OY - 29 * g - 5, '#8ff0ff'); }),
  fuse(5, ['#4a0a34', '#c03a8a', '#ff9ad0', '#fff4e0'], 5, ['#0a3a2c', '#22a070', '#8affc1', '#ffffff'], .7, (s, g, w, ripe) => { s.p(OX - 9, OY - 1, '#3a5a9a', 19, 3); s.p(OX - 9, OY - 1, '#8fb4ff', 19, 1); s.p(OX - 8, OY + 2, '#24407a', 17, 1); const Y = OY - 23 * g; if (ripe) for (let i = 0; i < 12; i++) for (let q = 11; q < (i % 3 ? 13 : 15); q++) s.g(OX + w + Math.cos(i * .5236) * q, Y + Math.sin(i * .5236) * q * .8, i % 3 ? '#ff9ad0' : '#fff0a0'); if (g > .5) ring(s, OX + w, Y, 5, 4, '#fff0c4', .2); }),
  fuse(5, ['#2a0604', '#a02410', '#ff5a1c', '#ffe9a0'], 17, ['#3a0404', '#c01c14', '#ff6a3a', '#ffd8a0'], .75, (s, g, w, ripe) => { for (let y = 0; y < 13 * g; y++) { const r = Math.round((1 - y / (17 * g)) * 7 * g); s.p(OX - r, OY - y, '#2a1418', r * 2 + 1); s.p(OX - r, OY - y, '#6a3a34', 2); } for (const x of [-2, 0, 3]) for (let y = 0; y < 12 * g; y++) if (x || y % 2) s.g(OX + x * (1 - y / 20) + Math.sin(y * .8), OY - y, y % 3 ? '#ff4a1c' : '#ffd23f'); if (ripe) for (const [x, y] of [[-10, 30], [-5, 34], [4, 35], [10, 31], [0, 37]]) { s.g(OX + x, OY - y, '#ff8a2e', 2, 2); s.g(OX + x, OY - y, '#fff0a0'); } }),
  fuse(15, ['#4a2408', '#c88a1e', '#ffe680', '#ffffff'], 4, ['#063a2a', '#1fa070', '#7dffb0', '#ffffff'], .85, (s, g, w, ripe) => { s.p(OX - 12, OY, '#2a6a4a', 25, 2); s.p(OX - 12, OY, '#6fd08a', 25, 1); for (const x of [-10, -6, 8, 11]) { s.p(OX + x, OY - 2, '#9aa4b4', 2, 2); s.g(OX + x, OY - 3, '#ffb0dc'); } const c = ['#ff5a78', '#ffb340', '#fff05a', '#7dff8a', '#4db8ff']; if (g > .5) c.forEach((q, i) => ring(s, OX + w, OY - 16 * g, (14 - i) * g, (15 - i) * g, q, .09, 3.3, ripe ? 6.1 : 4.4)); }),
  fuse(1, ['#3a0a4a', '#b02ab8', '#ff7af0', '#ffffff'], 0, ['#0a3a4a', '#1fa0c0', '#6ae8ff', '#ffffff'], 1, (s, g, w, ripe) => { if (g > .5) for (const [x, y, c] of [[-12, 25, '#6ae8ff'], [10, 28, '#ffe04d'], [-3, 31, '#8dffb0']]) { const X = OX + x, Y = OY - y; s.g(X, Y, c, 2, 2); s.g(X + 2, Y - 5, c, 1, 6); s.g(X + 2, Y - 5, c, 3, 1); if (ripe) s.g(X + 4, Y - 4, '#ffffff'); } if (ripe) for (let i = 0; i < 9; i++) { const h = 1 + Math.round(Math.abs(Math.sin(i * 1.3)) * 4); s.g(OX - 12 + i * 3, OY + 1 - h, i % 2 ? '#ff7af0' : '#6ae8ff', 2, h); } }),
  fuse(31, ['#04103a', '#1448a8', '#3f8dff', '#e4f4ff'], 17, ['#0a2a2a', '#1f7a7a', '#5fd8c8', '#ffffff'], .6, (s, g, w, ripe) => { const Y = OY - 25 * g; if (g > .4) { for (const [x, y] of curve(OX + w, Y - 5, OX + 11 * g, Y + 4, .9)) s.p(x, y - 3, '#4a7ac8'); const X = OX + 11 * g; s.p(X - 2, Y + 1, '#c8283c', 5, 5); s.g(X - 1, Y + 2, '#ffd23f', 3, 3); s.g(X, Y + 3, '#ffffff'); s.p(X - 1, Y, '#2a1a1a', 3, 1); s.p(X - 1, Y + 6, '#2a1a1a', 3, 1); if (ripe) ring(s, X, Y + 3, 5, 5, '#ffb04a', .5); for (const d of [-3, 2]) { s.g(OX + d + w, Y - 1, '#ffffff', 2, 2); } } if (ripe) for (const [x, y] of [[-12, 8], [-9, 17], [12, 6]]) s.g(OX + x, OY - y, '#7fd0ff', 2, 2); }),
  fuse(30, ['#0a2440', '#3a78b0', '#8fd0ff', '#ffffff'], 4, ['#1c0a4a', '#4a34b0', '#8a7aff', '#ffffff'], .8, (s, g, w, ripe) => { if (g < .4) return; const Y = OY - 21 * g; for (let a = 0; a < 6.28 * 1.6; a += .11) { const q = 8 + a * .62; if (q > 14) break; for (const o of [0, 3.14]) (ripe || Math.round(a * 9) % 2) && s.g(OX + w + Math.cos(a + o) * q, Y + Math.sin(a + o) * q * .72, a < 3 ? '#e4f6ff' : '#5aa8e8'); } s.g(OX - 1 + w, Y - 1, '#ffe04d', 3, 3); s.g(OX + w, Y, '#ffffff'); }),
  fuse(14, ['#2a4a5a', '#8fc4d8', '#e6faff', '#ffffff'], 5, ['#24384a', '#6a9ab8', '#b8e4f8', '#ffffff'], .85, (s, g, w, ripe) => { if (g > .4) for (const [x, y, h] of [[-11, 2, 13], [10, 1, 16], [-5, 0, 8], [5, 0, 6]]) { const H = Math.round(h * g); for (let i = 0; i < H; i++) { const W = i > H - 3 ? 1 : 2; s.p(OX + x - W + 1, OY - y - i, '#6ab0c8', W * 2); s.p(OX + x - W + 1, OY - y - i, '#ffffff'); if (ripe) s.g(OX + x + W - 1, OY - y - i, '#a8f0ff'); } } if (ripe) for (const [x, y] of [[-9, 24], [9, 30], [0, 34]]) spark(s, OX + x, OY - y, '#c4f4ff'); }),
  fuse(43, ['#3a0420', '#b01450', '#ff3f7f', '#ffe0ec'], 5, ['#1c0a3a', '#5a2a9a', '#a06aff', '#ffffff'], .5, (s, g, w, ripe) => { if (g < .45) return; const Y = OY - 24 * g; blob(s, OX + 1 + w * .7, Y + 1, 9, 8, '#3a0420', '#4a0830', '#4a0830'); ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'].forEach((l, y) => [...l].forEach((c, x) => { if (c === '#') s.g(OX - 6 + x * 2 + w * .7, Y - 5 + y * 2, y < 2 && x < 3 ? '#ffffff' : y < 3 ? '#ff6a9c' : '#ff3f7f', 2, 2); })); if (ripe) for (const x of [-13, -10, 9, 12]) { const h = 6 + (x * x) % 7; s.p(OX + x, OY - h, '#2a1440', 3, h + 1); for (let y = 1; y < h; y += 2) s.g(OX + x + (y % 4 ? 0 : 1), OY - y, y % 3 ? '#ffd49a' : '#7fe9ff'); } }),
  fuse(43, ['#2a1404', '#a8641a', '#ffd76a', '#ffffff'], 15, ['#3a0410', '#c0203a', '#ff6a6a', '#ffe0c0'], .7, (s, g, w, ripe) => { // un dragon s'enroule autour du tronc
    if (g < .3) return; const n = Math.round(74 * g); let X, Y; for (let i = 0; i < n; i++) { const a = i * .17; X = OX + Math.sin(a) * (11 - i * .05); Y = OY - 1 - i * .42; if (Math.cos(a) < -.15) continue; s.p(X - 1, Y - 1, '#0f5a3a', 3, 3); s.p(X - 1, Y - 1, '#4dffa0', 3, 1); if (i % 4 === 0) s.g(X, Y - 2, ripe ? '#ffffff' : '#ffd23f', 1, 2); }
    X = OX + 1; Y = OY - 33 * g; s.p(X - 3, Y - 1, '#1f8a5a', 8, 5); s.p(X - 3, Y - 1, '#6affb4', 8, 1); s.p(X + 5, Y + 1, '#4dffa0', 3, 2); s.g(X + 2, Y, '#ff3b3b', 2, 2); for (const d of [-3, 0]) s.g(X + d, Y - 4, '#ffd23f', 1, 3); s.g(X + 7, Y + 3, '#ffd76a', 3, 1); if (ripe) { s.g(X + 9, Y + 1, '#fff0a0', 3, 3); s.g(X + 10, Y + 2, '#ffffff'); } }),
);
const STAGES = 7, SWAY = [-1.5, -.7, 0, .7, 1.5];
function plantSpr(k, st, w, tilt) { const s = new Spr(PW, PH); s.tilt = tilt; DRAW[k](s, st === STAGES - 1 ? 1 : .12 + .8 * st / (STAGES - 1), w, st === STAGES - 1); return s; }
// Dessinées au premier usage : avec 64 espèces, tout préparer d'avance ralentirait l'ouverture.
const SPR = PLANTS.map((_, k) => Array.from({ length: STAGES }, (_, st) => { const r = []; SWAY.forEach((w, i) => { let c; Object.defineProperty(r, i, { get: () => c || (c = plantSpr(k, st, w, .7)) }); }); return r; }));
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
