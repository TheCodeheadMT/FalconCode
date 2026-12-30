// The airfield: where the airlifter parks. A ramp, a taxiway, a runway, a tower and the mountains behind them.
import { B, V, around, node, rodOf, sheet, smooth } from './shapes.js';
import { BASE } from './skins.js';

/** Paint a sky with mountains: daylight for light mode, dusk for dark mode. H is the full picture, low is where the ground starts. */
export function paintSky(g, W, H, day, low = 1, base = '', shore = 0.93) {
  const T = BASE[base] || BASE[''], pick = (a) => a?.[day ? 0 : 1], L = H * low, k = g.createLinearGradient(0, 0, 0, L), stops = pick(T.stops) || (day ? [[0, '#1f5fae'], [0.45, '#5f9ddb'], [0.78, '#b4d3ee'], [1, '#e3eef7']] : [[0, '#0b1e42'], [0.35, '#3f5488'], [0.6, '#b98a8c'], [0.76, '#f2c08f'], [1, '#ffe2b8']]);
  stops.forEach(([p, c]) => k.addColorStop(p, c)); g.fillStyle = k; g.fillRect(0, 0, W, H);
  const sx = W * (day ? 0.3 : 0.4), sy = L * (day ? 0.2 : 0.7), sun = g.createRadialGradient(sx, sy, 3, sx, sy, L * 0.6); sun.addColorStop(0, day ? 'rgba(255,255,250,.9)' : 'rgba(255,244,214,.95)'); sun.addColorStop(0.08, day ? 'rgba(255,255,250,.35)' : 'rgba(255,226,170,.55)'); sun.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, H);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  T.behind?.(g, W, L, day, rnd);
  g.save(); g.filter = `blur(${Math.round(L / 90)}px)`;
  for (let i = 0; i < 16; i++) { const x = rnd() * W, y = L * (0.12 + rnd() * 0.42), w = L * (0.12 + rnd() * 0.3); g.fillStyle = day ? 'rgba(255,255,255,.5)' : 'rgba(255,196,160,.16)'; for (let q = 0; q < 7; q++) { g.beginPath(); g.ellipse(x + (rnd() - 0.5) * w * 1.8, y + (rnd() - 0.5) * w * 0.12, w * (0.25 + rnd() * 0.4), w * 0.07, 0, 0, 7); g.fill(); } }
  g.restore();
  const n = (x, q) => { let y = 0, a = 1, f = 0.004; for (let i = 0; i < 7; i++) { y += a * Math.abs(Math.sin(x * f + q * (i + 1.3))); a *= 0.52; f *= 2.1; } return y; }, S = L / 640;
  const range = pick(T.range) || (day ? [['#9db4cf', 0.72, 82, 1.3], ['#6f8dae', 0.79, 74, 4.1], ['#4c6a80', 0.87, 52, 8.7], ['#3f5a4c', 0.95, 26, 2.2]] : [['#8d86a0', 0.72, 82, 1.3], ['#5c607f', 0.79, 74, 4.1], ['#2f3a55', 0.86, 52, 8.7], ['#161f31', 0.94, 26, 2.2]]);
  range.forEach(([c, base, amp, q], i) => {
    const top = (x) => L * base - amp * S * (n(x / S, q) - 0.9); g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 2) g.lineTo(x, top(x)); g.lineTo(W, H); g.fill();
    if ((day && i < 2 && !base) || (T.snow && i < 3)) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 0; x < W; x += 2) { const y = top(x), snow = L * (base - 0.075) - y; if (snow > 0) g.fillRect(x, y, 2, snow * (0.55 + 0.45 * Math.abs(Math.sin(x * 0.09)))); } }
  });
  T.front?.(g, W, L, day, rnd, shore);
}

