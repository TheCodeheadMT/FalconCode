// Fine surface detail: worn paint, ripstop cloth, nylon and leather. Everything is computed here, so there are no image files.
// Each grain is one small tile that repeats at its real size on every part. The tile holds color wear, shine and bumps together.
const B = window.BABYLON, SIZE = 512;

/** Smooth random values that repeat at the tile's edges. fx and fy are the number of bumps across and down. */
function noise(fx, fy, seed) {
  let n = seed; const grid = Float32Array.from({ length: fx * fy }, () => (n = (n * 16807) % 2147483647) / 2147483647), ease = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = (x / SIZE) * fx, v = (y / SIZE) * fy, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j), at = (p, q) => grid[(q % fy) * fx + (p % fx)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b - 0.5;
  };
}
const TAU = 6.2832, wave = (x, n) => Math.sin((x / SIZE) * n * TAU);

// Each grain gives [color, roughness, height] for a pixel. 0.5 leaves the color and the roughness as they are.
// size: how wide one tile is, in meters. Color, shine and bump say how strongly each part shows.
const GRAINS = {
  // Dirt and oil streaks run along y, which is the way the air flows over an aircraft part
  paint: { size: 2.6, color: 0.6, shine: 0.7, bump: 0.35, make() {
    const blot = noise(5, 4, 31), mid = noise(17, 9, 77), streak = noise(60, 3, 5), thin = noise(140, 5, 19), speck = noise(256, 256, 3), marks = scratches(70);
    return (x, y, i) => { const oil = Math.max(0, streak(x, y) + blot(x, y) * 0.9 - 0.4), s = marks[i], dirt = blot(x, y) * 0.2 + mid(x, y) * 0.1 + thin(x, y) * 0.025; return [0.47 + dirt - oil * 0.8 + s * 0.09 + speck(x, y) * 0.03, 0.5 + blot(x, y) * 0.4 + mid(x, y) * 0.3 + thin(x, y) * 0.04 - oil * 0.5 + s * 0.2, blot(x, y) * 3 + speck(x, y) * 0.12 - s * 0.35]; };
  } },
  metal: { size: 0.7, color: 0.7, shine: 0.8, bump: 0.35, make() {
    const blot = noise(6, 6, 41), brush = noise(256, 4, 9), speck = noise(200, 200, 8), marks = scratches(50);
    return (x, y, i) => [0.5 + blot(x, y) * 0.3 + brush(x, y) * 0.06 + marks[i] * 0.15, 0.5 + blot(x, y) * 0.5 + brush(x, y) * 0.12, brush(x, y) * 0.5 + speck(x, y) * 0.2 - marks[i] * 0.4];
  } },
  // Ripstop: a fine twill with a raised grid of heavier thread
  cloth: { size: 0.1, color: 0.8, shine: 0.5, bump: 0.9, make() {
    const fade = noise(7, 7, 13), fuzz = noise(200, 200, 23);
    return (x, y) => { const twill = wave(x + y, 48), rib = Math.max(0, Math.cos((x / SIZE) * 10 * TAU)) ** 14 + Math.max(0, Math.cos((y / SIZE) * 10 * TAU)) ** 14; return [0.44 + twill * 0.05 + rib * 0.045 + fade(x, y) * 0.03 + fuzz(x, y) * 0.1, 0.55 + fade(x, y) * 0.2, twill * 0.35 + rib * 1.1 + fuzz(x, y) * 0.5]; };
  } },
  // Nylon: a coarse basket weave
  nylon: { size: 0.08, color: 0.9, shine: 0.6, bump: 1, make() {
    const fade = noise(5, 5, 17), fuzz = noise(220, 220, 29);
    return (x, y) => { const over = (Math.floor((x / SIZE) * 28) + Math.floor((y / SIZE) * 28)) % 2, t = Math.abs(over ? wave(x, 14) : wave(y, 14)); return [0.33 + t * 0.2 + fade(x, y) * 0.04 + fuzz(x, y) * 0.08, 0.5 + fade(x, y) * 0.3, t * 1.3 + fuzz(x, y) * 0.4]; };
  } },
  // A helmet's paint: a faint ripple, small scuffs and fingerprints
  shell: { size: 0.3, color: 0.8, shine: 0.9, bump: 0.18, make() {
    const blot = noise(6, 6, 61), wavy = noise(60, 60, 67), marks = scratches(26);
    return (x, y, i) => [0.49 + blot(x, y) * 0.08 - marks[i] * 0.16, 0.5 + blot(x, y) * 0.5 + marks[i] * 0.3, wavy(x, y) - marks[i] * 0.8];
  } },
  skin: { size: 0.14, color: 0.8, shine: 0.8, bump: 0.35, make() {
    const blot = noise(6, 6, 71), pore = noise(130, 130, 73);
    return (x, y) => [0.48 + blot(x, y) * 0.14 + pore(x, y) * 0.06, 0.5 + blot(x, y) * 0.3 + pore(x, y) * 0.3, pore(x, y) * 1.2];
  } },
  leather: { size: 0.12, color: 0.9, shine: 1, bump: 0.9, make() {
    const big = noise(9, 9, 51), mid = noise(40, 40, 53), fine = noise(110, 110, 57);
    return (x, y) => { const crease = 1 - Math.min(1, Math.abs(mid(x, y) + big(x, y) * 0.5) * 9), pore = fine(x, y); return [0.5 + big(x, y) * 0.1 - crease * 0.03, 0.5 + big(x, y) * 0.5 + pore * 0.3, pore * 0.9 - crease * 0.9]; };
  } },
};

