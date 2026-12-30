// The campaign skins: one set for each scenario. Aircraft designs, hangar and airfield looks, and flight suit cloth.
import { B, V, node, rodOf, sheet } from './shapes.js';

const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
/** paint: primary, secondary and accent. draw: the pattern on the hull. */
export const LIVERY = {
  harbor: { paint: ['#93a9ba', '#1d3a5c', '#ff8a3d'], draw(g, S, rnd, b) {
    g.fillStyle = b; for (let i = 0; i < 7; i++) { const y = (i + 0.3) * (S / 7), h = 34 + rnd() * 46, p = rnd() * 6; g.beginPath(); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + 20 * Math.sin(x / 81.5 + p)); for (let x = S; x >= 0; x -= 16) g.lineTo(x, y + h * (0.65 + 0.35 * Math.sin(x / 163 + p)) + 20 * Math.sin(x / 81.5 + p)); g.closePath(); g.fill(); }
  } },
  signal: { paint: ['#cdd6dd', '#1b2129', '#3fd8e8'], draw(g, S, rnd, b, c) {
    for (let i = 0; i < 15; i++) { const x = rnd() * S, y = rnd() * S, w = 90 + rnd() * 190, h = 60 + rnd() * 150, k = (rnd() - 0.5) * 220; g.fillStyle = i % 5 === 4 ? '#7d8a96' : b; path(g, [[x, y], [x + w, y + k * 0.3], [x + w * 0.7 + k, y + h], [x + k * 0.6, y + h * 0.7]]); }
    g.fillStyle = c; for (let i = 0; i < 4; i++) { const x = rnd() * S, y = rnd() * S; path(g, [[x, y], [x + 150, y - 40], [x + 150, y - 30], [x, y + 12]]); }
  } },
  relief: { paint: ['#f0f3f5', '#c8371f', '#ffb02e'], draw(g, S, rnd, b, c) {
    for (const x of [0.16, 0.62]) { g.fillStyle = b; g.fillRect(x * S, 0, S * 0.17, S); g.fillStyle = c; g.fillRect((x + 0.185) * S, 0, S * 0.022, S); }
  } },
};