// Pads, runway and grass, painted once on one large square. World units run from -120 to 120.
function ground(g, S, day, base = '') {
  const u = S / 240, X = (x) => (120 - x) * u, Z = (z) => (z + 120) * u, rect = (x, z, w, d, c) => { g.fillStyle = c; g.fillRect(X(x + w / 2), Z(z - d / 2), w * u, d * u); };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = (BASE[base] || BASE['']).grass[day ? 0 : 1]; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '40,52,30' : '190,176,120'},${rnd() * 0.09})`; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 6 + rnd() * 50, 3 + rnd() * 14, 0, 0, 7); g.fill(); }
  rect(0, -62, 240, 17, '#4a5057'); rect(0, -62, 240, 14, '#3a4047'); for (let x = -114; x < 120; x += 10) rect(x, -62, 5.5, 0.55, '#eef2f5'); for (const z of [-68, -56]) rect(0, z, 240, 0.35, '#eef2f5');
  for (let i = 0; i < 6; i++) for (const x of [72, -72]) rect(x, -67 + i * 2, 9, 1, '#eef2f5');
  rect(0, -39, 9, 36, '#59626b'); rect(0, -39, 0.3, 36, '#ffc72c'); rect(0, 0, 92, 46, '#6b747d'); rect(33, -28, 34, 14, '#626b74'); rect(-33, -28, 34, 14, '#626b74');
}

export function build(s, root) {
  const f = node(s, root), casting = s.casting; s.casting = false;
  const skyTex = s.painted(4096, 1024, (g, W, H) => paintSky(g, W, H, s.day, 1, s.look.base)), sky = sheet(s, [0, 1].map((e) => Array.from({ length: 65 }, (_, i) => { const a = -0.35 + (i / 64) * (Math.PI + 0.7); return V(170 * Math.cos(a), e ? 78 : -3, -170 * Math.sin(a) + 20); })));
  const uv = []; for (let side = 0; side < 2; side++) for (const e of [0, 1]) for (let i = 0; i <= 64; i++) uv.push(i / 64, e); sky.setVerticesData('uv', uv);
  sky.parent = f; sky.material = s.flat(skyTex); sky.moves = true;
  const land = B.MeshBuilder.CreateGround('land', { width: 240, height: 240 }, s.scene), lm = new B.PBRMaterial('land', s.scene); land.parent = f; land.position.y = -0.04;
  lm.albedoTexture = s.painted(2048, 2048, (g, S) => ground(g, S, s.day, s.look.base)); lm.metallic = 0; lm.roughness = 0.95; lm.environmentIntensity = 0.5; land.material = lm;
  // The parking spot itself is painted more finely, because the camera is close to it
  const pad = B.MeshBuilder.CreateGround('pad', { width: 46, height: 46 }, s.scene), pm = new B.PBRMaterial('pad', s.scene); pad.parent = f; pad.receiveShadows = true; pad.material = pm; pm.metallic = 0; pm.roughness = 0.85; pm.environmentIntensity = 0.5;
  const spot = (g, S = 2048) => {
    let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.fillStyle = '#6b747d'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,26,32' : '225,230,235'},${rnd() * 0.07})`; g.fillRect((i * S) / 9, (k * S) / 9, S / 9, S / 9); }
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,24,28' : '200,208,216'},${rnd() * 0.035})`; g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 12 + rnd() * 70, 6 + rnd() * 26, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(28,33,39,.55)'; g.lineWidth = 3; for (let i = 0; i <= 9; i++) { g.beginPath(); g.moveTo((i * S) / 9, 0); g.lineTo((i * S) / 9, S); g.moveTo(0, (i * S) / 9); g.lineTo(S, (i * S) / 9); g.stroke(); }
    g.fillStyle = (BASE[s.look.base] || BASE['']).trim; g.fillRect(S / 2 - 7, 0, 14, S * 0.72); g.fillRect(S / 2 - 90, S * 0.72, 180, 14);
    g.strokeStyle = '#eef2f5'; g.lineWidth = 7; const e = S * 0.27; g.beginPath(); for (const [x, y] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const cx = S / 2 + x * e, cy = S / 2 + y * e; g.moveTo(cx - x * 120, cy); g.lineTo(cx, cy); g.lineTo(cx, cy - y * 120); } g.stroke();
  };
  pm.albedoTexture = s.painted(2048, 2048, spot);
  const wall = s.mat('#c5ccd3', 0.05, 0.8), dark = s.mat('#2a323b', 0.4, 0.5), roof = s.mat('#33507a', 0.3, 0.55), glassy = s.mat('#17314f', 0.8, 0.1), steel = s.mat('#8c969f', 0.7, 0.35), warm = s.mat('#ffe3a6', 0, 1, 1.5), blue = s.mat('#5c9dff', 0, 1, 2.6), white = s.mat('#fff6e0', 0, 1, 2.6), gold = s.mat('#ffc72c', 0, 0.8, 0.8);
  // Control tower
  const t = node(s, f, [-27, 0, -44]); s.put(s.cyl(17, 3.4, 4.4, 8), t, wall, [0, 8.5, 0]); s.put(s.cyl(1.2, 7.4, 4.2, 8), t, wall, [0, 17.4, 0]); s.put(s.cyl(2.8, 8.2, 6.8, 8), t, glassy, [0, 19.4, 0]); s.put(s.cyl(0.6, 8.8, 8.8, 8), t, roof, [0, 21.1, 0]); s.put(s.cyl(0.25, 7.5, 7.5, 8), t, warm, [0, 18.05, 0]);
  around(8, (a) => s.put(rodOf(s, [3.4 * Math.cos(a + 0.39), 18, 3.4 * Math.sin(a + 0.39)], [4.1 * Math.cos(a + 0.39), 20.9, 4.1 * Math.sin(a + 0.39)], 0.09), t, wall)); s.put(s.cyl(4, 0.08, 0.16), t, steel, [0, 23.4, 0]); s.put(s.ball(0.5, 12), t, s.mat('#ff5d5d', 0, 1, 2.5), [0, 25.5, 0]); s.put(s.box(13, 5, 9), t, wall, [-6, 2.5, -1]); s.put(s.box(13.3, 0.5, 9.3), t, roof, [-6, 5.2, -1]); s.put(s.box(11, 1.2, 0.1), t, glassy, [-6, 3, 3.55]);
  const dish = node(s, t, [-8, 7, -1]); s.put(s.box(4.4, 1.6, 0.25), dish, gold, [0, 0.8, 0]); s.put(s.cyl(1.4, 0.3), dish, steel, [0, -0.6, 0]); s.fuse(dish); dish.getChildMeshes().forEach((x) => { x.moves = true; });
  // Maintenance hangars with curved roofs
  for (const [x, z, open] of [[25, -40, 1], [45, -40, 0], [-52, -40, 0]]) {
    const n = node(s, f, [x, 0, z]), bow = (r) => Array.from({ length: 17 }, (_, i) => { const a = (Math.PI * i) / 16; return [r * Math.cos(a), 3 + (r * 0.62) * Math.sin(a)]; });
    s.put(sheet(s, [7.5, -7.5].map((q) => [[8.6, 0], ...bow(8.6), [-8.6, 0]].map(([a, b]) => V(a, b, q)))), n, roof); s.put(sheet(s, [[...bow(8.4)].map(([a, b]) => V(a, b, 7)), [...bow(8.4)].map(([a]) => V(a, 0, 7))]), n, open ? dark : wall);
    if (open) { for (const y of [6.4]) s.put(s.box(9, 0.25, 0.1), n, warm, [0, y, 7.1]); s.put(s.box(12, 0.2, 0.12), n, warm, [0, 0.2, 7.1]); } else for (let i = -3; i <= 3; i++) s.put(s.box(0.12, 6, 0.1), n, steel, [i * 2, 3, 7.1]); s.put(s.box(6, 0.7, 0.1), n, gold, [0, 7.4, 7.15]);
  }
  // Parked airlifters, far enough away to be simple
  for (const [x, z, r] of [[17, -28, 0.35], [31, -27, 0.35], [-40, -27, -0.35]]) {
    const n = node(s, f, [x, 1.7, z], [0, r, 0]), gray = s.mat('#8d979f', 0.3, 0.5); n.scaling.setAll(1.05);
    s.put(sheet(s, smooth([[5.8, 0.1, 0.05, -0.5], [4.6, 0.75, 0.75, -0.35], [2, 0.88, 0.95, -0.3], [-2, 0.88, 0.95, -0.3], [-4.4, 0.45, 0.4, 0.15], [-6, 0.08, 0.1, 0.4]], 24).map(([z2, rx, ry, y]) => Array.from({ length: 17 }, (_, i) => V(rx * Math.cos(i * 0.3927), y + ry * Math.sin(i * 0.3927), z2)))), n, gray);
    s.put(s.box(15.4, 0.2, 1.6), n, gray, [0, 0.7, 0.2]); s.put(s.box(6, 0.12, 0.9), n, gray, [0, 0.5, -5.4]); s.put(s.box(0.16, 2.7, 1.1), n, gray, [0, 1.7, -5.5], [-0.25, 0, 0]);
    for (const k of [1.95, -1.95, 3.95, -3.95]) { s.put(s.cyl(2.6, 0.5, 0.3), n, dark, [k, 0.45, 1], [Math.PI / 2, 0, 0]); s.put(s.box(0.12, 1.9, 0.05), n, dark, [k, 0.45, 2.35], [0, 0, k]); s.put(s.box(0.12, 1.9, 0.05), n, dark, [k, 0.45, 2.35], [0, 0, k + 1.57]); } for (const k of [1, -1]) s.put(s.cyl(0.3, 1), n, dark, [k * 0.8, -1.2, -0.2], [0, 0, Math.PI / 2]);
  }
  // Lights: blue along the taxiway and ramp, white along the runway
  for (let z = -54; z <= -24; z += 3.3) for (const k of [1, -1]) s.put(s.ball(0.22, 8), f, blue, [k * 4.7, 0.15, z]);
  for (let x = -44; x <= 44; x += 4) if (Math.abs(x) > 5) s.put(s.ball(0.2, 8), f, blue, [x, 0.15, -23.3]);
  for (let x = -112; x <= 112; x += 7) for (const z of [-70.6, -53.4]) s.put(s.ball(0.34, 8), f, white, [x, 0.25, z]);
  for (const x of [21, -21]) { s.put(s.cyl(11, 0.2, 0.34), f, steel, [x, 5.5, -19]); s.put(s.box(3, 0.7, 0.35), f, dark, [x, 11, -19], [0.35, 0, 0]); for (const o of [-1, 0, 1]) s.put(s.box(0.8, 0.5, 0.06), f, white, [x + o * 0.95, 10.93, -18.78], [0.35, 0, 0]); }
  // Windsock
  const pole = node(s, f, [9, 0, -30]); s.put(s.cyl(5, 0.1, 0.16), pole, steel, [0, 2.5, 0]); const sock = node(s, pole, [0, 4.8, 0], [0, 0.4, 0]); for (let i = 0; i < 5; i++) s.put(s.cyl(0.55, 0.62 - i * 0.08, 0.7 - i * 0.08), sock, i % 2 ? wall : s.mat('#ff7a2f', 0, 0.8), [0.45 + i * 0.53, -i * 0.05, 0], [0, 0, -Math.PI / 2 - 0.05 * i]); sock.getChildMeshes().forEach((x) => { x.moves = true; });
  // Cargo waiting to be loaded, a loader and a fuel truck
  s.casting = true; const net = s.mat('#8c8463', 0, 0.9), box = s.mat('#6d7a56', 0.05, 0.8), crate = s.mat('#a98d5c', 0, 0.85);
  for (const [x, z, h, m] of [[-14.6, 1.5, 1.3, box], [-14.6, 4.3, 1.0, crate], [-17.4, 2.2, 1.6, net], [15.2, 4.6, 1.2, crate], [15.2, 7.2, 1.5, box]]) { s.put(s.box(2.2, 0.12, 2.2), f, steel, [x, 0.14, z]); s.put(s.box(1.9, h, 1.9), f, m, [x, 0.2 + h / 2, z]); for (const o of [-0.5, 0.5]) { s.put(s.box(0.07, h + 0.04, 1.96), f, dark, [x + o, 0.2 + h / 2, z]); s.put(s.box(1.96, h + 0.04, 0.07), f, dark, [x, 0.2 + h / 2, z + o]); } }
  const wheel = (n, x, z, d = 0.8) => { for (const k of [1, -1]) s.put(s.cyl(0.32, d), n, dark, [k * x, d / 2, z], [0, 0, Math.PI / 2]); };
  const fuel = node(s, f, [16.5, 0, -11.5], [0, 0.5, 0]); s.put(s.box(2, 0.3, 6.4), fuel, dark, [0, 0.75, 0]); s.put(s.cyl(4.3, 1.8, 1.8, 28), fuel, wall, [0, 1.8, -0.9], [Math.PI / 2, 0, 0]); s.put(s.cyl(0.3, 1.84, 1.84, 28), fuel, gold, [0, 1.8, -0.9], [Math.PI / 2, 0, 0]); s.put(s.box(1.9, 1.5, 1.5), fuel, roof, [0, 1.6, 2.3]); s.put(s.box(1.7, 0.6, 0.06), fuel, glassy, [0, 1.95, 3.06]); for (const z of [2.2, -1, -2.2]) wheel(fuel, 0.85, z);
  const load = node(s, f, [-16.8, 0, -13], [0, -0.45, 0]); s.put(s.box(2.8, 0.35, 7), load, gold, [0, 1.5, 0]); s.put(s.box(2.5, 0.08, 6.6), load, steel, [0, 1.72, 0]); s.put(s.box(1, 1.3, 1.1), load, gold, [-1.7, 1.9, 2.8]); s.put(s.box(0.85, 0.6, 0.06), load, glassy, [-1.7, 2.2, 3.36]); for (const z of [2.2, 0.8, -0.8, -2.2]) wheel(load, 1.05, z, 0.9);
  s.casting = casting; s.fuse(f);
  return { root: f, mats: [sky.material, lm, pm], sky(day) { paintSky(skyTex.getContext(), 4096, 1024, day, 1, s.look.base); skyTex.update(); ground(lm.albedoTexture.getContext(), 2048, day, s.look.base); lm.albedoTexture.update(); spot(pm.albedoTexture.getContext()); pm.albedoTexture.update(); },
    tick(t2, dt, calm) { dish.rotation.y += dt * (calm ? 0.05 : 0.7); sock.rotation.set(0, 0.4 + 0.16 * Math.sin(t2 * 0.5), calm ? -0.1 : -0.1 + 0.05 * Math.sin(t2 * 2.3)); } };
}
