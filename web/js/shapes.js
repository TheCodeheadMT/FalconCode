// Shared shape builders for the 3D models.
import { grain } from './surface.js';
export const B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z);
export const smooth = (keys, n) => {               // Catmull-Rom through rows of numbers
  const out = [];
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * (keys.length - 1), k = Math.min(keys.length - 2, Math.floor(f)), t = f - k, at = (j) => keys[Math.min(keys.length - 1, Math.max(0, j))];
    out.push(keys[k].map((_, c) => { const [a, b, d, e] = [at(k - 1)[c], at(k)[c], at(k + 1)[c], at(k + 2)[c]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); }));
  }
  return out;
};
export const sheet = (s, paths, close = false) => B.MeshBuilder.CreateRibbon('sheet', { pathArray: paths, closePath: close, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene);

// An airframe skin: panel seams, sawtooth access doors, fasteners and light wear, plus a matching height map.
// Each slot keeps one material. A new color repaints it in place, so the aircraft is not rebuilt.
// design: a campaign pattern from skins.js, drawn in the camouflage and accent colors.
export function hull(s, slot, base, camo, design, accent) {
  s.hulls ??= {};
  const key = [base, camo, design && design.paint + accent].join(), had = s.hulls[slot];
  if (had?.paintKey === key) return had;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, S = 1024;
  const lines = [], doors = [];
  for (let i = 0; i < 9; i++) lines.push([0, (i + 0.2 + rnd() * 0.5) * 114, S, null]);
  for (let i = 0; i < 26; i++) lines.push([rnd() * S, rnd() * S, 0, 90 + rnd() * 220]);
  for (let i = 0; i < 12; i++) doors.push([rnd() * 900, rnd() * 920, 40 + rnd() * 90, 26 + rnd() * 40]);
  const paint = (g, line, fill, rivet) => {
    g.strokeStyle = line; g.lineWidth = 1.1;
    for (const [x, y, w, h] of lines) { g.beginPath(); g.moveTo(x, y); g.lineTo(h ? x : w, h ? y + h : y); g.stroke(); }
    for (const [x, y, w, h] of doors) {
      g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { g.lineTo(x + (w * (k + 0.5)) / 6, y - 7); g.lineTo(x + (w * (k + 1)) / 6, y); }
      g.lineTo(x + w, y + h); for (let k = 5; k >= 0; k--) { g.lineTo(x + (w * (k + 0.5)) / 6, y + h + 7); g.lineTo(x + (w * k) / 6, y + h); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke();
    }
    g.fillStyle = rivet; for (const [x, y, w, h] of lines) for (let t = 8; t < (h || w); t += 15) g.fillRect(h ? x + 4 : x + t, h ? y + t : y + 4, 1.2, 1.2);
  };
  const [r, gr, b] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16)), dark = 0.3 * r + 0.59 * gr + 0.11 * b < 60;   // seams must show on dark paint too
  const draw = (g) => {
    g.globalAlpha = 1; g.fillStyle = base; g.fillRect(0, 0, S, S);
    if (design) design.draw(g, S, rnd, camo, accent);
    else if (camo) { g.fillStyle = camo; for (let i = 0; i < 15; i++) { const x = rnd() * S, y = rnd() * S, r = 80 + rnd() * 130; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + rnd() * 0.7; g.lineTo(x + r * Math.cos(a), y + r * 0.7 * Math.sin(a)); } g.fill(); } }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '10,14,18' : '235,240,245'},${rnd() * 0.03})`; g.fillRect(rnd() * S, rnd() * S, 30 + rnd() * 100, 6 + rnd() * 30); }
    paint(g, dark ? 'rgba(255,255,255,.16)' : 'rgba(10,16,22,.22)', 'rgba(255,255,255,.02)', 'rgba(15,20,25,.15)');
  };
  if (had) { draw(had.albedoTexture.getContext()); had.albedoTexture.update(); had.paintKey = key; return had; }
  s.seams ??= s.relief(S, (g) => { g.fillStyle = '#999'; g.fillRect(0, 0, S, S); paint(g, '#333', '#a6a6a6', '#707070'); });
  const m = new B.PBRMaterial('hull-' + slot, s.scene); m.paintKey = key;
  m.albedoTexture = s.painted(S, S, draw); m.bumpTexture = s.seams; m.metallic = 0.4; m.roughness = 0.54;   // sheets have both sides, so each side is drawn once
  m.clearCoat.isEnabled = true; m.clearCoat.intensity = 0.25; m.clearCoat.roughness = 0.35;
  // Seams are matte and dirty. Each access door has its own shine, as if it was painted on a different day.
  s.panels ??= s.painted(S, S, (g) => {
    g.fillStyle = '#ffd0ff'; g.fillRect(0, 0, S, S);
    for (const [x, y, w, h] of doors) { g.fillStyle = `rgb(255,${165 + ((x * 7 + y) % 90 | 0)},255)`; g.fillRect(x, y, w, h); }
    g.filter = 'blur(4px)'; g.strokeStyle = 'rgba(120,255,200,.75)'; g.lineWidth = 5; for (const [x, y, w, h] of lines) { g.beginPath(); g.moveTo(x, y); g.lineTo(h ? x : w, h ? y + h : y); g.stroke(); }
  });
  m.metallicTexture = s.panels; m.useAmbientOcclusionFromMetallicTextureRed = true; m.useRoughnessFromMetallicTextureGreen = true; m.useRoughnessFromMetallicTextureAlpha = false; m.useMetallnessFromMetallicTextureBlue = true;
  grain(s, m, 'paint'); return (s.hulls[slot] = m);
}

// A smooth wing. Corners: root front, root back, tip front, tip back. t0 and t1 are thickness.
export function foil(s, rf, rb, tf, tb, t0, t1) {
  const v = (p) => V(...p), up = B.Vector3.Cross(v(tf).subtract(v(rf)), v(rb).subtract(v(rf))).normalize(), rows = [], N = 9;
  const shape = (c) => 2.6 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
  for (let j = 0; j <= 5; j++) {
    const k = Math.min(1, j / 4), a = B.Vector3.Lerp(v(rf), v(tf), k), b = B.Vector3.Lerp(v(rb), v(tb), k), t = j === 5 ? 0 : t0 + (t1 - t0) * k, row = [];
    for (let i = 0; i <= 2 * N; i++) { const side = i <= N ? 1 : -1, c = 0.5 - 0.5 * Math.cos((Math.PI * (i <= N ? i : 2 * N - i)) / N); row.push(B.Vector3.Lerp(a, b, c).add(up.scale(side * t * shape(c)))); }
    rows.push(row);
  }
  return Object.assign(sheet(s, rows), { turned: true });
}
export const pair = (s, parent, mat, ...a) => { for (const k of [1, -1]) s.put(foil(s, ...a.slice(0, 4).map(([x, y, z]) => [x * k, y, z]), a[4], a[5]), parent, mat); };
export const tube = (s, pts, radii, n = 16) => { const rows = smooth(pts.map((p, i) => [...p, radii[i]]), 20); return B.MeshBuilder.CreateTube('tube', { path: rows.map((r) => V(r[0], r[1], r[2])), radiusFunction: (i) => rows[i][3], tessellation: n, cap: B.Mesh.CAP_ALL }, s.scene); };
export const arch = ([z, hw, top], n = 16, base = 0.28) => Array.from({ length: n + 1 }, (_, i) => { const a = (Math.PI * i) / n; return V(hw * Math.cos(a), base + (top - base) * Math.sin(a) ** 0.85, z); });

// A smooth body from cross-sections, with separate top and bottom skins that meet at a crisp edge.
export function bodyShell(s, parent, skin, belly, keys) {
  const rows = smooth(keys, 56);
  const shell = (top) => rows.map(([z, hw, yt, yb, yc, q]) => Array.from({ length: 25 }, (_, i) => { const a = (Math.PI * i) / 24, c = Math.cos(a), n = 2 / (top ? q : 1.7); return V(hw * Math.sign(c) * Math.abs(c) ** (top ? 1 : 0.8), yc + ((top ? yt : yb) - yc) * Math.sin(a) ** n, z); }));
  s.put(sheet(s, shell(true)), parent, skin); s.put(sheet(s, shell(false)), parent, belly);
}

// Helpers for the upgrade models
export const TAU = 6.2832;
export const node = (s, parent, pos = [0, 0, 0], rot = [0, 0, 0]) => { const n = new B.TransformNode('up', s.scene); n.parent = parent; n.position.set(...pos); n.rotation.set(...rot); return n; };
export const glow = (s, hex, alpha = 1) => { const m = new B.StandardMaterial('glow', s.scene); m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString(hex); m.alpha = alpha; m.backFaceCulling = false; if (alpha < 1) m.alphaMode = B.Engine.ALPHA_ADD; return m; };
export const around = (n, fn) => { for (let i = 0; i < n; i++) fn((i / n) * TAU, i); };
export function rodOf(s, a, b, r) { return B.MeshBuilder.CreateTube('rod', { path: [V(...a), V(...b)], radius: r, tessellation: 8 }, s.scene); }

/** Points on a body made by bodyShell, for windows and doors. Angle a runs from the right side (0) over the top to the left side (PI). Below 0 is the underside. */
export function skinOf(keys) {
  const rows = smooth(keys, 56);
  return (z, a, lift = 0) => {
    let i = 0; while (i < rows.length - 2 && rows[i + 1][0] > z) i++;
    const p = rows[i], n = rows[i + 1], f = Math.min(1, Math.max(0, (p[0] - z) / (p[0] - n[0] || 1))), [, hw, yt, yb, yc, q] = p.map((v, k) => v + (n[k] - v) * f);
    const c = Math.cos(a), u = Math.sin(a), top = u >= 0;
    return V(hw * Math.sign(c) * Math.abs(c) ** (top ? 1 : 0.8) + lift * c, yc + ((top ? yt : yb) - yc) * Math.abs(u) ** (2 / (top ? q : 1.7)) + lift * u, z);
  };
}
/** A panel that follows that skin, from z0 to z1 and from a0 to a1. */
export const decal = (s, parent, mat, at, z0, z1, a0, a1, lift = 0.022) => s.put(sheet(s, Array.from({ length: 9 }, (_, i) => Array.from({ length: 13 }, (_, k) => at(z0 + ((z1 - z0) * i) / 8, a0 + ((a1 - a0) * k) / 12, lift)))), parent, mat);