// Skies. stops: top to bottom. range: mountain color, height on the picture, size and shape. Each list is [day, dusk].
const STD = [82, 74, 52, 26];
const hills = (colors, at) => colors.map((c, i) => [c, at[i], STD[i], [1.3, 4.1, 8.7, 2.2][i]]);
export const BASE = {
  '': { name: '', trim: '#ffc72c', floor: '#5a636c', line: '#e9b93a', grass: ['#75805a', '#4b5140'] },
  harbor: {
    trim: '#ff8a3d', floor: '#4b6072', line: '#ff8a3d', grass: ['#7f8b78', '#46525a'], sun: ['#fff6ea', '#ffd9c4'],
    stops: [[[0, '#1c6fb5'], [0.45, '#66abdf'], [0.78, '#bfe0f2'], [1, '#e9f4f8']], [[0, '#101a44'], [0.35, '#4a4f8c'], [0.6, '#b0729a'], [0.76, '#ff9f86'], [1, '#ffd2a6']]],
    range: [hills(['#a3bccf', '#7f9fb6'], [0.74, 0.8]), hills(['#8a7a9e', '#5a5880'], [0.74, 0.8])],
    front(g, W, L, day, rnd, line) {
      const y = L * line, k = g.createLinearGradient(0, y, 0, L); k.addColorStop(0, day ? '#7fb6d4' : '#e08f86'); k.addColorStop(0.35, day ? '#2f7aa6' : '#5a4a7c'); k.addColorStop(1, day ? '#1c5a80' : '#1c2450'); g.fillStyle = k; g.fillRect(0, y, W, L * 1.1 - y);
      for (let i = 0; i < W / 9; i++) { const d = rnd() ** 1.6, x = rnd() * W; g.fillStyle = `rgba(255,${day ? 255 : 205},${day ? 255 : 170},${0.1 + rnd() * 0.25})`; g.fillRect(x, y + d * (L - y), (10 + 40 * d) * (L / 640), Math.max(1, 2.2 * d)); }
      const u = L / 640; for (const [x, s] of [[0.24, 1], [0.47, 0.7], [0.79, 0.9]]) { const X = x * W, q = u * s; g.fillStyle = day ? '#394b5e' : '#1d2140'; path(g, [[X, y - 12 * q], [X + 128 * q, y - 12 * q], [X + 116 * q, y + 7 * q], [X + 10 * q, y + 7 * q]]); g.fillRect(X + 98 * q, y - 34 * q, 17 * q, 24 * q); for (let i = 0; i < 7; i++) { g.fillStyle = ['#c4573a', '#d9a441', '#4f86a6'][i % 3]; g.fillRect(X + (10 + i * 12) * q, y - (18 + (i % 3) * 5) * q, 11 * q, (7 + (i % 3) * 5) * q); } }
    },
  },
  signal: {
    trim: '#3fd8e8', floor: '#46505c', line: '#3fd8e8', grass: ['#e3ebf1', '#8fa2b8'], sun: ['#f0f6ff', '#c6dcff'],
    stops: [[[0, '#3d6f9f'], [0.45, '#8fb4d2'], [0.78, '#d3e3ee'], [1, '#f1f6fa']], [[0, '#030816'], [0.45, '#0a1c3c'], [0.75, '#16406a'], [1, '#3b7690']]],
    range: [hills(['#c3d3e2', '#a2b8cc', '#7f98af', '#dfe8ef'], [0.72, 0.79, 0.87, 0.95]), hills(['#33507a', '#24406a', '#16294a', '#7f96b2'], [0.72, 0.79, 0.86, 0.95])], snow: true,
    behind(g, W, L, day, rnd) {
      if (day) return; g.fillStyle = '#fff'; for (let i = 0; i < W / 5; i++) { g.globalAlpha = 0.2 + rnd() * 0.7; const z = (0.6 + rnd()) * (L / 640); g.fillRect(rnd() * W, rnd() * L * 0.62, z, z); } g.globalAlpha = 1;
      g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${Math.round(L / 130)}px)`;
      for (const [y, c, p, h] of [[0.34, '80,255,170', 0, 0.3], [0.44, '60,220,230', 2.1, 0.24], [0.26, '170,110,255', 4.4, 0.2]]) for (let x = 0; x < W; x += 6) { const a = x / L, top = L * (y + 0.07 * Math.sin(a * 2.3 + p) + 0.03 * Math.sin(a * 6.1 + p)), len = L * h * (0.7 + 0.3 * Math.sin(a * 9 + p)), k = g.createLinearGradient(0, top - len, 0, top); k.addColorStop(0, `rgba(${c},0)`); k.addColorStop(0.82, `rgba(${c},${0.3 + 0.16 * Math.sin(a * 13 + p)})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x, top - len, 7, len); }
      g.restore();
    },
  },
  relief: {
    trim: '#ff6a3c', floor: '#6d665c', line: '#f4f6f8', grass: ['#a6935f', '#6a5a3e'], sun: ['#fff0d2', '#ffc890'],
    stops: [[[0, '#3f86c4'], [0.45, '#93bfdf'], [0.78, '#f0dcb8'], [1, '#fbeed6']], [[0, '#2a2350'], [0.35, '#87497a'], [0.6, '#e2695a'], [0.76, '#ffa95a'], [1, '#ffe09c']]],
    range: [hills(['#c4b491', '#ab9468', '#8f7a4c', '#a08a58'], [0.76, 0.83, 0.89, 0.95]), hills(['#a2597a', '#7c4364', '#4f2d49', '#352138'], [0.76, 0.83, 0.88, 0.94])],
    front(g, W, L, day, rnd, line) { const y = L * (line + 0.03), u = L / 640; for (let i = 0; i < W / (74 * u); i++) { const x = (i + rnd() * 0.5) * 74 * u, w = (26 + rnd() * 16) * u, h = (15 + rnd() * 8) * u; g.fillStyle = day ? '#f6f1e4' : '#8a5a64'; path(g, [[x, y], [x + w * 0.5, y - h], [x + w, y]]); g.fillStyle = day ? '#d9cdb2' : '#6a4152'; path(g, [[x + w * 0.5, y - h], [x + w * 1.35, y - h * 0.8], [x + w * 1.75, y], [x + w, y]]); if (!day) { g.fillStyle = '#ffd98a'; g.fillRect(x + w * 0.42, y - h * 0.45, w * 0.16, h * 0.45); } } },
  },
};

