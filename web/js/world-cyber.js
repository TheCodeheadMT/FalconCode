import { isLand, mapReady } from './geo.js';
import { globe, halo } from './world-space.js';
import { fit } from './upgrades.js';
const B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z), R = 3.1, Y = 3.9;
const at = ([lat, lon], r = R) => { const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180; return V(r * Math.cos(a) * Math.cos(o), r * Math.sin(a), r * Math.cos(a) * Math.sin(o)); };
const glowMat = (s, hex, alpha = 1) => { const m = new B.StandardMaterial('g', s.scene); m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString(hex); m.alpha = alpha; m.backFaceCulling = false; if (alpha < 1) m.alphaMode = B.Engine.ALPHA_ADD; return m; };
const LEVEL = { access: '#ffc72c', located: '#dbe8ff', unknown: '#8094b0' };

export function build(s) {
  const root = new B.TransformNode('cyber', s.scene), w = { root };
  // The projector table the globe floats above
  const steel = s.mat('#2a3a52', 0.85, 0.28), rim = s.mat('#5c9dff', 0, 1, 1.3), dim = s.mat('#1d4f9e', 0, 1, 0.8);
  s.put(s.cyl(0.3, 5.6, 6.1, 72), root, steel, [0, 0.15, 0]); s.put(s.cyl(0.22, 4.4, 5.0, 72), root, steel, [0, 0.4, 0]); s.put(s.ring(5.7, 0.045, 96), root, rim, [0, 0.31, 0]); s.put(s.ring(4.35, 0.03, 96), root, rim, [0, 0.52, 0]);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; s.put(s.box(0.05, 0.03, i % 4 ? 0.12 : 0.26), root, i % 4 ? dim : rim, [2.62 * Math.sin(a), 0.33, 2.62 * Math.cos(a)], [0, a, 0]); }
  const cone = s.put(s.cyl(1.4, 5.2, 3.2, 72), root, glowMat(s, '#1d5cb8', 0.09), [0, 1.2, 0]); cone.isPickable = false;
  const floor = B.MeshBuilder.CreateGround('grid', { width: 60, height: 60 }, s.scene); floor.parent = root;
  floor.material = s.flat(s.painted(1024, 1024, (g, S) => { g.fillStyle = '#020a1a'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); for (let i = 1; i < 12; i++) { g.strokeStyle = `rgba(92,157,255,${0.2 - i * 0.015})`; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 50 + i * 38, 0, 6.2832); g.stroke(); } for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832; g.strokeStyle = 'rgba(92,157,255,.07)'; g.beginPath(); g.moveTo(60 * Math.cos(a), 60 * Math.sin(a)); g.lineTo(500 * Math.cos(a), 500 * Math.sin(a)); g.stroke(); } }));
  s.fuse(root);
  const spin = (w.spin = new B.TransformNode('spin', s.scene)); spin.parent = root; spin.position.y = Y; spin.rotation.set(0, 0, 0);
  const sea = globe(s, R * 0.985); sea.parent = spin; const sm = new B.PBRMaterial('sea', s.scene); sm.albedoColor = B.Color3.FromHexString('#071d42').toLinearSpace(); sm.metallic = 0.4; sm.roughness = 0.35; sm.backFaceCulling = false; sea.material = sm;
  const lines = []; for (let lat = -60; lat <= 60; lat += 30) lines.push(Array.from({ length: 73 }, (_, i) => at([lat, i * 5 - 180], R * 0.99))); for (let lon = -180; lon < 180; lon += 30) lines.push(Array.from({ length: 33 }, (_, i) => at([i * 5 - 80, lon], R * 0.99)));
  const grat = B.MeshBuilder.CreateLineSystem('grat', { lines }, s.scene); grat.color = B.Color3.FromHexString('#5c9dff'); grat.alpha = 0.13; grat.parent = spin;
  const air = halo(s, R * 1.07, '#4a90ff', 2.6); air.parent = root; air.position.y = Y;
  mapReady.then(() => {   // Land is a field of small hexagons
    const hex = B.MeshBuilder.CreateDisc('hex', { radius: 0.03, tessellation: 6, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), N = 24000, mats = [], m = new B.Matrix(), q = new B.Quaternion(); hex.parent = spin; hex.material = glowMat(s, '#5b8fd6'); w.land = hex.material;
    for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, lat = (Math.asin(y) * 180) / Math.PI, lon = ((i * 137.50776) % 360) - 180; if (!isLand(lat, lon)) continue; const p = at([lat, lon]), n = p.normalizeToNew(); B.Quaternion.FromUnitVectorsToRef(B.Axis.Z, n, q); B.Matrix.ComposeToRef(B.Vector3.OneReadOnly, q, p, m); mats.push(...m.asArray()); }
    if (mats.length) hex.thinInstanceSetBuffer('matrix', new Float32Array(mats), 16, true); else hex.setEnabled(false);
  });
  w.tick = (t, dt) => tick(s, t, dt);
  return w;
}