/** Thin scratches, mostly along y. */
function scratches(count) {
  const out = new Float32Array(SIZE * SIZE); let n = 99; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < count; c++) {
    let x = rnd() * SIZE, y = rnd() * SIZE; const len = 15 + rnd() * 90, lean = (rnd() - 0.5) * 0.7, deep = 0.3 + rnd() * 0.7;
    for (let k = 0; k < len; k++) { y += 1; x += lean; const i = (((y | 0) + SIZE) % SIZE) * SIZE + (((x | 0) + SIZE) % SIZE); out[i] = deep * Math.sin((k / len) * 3.14); }
  }
  return out;
}

function tile(s, name) {
  s.grains ??= {}; if (s.grains[name]) return s.grains[name];
  const at = GRAINS[name].make(), N = SIZE * SIZE, h = new Float32Array(N), data = new Uint8Array(N * 4), byte = (v) => Math.min(255, Math.max(0, v * 255)), wrap = (v) => (v + SIZE) % SIZE;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = y * SIZE + x, [color, rough, height] = at(x, y, i); data[i * 4] = byte(color); data[i * 4 + 2] = byte(rough); h[i] = height; }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, nx = h[y * SIZE + wrap(x - 1)] - h[y * SIZE + wrap(x + 1)], ny = h[wrap(y - 1) * SIZE + x] - h[wrap(y + 1) * SIZE + x], l = 0.5 / Math.hypot(nx, ny, 1);
    data[i * 4 + 3] = byte(0.5 + nx * l); data[i * 4 + 1] = byte(0.5 + ny * l);
  }
  const t = B.RawTexture.CreateRGBATexture(data, SIZE, SIZE, s.scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; t.coordinatesIndex = 1;
  return (s.grains[name] = t);
}

/** Give a material a grain. Simpler graphics leaves it out. */
export function grain(s, m, name) {
  if (!s.high) return m;
  const g = GRAINS[name], d = m.detailMap;
  d.texture = tile(s, name); d.isEnabled = true; d.diffuseBlendLevel = g.color; d.roughnessBlendLevel = g.shine; d.bumpLevel = g.bump;
  m.bumpTexture ??= s.level ??= B.RawTexture.CreateRGBATexture(new Uint8Array([128, 128, 255, 255]), 1, 1, s.scene, false);   // the grain's bumps need a base to sit on
  m.grain = g.size; return m;
}

/** Measure a part and give it a second set of texture positions at real size, so a thread is as wide on a sleeve as on a leg. */
export function measure(mesh, size) {
  const P = mesh.getVerticesData('position'), T = mesh.getVerticesData('uv'), I = mesh.getIndices(); if (!P || !T || !I) return;
  let area = 0, across = 0, along = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i], I[i + 1], I[i + 2]], u1 = T[b * 2] - T[a * 2], v1 = T[b * 2 + 1] - T[a * 2 + 1], u2 = T[c * 2] - T[a * 2], v2 = T[c * 2 + 1] - T[a * 2 + 1], det = u1 * v2 - u2 * v1, w = Math.abs(det); if (w < 1e-9) continue;
    const e = (k) => [P[b * 3 + k] - P[a * 3 + k], P[c * 3 + k] - P[a * 3 + k]], [x, y, z] = [e(0), e(1), e(2)];
    across += (w * Math.hypot(...[x, y, z].map(([p, q]) => p * v2 - q * v1))) / w; along += (w * Math.hypot(...[x, y, z].map(([p, q]) => q * u1 - p * u2))) / w; area += w;
  }
  const ku = across / (area || 1) / size, kv = along / (area || 1) / size, out = new Float32Array(T.length);
  // On a wing the air flows across the first direction, so turn the tile
  for (let i = 0; i < T.length; i += 2) { const u = T[i] * ku, v = T[i + 1] * kv; out[i] = mesh.turned ? v : u; out[i + 1] = mesh.turned ? u : v; }
  mesh.setVerticesData('uv2', out);
}