/** The round emblem on each set's banners and buttons. They are original designs. */
export function drawEmblem(g, s, id) {
  const u = s / 2, P = (pts) => path(g, pts.map(([x, y]) => [x * u, y * u])), disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * u, 0, 6.2832); g.fill(); };
  g.save(); g.translate(u, u); g.lineCap = 'round'; const [bg, fg, hot] = { harbor: ['#1d3a5c', '#f4f6f8', '#ff8a3d'], signal: ['#1b2129', '#f4f6f8', '#3fd8e8'], relief: ['#c8371f', '#ffffff', '#ffb02e'], '': ['#33475a', '#dfe6ee', '#ffc72c'] }[id]; disc(0.96, hot); disc(0.86, bg); g.fillStyle = g.strokeStyle = fg; g.lineWidth = u * 0.1;
  if (id === 'harbor') { P([[-0.17, 0.45], [0.17, 0.45], [0.1, -0.2], [-0.1, -0.2]]); g.fillRect(-0.16 * u, -0.27 * u, 0.32 * u, 0.07 * u); g.fillRect(-0.09 * u, -0.44 * u, 0.18 * u, 0.15 * u); P([[-0.14, -0.43], [0, -0.6], [0.14, -0.43]]); g.fillStyle = hot; P([[0.13, -0.37], [0.66, -0.56], [0.66, -0.18]]); P([[-0.13, -0.37], [-0.66, -0.56], [-0.66, -0.18]]); g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo((-0.6 + i * 0.05) * u, (0.6 + 0.05 * Math.sin(i * 1.05)) * u); g.lineWidth = u * 0.07; g.stroke(); }
  else if (id === 'signal') { P([[-0.3, 0.62], [-0.18, 0.62], [0.03, -0.1], [-0.03, -0.1]]); P([[0.3, 0.62], [0.18, 0.62], [-0.03, -0.1], [0.03, -0.1]]); g.fillRect(-0.16 * u, 0.24 * u, 0.32 * u, 0.06 * u); g.beginPath(); g.arc(0, -0.16 * u, 0.1 * u, 0, 6.2832); g.fill(); g.strokeStyle = hot; g.lineWidth = u * 0.08; for (const r of [0.28, 0.46, 0.64]) for (const a of [-0.75, Math.PI - 0.75]) { g.beginPath(); g.arc(0, -0.16 * u, r * u, a, a + 1.5 - 0.0); g.stroke(); } }
  else if (id === 'relief') { g.lineWidth = u * 0.15; for (const [x, y] of [[-0.27, -0.42], [-0.09, -0.56], [0.09, -0.54], [0.26, -0.38]]) { g.beginPath(); g.moveTo(x * u * 0.9, 0.12 * u); g.lineTo(x * u, y * u); g.stroke(); } g.beginPath(); g.moveTo(-0.2 * u, 0.3 * u); g.lineTo(-0.52 * u, -0.02 * u); g.stroke(); g.beginPath(); g.ellipse(0, 0.22 * u, 0.33 * u, 0.36 * u, 0, 0, 6.2832); g.fill(); g.fillStyle = hot; g.beginPath(); g.moveTo(0, 0.42 * u); g.bezierCurveTo(-0.34 * u, 0.16 * u, -0.16 * u, -0.06 * u, 0, 0.1 * u); g.bezierCurveTo(0.16 * u, -0.06 * u, 0.34 * u, 0.16 * u, 0, 0.42 * u); g.fill(); }
  else P([[0, -0.55], [0.5, 0.4], [0, 0.18], [-0.5, 0.4]]);
  g.restore();
}

/** Suit cloth: [main pattern, panels, vest, light band]. */
export const SUIT = { 'suit-harbor': ['harbor', '#1d3a5c', '#22384d', ['#ff8a3d', 0, 0.5, 0.35]], 'suit-signal': ['signal', '#1b2129', '#14181e', ['#3fd8e8', 0, 0.6, 1.6]], 'suit-relief': ['relief', '#c8371f', '#c8371f', ['#fff3c4', 0.2, 0.3, 0.55]] };
export const FLAT = { 'suit-harbor': '#4f6f8c', 'suit-signal': '#8b97a2', 'suit-relief': '#e9e4d8' };   // for the simple drawings
export function weave(g, id, S = 256) {
  const [base, spots] = { harbor: ['#6f8ba3', ['#2b4a6b', '#9db3c3', '#1a2f4a']], signal: ['#b9c4cd', ['#2a313a', '#87939e', '#e6ecf0']], relief: ['#ece8dd', []] }[id];
  g.fillStyle = base; g.fillRect(0, 0, S, S); const px = S / 32;
  // Small squares in clumps, like a printed uniform
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  spots.forEach((c) => { g.fillStyle = c; for (let i = 0; i < 15; i++) { let x = Math.floor(rnd() * 32), y = Math.floor(rnd() * 32); for (let q = 0; q < 16; q++) { g.fillRect(((x + 32) % 32) * px, ((y + 32) % 32) * px, px * (id === 'signal' ? 2 : 1), px); if (rnd() < 0.6) x += rnd() < 0.5 ? 1 : -1; else y += rnd() < 0.5 ? 1 : -1; } } });
}