const arcOf = (a, b) => { const p = at(a), q = at(b), ang = Math.acos(Math.min(1, B.Vector3.Dot(p, q) / R / R)), lift = 0.12 + ang * 0.32; return Array.from({ length: 41 }, (_, i) => { const k = i / 40, v = p.scale(Math.sin((1 - k) * ang)).add(q.scale(Math.sin(k * ang))).normalize(); return v.scale(R * (1 + lift * Math.sin(Math.PI * k) * 0.55)); }); };

export function dress(s) {
  const w = s.worlds.cyber, g = s.gear; w.kit?.dispose(); w.over?.dispose(); w.deck?.dispose();
  const k = (w.kit = new B.TransformNode('kit', s.scene)), o = (w.over = new B.TransformNode('over', s.scene)); k.parent = w.spin; o.parent = w.root; o.position.y = Y;
  const steel = s.mat('#34507a', 0.85, 0.25), green = s.mat('#5c9dff', 0, 1, 1.8), warm = s.mat('#ffc72c', 0, 1, 1.8); w.pulses = []; w.rings = []; w.beacons = [];
  const mark = (pos, hex, size, beam) => {
    const n = new B.TransformNode('node', s.scene); n.parent = k; n.position = at(pos); n.rotationQuaternion = B.Quaternion.FromUnitVectorsToRef(B.Axis.Y, n.position.normalizeToNew(), new B.Quaternion());
    const mt = glowMat(s, hex); s.put(s.cyl(0.02, size, size, 6), n, mt, [0, 0.015, 0]); const r = s.put(s.ring(size * 2, 0.014, 32), n, mt, [0, 0.02, 0]); w.beacons.push({ r, o: Math.random() * 3 });
    if (beam) s.put(s.cyl(beam, 0.01, 0.035, 8), n, glowMat(s, hex, 0.6), [0, beam / 2, 0]); return n;
  };
  if (s.home) mark(s.home, '#f0f5ff', 0.13, 0.7);
  let open = []; w.tags = [];
  // With many networks open, draw each link thinner and fainter so the globe stays readable.
  const busy = (s.networks || []).filter((x) => s.levelOf(x) === 'access').length > 9;
  for (const net of s.networks || []) {
    const level = s.levelOf(net), hex = LEVEL[level], c = B.Color3.FromHexString(hex);
    net.nodes.forEach((p, i) => {
      if (level === 'unknown') { const n = mark(p, hex, 0.045, 0); n.getChildMeshes().forEach((m) => { m.visibility = 0.35; }); return; }
      mark(p, hex, 0.085, level === 'access' ? 0.4 : 0.18); if (level !== 'access') return;
      const from = i ? net.nodes[i - 1] : s.home, path = arcOf(from, p), tube = B.MeshBuilder.CreateTube('arc', { path, radius: busy ? 0.008 : 0.012, tessellation: 6 }, s.scene); s.put(tube, k, glowMat(s, hex, busy ? 0.3 : 0.75));
      for (const off of busy ? [0] : [0, 0.5]) w.pulses.push({ m: s.put(s.ball(0.065, 8), k, s.mat('#e2edff', 0, 1, 2)), p: path, o: off + i * 0.2, v: 0.35 }); open.push(p);
    });
    if (level === 'access') {
      const tx = s.painted(512, 96, (x, W, H) => { x.clearRect(0, 0, W, H); x.font = '600 54px "Barlow Condensed"'; const tw = x.measureText(net.name).width + 44; x.fillStyle = 'rgba(4,18,44,.88)'; x.fillRect((W - tw) / 2, 8, tw, H - 16); x.fillStyle = '#5c9dff'; x.fillRect((W - tw) / 2, 8, 6, H - 16); x.fillStyle = '#f0f5ff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(net.name, W / 2 + 3, H / 2 + 2); }, true);
      const m = new B.StandardMaterial('tag', s.scene); m.disableLighting = true; m.emissiveTexture = tx; m.diffuseTexture = tx; m.useAlphaFromDiffuseTexture = true; m.backFaceCulling = false; const pl = B.MeshBuilder.CreatePlane('tag', { width: 2.1, height: 0.394 }, s.scene); s.put(pl, k, m, at(net.nodes[0], R + 0.62).asArray()); pl.billboardMode = B.Mesh.BILLBOARDMODE_ALL; w.tags.push([pl, B.Vector3.Normalize(at(net.nodes[0]))]); pl.alphaIndex = 1000; k.onDisposeObservable.add(() => { tx.dispose(); m.dispose(); });
    }
  }
  if (g.has('cyber-swarm') && open.length > 2) open.slice(0, 15).forEach((p, i) => { const l = B.MeshBuilder.CreateLines('mesh', { points: arcOf(p, open[(i + 2) % Math.min(15, open.length)]) }, s.scene); l.color = B.Color3.FromHexString('#a9cdff'); l.alpha = busy ? 0.16 : 0.35; l.parent = k; });
  if (g.has('cyber-cipher')) [7.7, 8.15, 8.6].forEach((d, i) => { const r = new B.TransformNode('ring', s.scene); r.parent = o; r.rotation.set(0.32 + 0.12 * i, 0, 0.28 - 0.3 * i); s.put(s.ring(d, 0.028, 128), r, i === 1 ? warm : green); for (let n = 0; n < 26; n++) { const a = (n / 26) * 6.2832; s.put(s.box(0.035, n % 13 ? 0.1 : 0.26, 0.14), r, n % 13 ? steel : green, [(d / 2) * Math.cos(a), 0, (d / 2) * Math.sin(a)], [0, -a, 0]); } w.rings.push(r); });
  w.deck = new B.TransformNode('deck', s.scene); w.deck.parent = w.root; w.move = fit(s, 'cyber', { globe: k, over: o, floor: w.deck, R });
  w.shell = null;
  if (g.has('cyber-firewall')) { w.shell = s.put(B.MeshBuilder.CreateIcoSphere('shell', { radius: R * 1.17, subdivisions: 5 }, s.scene), o, s.wire('#8ab8ff', 0.12)); const h = halo(s, R * 1.18, '#5c9dff', 4); h.parent = o; }
  w.sweep = null;
  if (g.has('cyber-scanner')) { w.sweep = s.put(s.ring(2, 0.012, 128), o, glowMat(s, '#b4d2ff', 0.9)); }
  w.agents = []; const n = (g.has('cyber-analyst') ? 4 : 0) + (g.has('cyber-swarm') ? 5 : 0);
  for (let i = 0; i < n; i++) {
    const a = new B.TransformNode('agent', s.scene); a.parent = o; s.put(s.ball(0.2, 20), a, s.mat('#dfe9ec', 0.3, 0.2)).scaling.set(1, 0.7, 1.35); s.put(s.ball(0.12, 16), a, warm, [0, 0.01, 0.09]).scaling.set(1.15, 0.5, 0.6);
    for (const q of [1, -1]) { s.put(s.box(0.24, 0.012, 0.1), a, steel, [q * 0.2, 0, -0.02], [0, q * 0.3, q * 0.15]); s.put(s.box(0.02, 0.03, 0.12), a, green, [q * 0.32, 0.02, -0.05]); }
    w.agents.push({ a, tilt: 0.35 + (i % 4) * 0.42, node: i * 1.1, o: (i / n) * 6.283, v: i % 2 ? 0.26 : -0.2, r: R * 1.27 + (i % 3) * 0.12 });
  }
}

function tick(s, t, dt) {
  const w = s.worlds.cyber, k = dt * (1 + s.boost * 5) * (s.calm ? 0.15 : 1), p = (w.phase = (w.phase || 0) + k); w.spin.rotation.y += k * 0.05;
  if (w.land) w.land.emissiveColor = B.Color3.Lerp(B.Color3.FromHexString('#5b8fd6'), B.Color3.FromHexString('#cfe0ff'), Math.min(1, s.boost * 0.7));
  for (const u of w.pulses || []) { const f = ((p * u.v + u.o) % 1) * (u.p.length - 1), i = Math.floor(f); B.Vector3.LerpToRef(u.p[i], u.p[i + 1], f - i, u.m.position); }
  for (const b of w.beacons || []) { const f = (p * 0.5 + b.o) % 1; b.r.scaling.setAll(0.6 + f * 1.1); b.r.visibility = Math.min(b.r.visibility, 1); }
  (w.rings || []).forEach((r, i) => r.rotate(B.Axis.Y, k * (0.22 + i * 0.1) * (i % 2 ? -1 : 1), B.Space.LOCAL)); if (w.shell) w.shell.rotation.y = p * 0.05;
  if (w.sweep) { const a = Math.sin(p * 0.7) * 1.45; w.sweep.position.y = R * 1.03 * Math.sin(a); const q = R * 1.03 * Math.cos(a); w.sweep.scaling.set(q, 1, q); }
  w.move?.(t, dt);
  if (w.tags?.length) {     // Name only the networks that face the camera.
    const m = w.kit.getWorldMatrix(), eye = s.cam.globalPosition.subtract(w.spin.getAbsolutePosition()).normalize(), lim = w.tags.length > 9 ? 0.72 : 0.3;
    for (const [pl, n] of w.tags) pl.setEnabled(B.Vector3.Dot(B.Vector3.TransformNormal(n, m), eye) > lim);
  }
  for (const g of w.agents || []) { const a = g.o + p * g.v, pos = V(g.r * Math.cos(a), g.r * Math.sin(a) * Math.sin(g.tilt), g.r * Math.sin(a) * Math.cos(g.tilt)), c = Math.cos(g.node), q = Math.sin(g.node), old = g.a.position.clone(); g.a.position.set(pos.x * c - pos.z * q, pos.y, pos.x * q + pos.z * c); if (B.Vector3.DistanceSquared(old, g.a.position) > 1e-9) g.a.lookAt(g.a.position.scale(2).subtract(old).add(V(0, 0, 0))); }
}