/** The things around the aircraft. out: on the airfield, not in the hangar. */
export function decorate(s, parent, id, out) {
  const root = node(s, parent); if (!id) return root;
  const T = BASE[id], cast = s.casting, dark = s.mat('#2a323b', 0.4, 0.5), steel = s.mat('#8c969f', 0.7, 0.35), hot = s.mat(T.trim, 0, 0.8, 0.9), lit = s.mat('#ffe3a6', 0, 1, 1.5), wall = s.mat('#c5ccd3', 0.05, 0.8);
  s.casting = false;
  // Banners with the set's emblem
  const flag = s.painted(512, 1024, (g) => { const [a, b] = { harbor: ['#1d3a5c', '#93a9ba'], signal: ['#1b2129', '#7d8a96'], relief: ['#f0f3f5', '#c8371f'] }[id]; g.fillStyle = a; g.fillRect(0, 0, 512, 1024); g.fillStyle = b; g.fillRect(0, 690, 512, 90); g.fillStyle = T.trim; g.fillRect(0, 790, 512, 22); g.fillRect(0, 0, 512, 26); g.save(); g.translate(66, 130); drawEmblem(g, 380, id); g.restore();
    g.fillStyle = id === 'relief' ? '#1d2329' : '#f4f6f8'; g.font = '700 92px "Barlow Condensed"'; g.textAlign = 'center'; g.fillText({ harbor: 'STEADY HARBOR', signal: 'CLEAR SIGNAL', relief: 'OPEN HAND' }[id], 256, 640, 470); }), fm = new B.PBRMaterial('banner', s.scene); fm.albedoTexture = flag; fm.metallic = 0; fm.roughness = 0.9; fm.backFaceCulling = false; fm.twoSidedLighting = true; fm.emissiveTexture = flag; fm.emissiveColor = new B.Color3(0.28, 0.28, 0.28); root.onDisposeObservable.add(() => flag.dispose());
  const banner = (x, y, z, r, h) => { const m = B.MeshBuilder.CreatePlane('banner', { width: h / 2, height: h, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene); s.put(m, root, fm, [x, y, z], [0, r, 0]); s.put(s.box(h / 2 + 0.3, 0.1, 0.1), root, steel, [x, y + h / 2, z], [0, r, 0]); };
  if (out) for (const [x, z] of [[-13, -19.5], [13, -19.5]]) { banner(x, 4.4, z, Math.PI, 5); for (const k of [1.35, -1.35]) s.put(s.cyl(7, 0.1), root, steel, [x + k, 3.5, z - 0.08]); }
  else { for (const k of [1, -1]) banner(k * 14, 7.6, -20.55, Math.PI, 7); for (const z of [-6.8, 6.8]) for (const k of [1, -1]) banner(k * 16.6, 8.4, z, (k * Math.PI) / 2, 5.2); }
  // Ground outside the hangar doors
  const n = node(s, root, out ? [-19, 0, -24] : [0, 0, -27]);
  if (!out) s.put(s.box(44, 0.1, 11), n, s.mat({ harbor: '#59656f', signal: '#dfe8ef', relief: '#8d7a52' }[id], 0, 0.95), [0, -0.12, 0.5]);
  const S = out ? 1.15 : 1; n.scaling.setAll(S);
  if (id === 'harbor') {
    const red = s.mat('#b8472c', 0.2, 0.6), sea = s.mat('#2f6d8f', 0.2, 0.6), gold = s.mat('#d09a35', 0.2, 0.6);
    for (const [x, y, z, m] of [[-7.5, 0, 0, red], [-7.5, 1.7, 0.1, sea], [-3.6, 0, -1.5, gold], [6.8, 0, 0, sea], [6.8, 1.7, 0, gold], [6.8, 3.4, 0.1, red], [10.6, 0, -1, red], [10.6, 1.7, -1, sea]]) { s.put(s.box(3.6, 1.6, 1.7), n, m, [x, y + 0.85, z]); for (let i = -4; i <= 4; i++) s.put(s.box(0.07, 1.4, 0.05), n, dark, [x + i * 0.4, y + 0.85, z + 0.86]); }
    // A dock crane
    for (const x of [-1.6, 3]) for (const z of [-4, -1.6]) s.put(rodOf(s, [x, 0, z], [x < 0 ? -0.8 : 2.2, 8.6, z], 0.16), n, hot); s.put(s.box(5, 0.35, 0.35), n, hot, [0.7, 5, -1.6]); s.put(s.box(20, 0.45, 0.5), n, hot, [-1.5, 8.8, -2.8]); s.put(rodOf(s, [0.7, 11.4, -2.8], [-10.8, 9, -2.8], 0.07), n, steel); s.put(rodOf(s, [0.7, 11.4, -2.8], [8, 9, -2.8], 0.07), n, steel); s.put(s.cyl(2.8, 0.25), n, hot, [0.7, 10.1, -2.8]); s.put(s.box(1.4, 1, 1.1), n, wall, [2, 8, -2.8]); s.put(rodOf(s, [-6.5, 8.7, -2.8], [-6.5, 5.6, -2.8], 0.05), n, steel); s.put(s.box(3.6, 1.6, 1.7), n, sea, [-6.5, 4.8, -2.8]);
  } else if (id === 'signal') {
    const snow = s.mat('#eef4f8', 0, 0.9), dome = s.mat('#e4ebf0', 0.05, 0.5);
    for (const [x, z, d] of [[-6, -1.5, 6], [5.6, -2.5, 4.4]]) { s.put(s.cyl(1.6, d * 0.8, d * 0.85, 24), n, wall, [x, 0.8, z]); s.put(B.MeshBuilder.CreateIcoSphere('dome', { radius: d * 0.46, subdivisions: 2, flat: true }, s.scene), n, dome, [x, 1.4 + d * 0.38, z]); s.put(s.cyl(0.12, d * 0.86, d * 0.86, 24), n, hot, [x, 1.55, z]); }
    for (const [x, h] of [[0, 10.5], [10, 8]]) { for (let i = 0; i < 3; i++) { const a = i * 2.094; s.put(rodOf(s, [x + 0.7 * Math.cos(a), 0, -2 + 0.7 * Math.sin(a)], [x + 0.12 * Math.cos(a), h, -2 + 0.12 * Math.sin(a)], 0.06), n, steel); } for (let y = 1; y < h; y += 1.3) s.put(s.ring(1.5 - (1.15 * y) / h, 0.05, 3), n, steel, [x, y, -2]); s.put(s.ball(0.32, 10), n, s.mat('#ff5d5d', 0, 1, 2.5), [x, h + 0.1, -2]); for (const y of [h * 0.62, h * 0.8]) s.put(s.cyl(0.35, 1.3, 0.4, 20), n, wall, [x, y, -1.4], [Math.PI / 2, 0, 0]); }
    for (const [x, z, w] of [[-10, 1.2, 4], [-2.5, 1.8, 3], [3, 1, 3.4], [9.5, 1.4, 4.4]]) s.put(s.ball(1, 14), n, snow, [x, -0.05, z]).scaling.set(w, 0.9, 2);
  } else {
    const cloth = s.mat('#f1ecdf', 0, 0.9), red = s.mat('#c8371f', 0, 0.8), crate = s.mat('#a98d5c', 0, 0.85), white = s.mat('#f4f6f8', 0, 0.8);
    for (const [x, z, q] of [[-7.6, -1.4, 1], [-1.4, -2.2, 1.05], [5.2, -1.4, 1], [11, -2.2, 1]]) { const w = 2.5 * q, h = 3.1 * q, e = 1.5 * q, end = (d) => [[w, 0], [w, e], [0, h], [-w, e], [-w, 0]].map(([a, b]) => V(a, b, d)), t = node(s, n, [x, 0, z]); s.put(sheet(s, [end(2), end(-2)]), t, cloth); const f = [[w, 0.0], [w, e], [0, h], [-w, e], [-w, 0]]; s.put(s.faces(f.map(([a, b]) => [a, b, 1.98]), [[0, 1, 2], [0, 2, 4], [2, 3, 4]]), t, cloth); s.put(s.box(1.1, 1.7, 0.05), t, lit, [0, 0.85, 2.02]); s.put(s.box(0.35, 0.1, 4.1), t, red, [0, h + 0.03, 0]); for (const k of [1, -1]) s.put(s.box(0.08, 0.35, 4.05), t, red, [k * w, e - 0.2, 0]); }
    for (const [x, z, c] of [[-4.6, 2.2, 3], [2, 2.4, 2], [8.4, 2.3, 3]]) for (let i = 0; i < c; i++) { s.put(s.box(1.3, 0.75, 1.1), n, i % 2 ? white : crate, [x + (i === 2 ? 0.65 : i * 1.4), i === 2 ? 1.15 : 0.38, z]); s.put(s.box(1.32, 0.16, 1.12), n, red, [x + (i === 2 ? 0.65 : i * 1.4), i === 2 ? 1.15 : 0.38, z]); }
  }
  s.fuse(root); s.casting = cast; return root;
}
