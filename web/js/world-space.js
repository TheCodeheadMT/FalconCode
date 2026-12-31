import { mapReady, traceLand } from './geo.js';
import { fit } from './upgrades.js';
const B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z), E0 = [-7, -19.5, -9];

export function globe(s, r, n = 96) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= n / 2; j++) for (let i = 0; i <= n; i++) {
    const lat = Math.PI / 2 - (j / (n / 2)) * Math.PI, lon = (i / n) * 2 * Math.PI - Math.PI, p = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
    nor.push(...p); pos.push(...p.map((v) => v * r)); uv.push(i / n, 1 - j / (n / 2));
    if (j < n / 2 && i < n) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const m = new B.Mesh('globe', s.scene), d = new B.VertexData(); Object.assign(d, { positions: pos, normals: nor, uvs: uv, indices: idx }); d.applyToMesh(m); return m;
}
// A sphere that glows at its edge, for air and shields.
B.Effect.ShadersStore.rimVertexShader = 'precision highp float;attribute vec3 position,normal;uniform mat4 world,viewProjection;varying vec3 p,n;void main(){vec4 w=world*vec4(position,1.);p=w.xyz;n=mat3(world)*normal;gl_Position=viewProjection*w;}';
B.Effect.ShadersStore.rimFragmentShader = 'precision highp float;uniform vec3 eye,tint;uniform float power,strength;varying vec3 p,n;void main(){float e=max(0.,1.-abs(dot(normalize(eye-p),normalize(n))));gl_FragColor=vec4(tint,strength*pow(e,power));}';
export function halo(s, r, hex, power = 3, strength = 0.8) {
  const m = s.ball(r * 2, 64), a = new B.ShaderMaterial('halo', s.scene, 'rim', { attributes: ['position', 'normal'], uniforms: ['world', 'viewProjection', 'eye', 'tint', 'power', 'strength'], needAlphaBlending: true });
  a.setColor3('tint', B.Color3.FromHexString(hex).toLinearSpace()); a.setFloat('power', power); a.setFloat('strength', strength); a.alphaMode = B.Engine.ALPHA_ADD; a.onBindObservable.add(() => a.getEffect().setVector3('eye', s.scene.activeCamera.globalPosition));
  m.material = a; m.isPickable = false; return m;
}
const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }, sm = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), c = (i, j, k) => hash(X + i, Y + j, Z + k); return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w); };
const fbm = (x, y, z, o) => { let q = 0, a = 0.5; for (let i = 0; i < o; i++) { q += a * noise(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5; } return q; };
function field(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const lat = (0.5 - j / h) * Math.PI, lon = (i / w) * 6.2832, r = Math.cos(lat); img.data.set(fn(r * Math.cos(lon), Math.sin(lat), r * Math.sin(lon)), (j * w + i) * 4); }
  g.putImageData(img, 0, 0); return c;
}

export function build(s) {
  const root = new B.TransformNode('space', s.scene), pos = [], col = [];
  for (let i = 0; i < 2600; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), b = 0.2 + Math.random() ** 5; pos.push(120 * r * Math.cos(a), 120 * u, 120 * r * Math.sin(a)); col.push(b, b * (0.9 + Math.random() * 0.1), b, 1); }
  const stars = new B.Mesh('stars', s.scene), d = new B.VertexData(); d.positions = pos; d.colors = col; d.indices = pos.slice(0, 2600).map((_, i) => i); d.applyToMesh(stars);
  const st = new B.StandardMaterial('stars', s.scene); st.disableLighting = true; st.emissiveColor = B.Color3.White(); st.pointsCloud = true; st.pointSize = 2; stars.material = st; stars.parent = root;
  const spin = new B.TransformNode('spin', s.scene); spin.parent = root; spin.position.set(...E0); spin.rotation.set(-0.62, 0.6, 0.5);
  const earth = globe(s, 15); earth.parent = spin; earth.rotation.y = 0.6;
  const em = new B.PBRMaterial('earth', s.scene); em.metallic = 0; em.roughness = 0.62; em.environmentIntensity = 0.1; em.backFaceCulling = false; em.albedoColor = B.Color3.FromHexString('#17395f').toLinearSpace(); earth.material = em;
  mapReady.then(() => {
    em.albedoColor = B.Color3.White();
    em.albedoTexture = s.painted(2048, 1024, (g, W, H) => {
      const sea = g.createLinearGradient(0, 0, 0, H); [[0, '#3b6a86'], [0.2, '#0e3a68'], [0.5, '#0d4a7d'], [0.8, '#0b355f'], [1, '#6e8ea0']].forEach(([p, c]) => sea.addColorStop(p, c)); g.fillStyle = sea; g.fillRect(0, 0, W, H);
      g.save(); g.shadowColor = 'rgba(70,170,190,.85)'; g.shadowBlur = 22; g.fillStyle = '#2f7f93'; traceLand(g, W, H); g.fill('evenodd'); g.restore();
      const land = g.createLinearGradient(0, 0, 0, H); [[0, '#f2f6f8'], [0.09, '#e3e9ea'], [0.15, '#8d9a7c'], [0.24, '#4f6e42'], [0.33, '#8b8656'], [0.4, '#b89b66'], [0.47, '#5d7a3f'], [0.55, '#3f6b38'], [0.64, '#97855a'], [0.76, '#6d7a4e'], [0.86, '#eef3f5'], [1, '#ffffff']].forEach(([p, c]) => land.addColorStop(p, c));
      g.fillStyle = land; traceLand(g, W, H); g.fill('evenodd');
      g.save(); g.clip('evenodd'); g.globalCompositeOperation = 'overlay'; g.drawImage(field(512, 256, (x, y, z) => { const v = 255 * Math.min(1, Math.max(0, (fbm(x * 5 + 9, y * 5 + 9, z * 5 + 9, 5) - 0.25) * 1.9)); return [v, v, v, 210]; }), 0, 0, W, H); g.restore();
    });
  });
  const clouds = globe(s, 15.16), cm = new B.PBRMaterial('clouds', s.scene); clouds.parent = spin; cm.metallic = 0; cm.roughness = 1; cm.environmentIntensity = 0.15; cm.backFaceCulling = false; cm.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHABLEND; clouds.material = cm;
  cm.albedoTexture = s.painted(1024, 512, (g) => g.drawImage(field(1024, 512, (x, y, z) => { const q = fbm(x * 2 + 40, y * 3 + 7, z * 2 + 3, 3), v = fbm(x * 4 + q * 2.4 + 20, y * 8 + q * 2 + 20, z * 4 + 20, 5); return [255, 255, 255, 235 * sm(Math.min(1, Math.max(0, (v - 0.47) * 4.2)))]; }), 0, 0), true); cm.useAlphaFromAlbedoTexture = true;
  const air = halo(s, 15.6, '#5aa2ff', 4, 0.9); air.parent = root; air.position.set(...E0);
  return { root, earth, clouds, tick: (t, dt) => tick(s, t, dt) };
}

function foilMat(s) {
  if (s.foilM) return s.foilM; const m = (s.foilM = new B.PBRMaterial('foil', s.scene)); m.albedoColor = B.Color3.FromHexString('#e0a640').toLinearSpace(); m.metallic = 0.7; m.roughness = 0.36; m.backFaceCulling = false;
  m.bumpTexture = s.relief(512, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 520; i++) { const x = Math.random() * 512, y = Math.random() * 512, v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},.17)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 70 * (Math.random() - 0.5), y + 70 * Math.random()); g.lineTo(x + 80 * Math.random(), y + 60 * (Math.random() - 0.5)); g.fill(); } }, 1.4); return m;
}

const hexBus = (s, b, { foil, white, dark, steel }, h, y) => {
  s.put(s.cyl(h, 1.5, 1.5, 6), b, foil, [0, y, 0]); for (const k of [1, -1]) s.put(s.cyl(0.1, 1.62, 1.62, 6), b, dark, [0, y + (k * (h + 0.1)) / 2, 0]);
  for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.5236; if (i % 2) s.put(s.box(0.56, h * 0.68, 0.05), b, i === 3 ? white : dark, [0.66 * Math.sin(a), y, 0.66 * Math.cos(a)], [0, a, 0]); s.put(s.cyl(h + 0.1, 0.05), b, steel, [0.77 * Math.sin(a + 0.5236), y, 0.77 * Math.cos(a + 0.5236)]); }
};
const boxBus = (s, b, { foil, white, dark, steel }) => {
  s.put(s.box(1.3, 1.7, 1.2), b, foil); for (const y of [0.9, -0.9]) s.put(s.box(1.42, 0.1, 1.32), b, dark, [0, y, 0]);
  for (const x of [0.68, -0.68]) for (const z of [0.63, -0.63]) s.put(s.box(0.06, 1.8, 0.06), b, steel, [x, 0, z]);
  for (const k of [1, -1]) { s.put(s.box(0.95, 0.6, 0.04), b, white, [0, 0.42, k * 0.62]); s.put(s.box(0.95, 0.5, 0.04), b, dark, [0, -0.35, k * 0.62]); }
};
const bowl = (s, r, depth, n = 48) => B.MeshBuilder.CreateLathe('bowl', { shape: Array.from({ length: 16 }, (_, i) => V((i / 15) * r, depth * (i / 15) ** 2, 0)), tessellation: n, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene);
const rod = (s, a, b, r) => B.MeshBuilder.CreateTube('rod', { path: [V(...a), V(...b)], radius: r, tessellation: 8 }, s.scene);

// What makes each satellite look like its job. All of them point their instruments down at the Earth.
const PAYLOAD = {
  recon(s, b, m) {              // A long telescope with its cover open
    hexBus(s, b, m, 0.9, 0.42); s.put(s.cyl(1.9, 1.12, 1.12, 44), b, m.white, [0, -1.0, 0]);
    for (const y of [-0.3, -0.95, -1.6]) s.put(s.ring(1.13, 0.05, 48), b, m.steel, [0, y, 0]);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4; s.put(s.box(0.05, 1.7, 0.05), b, m.dark, [0.58 * Math.sin(a), -1.0, 0.58 * Math.cos(a)], [0, a, 0]); }
    s.put(s.ring(1.1, 0.09, 48), b, m.dark, [0, -1.95, 0]); s.put(B.MeshBuilder.CreateDisc('lens', { radius: 0.5, tessellation: 44, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), b, s.mat('#12305f', 0.95, 0.03), [0, -1.9, 0], [Math.PI / 2, 0, 0]);
    s.put(s.cyl(0.04, 1.14, 1.14, 44), b, m.foil, [0, -2.3, -0.88], [1.0, 0, 0]); s.put(s.box(0.3, 0.4, 0.3), b, m.foil, [0.62, -0.55, 0.42], [0, 0.9, 0]);
  },
  elint(s, b, m) {              // A wide mesh antenna on a mast, with small listening antennas around it
    hexBus(s, b, m, 1.3, 0.2); s.put(s.cyl(0.9, 0.1), b, m.steel, [0, -0.95, 0]);
    const n = new B.TransformNode('mesh', s.scene); n.parent = b; n.position.set(0, -1.25, 0); n.rotation.x = Math.PI;
    const net = new B.PBRMaterial('net', s.scene); net.albedoColor = B.Color3.FromHexString('#d9a441').toLinearSpace(); net.metallic = 0.6; net.roughness = 0.4; net.alpha = 0.42; net.backFaceCulling = false;
    s.put(bowl(s, 1.95, 0.62), n, net); s.put(s.ring(3.9, 0.04, 72), n, m.steel, [0, 0.62, 0]); for (const q of [0.4, 0.7]) s.put(s.ring(3.9 * q, 0.018, 60), n, m.foil, [0, 0.62 * q * q, 0]);
    for (let i = 0; i < 16; i++) { const a = i * 0.3927; s.put(B.MeshBuilder.CreateTube('rib', { path: Array.from({ length: 9 }, (_, q) => V(1.95 * (q / 8) * Math.cos(a), 0.62 * (q / 8) ** 2, 1.95 * (q / 8) * Math.sin(a))), radius: 0.016, tessellation: 6 }, s.scene), n, m.foil); }
    s.put(s.cyl(1.15, 0.05), n, m.steel, [0, 0.6, 0]); s.put(s.cyl(0.22, 0.2, 0.1), n, m.dark, [0, 1.2, 0]);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, p = new B.TransformNode('comb', s.scene); p.parent = b; p.position.set(0.6 * Math.cos(a), 0.72, 0.6 * Math.sin(a)); p.rotation.set(0, -a, 0); s.put(rod(s, [0, 0, 0], [1.0, 0.42, 0], 0.018), p, m.steel); for (let q = 0; q < 7; q++) s.put(s.cyl(0.62 - q * 0.075, 0.016), p, m.white, [0.25 + q * 0.12, 0.105 + q * 0.05, 0], [Math.PI / 2, 0, 0]); }
  },
  comms(s, b, m) {              // Two folding reflectors with feed horns aimed at them
    boxBus(s, b, m); const face = s.mat('#c9b98f', 0.35, 0.4);
    for (const k of [1, -1]) {
      const n = new B.TransformNode('ref', s.scene); n.parent = b; n.position.set(0, -0.45, k * 1.75); n.rotation.x = Math.PI + k * 0.5;
      s.put(bowl(s, 0.85, 0.24), n, face); s.put(s.ring(1.7, 0.04, 56), n, m.steel, [0, 0.24, 0]);
      for (const x of [0.3, -0.3]) s.put(rod(s, [x, -0.7, k * 0.6], [x, -0.42, k * 1.45], 0.03), b, m.steel);
      for (const x of [-0.36, -0.12, 0.12, 0.36]) s.put(s.cyl(0.32, 0.12, 0.21, 20), b, m.dark, [x, -1.06, k * 0.4], [k * -0.35, 0, 0]);
    }
    for (const x of [-0.42, 0.42]) s.put(s.cyl(0.34, 0.2, 0.32, 24), b, m.white, [x, -1.08, 0]);
  },
  nav(s, b, m) {                // A ring of spiral antennas that broadcast time, and the clocks that keep it
    boxBus(s, b, m); s.put(s.cyl(0.08, 1.7, 1.7, 48), b, m.white, [0, -1.0, 0]); s.put(s.ring(1.68, 0.05, 56), b, m.steel, [0, -1.0, 0]);
    for (const [n, r, o] of [[8, 0.62, 0], [4, 0.24, 0.4]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + o, x = r * Math.cos(a), z = r * Math.sin(a);
      s.put(B.MeshBuilder.CreateTube('helix', { path: Array.from({ length: 49 }, (_, q) => V(x + 0.075 * Math.cos(q * 0.62), -1.04 - q * 0.0145, z + 0.075 * Math.sin(q * 0.62))), radius: 0.013, tessellation: 6 }, s.scene), b, m.foil); s.put(s.cyl(0.74, 0.03), b, m.white, [x, -1.4, z]); s.put(s.cyl(0.04, 0.2), b, m.dark, [x, -1.05, z]); }
    for (const x of [-0.28, 0.28]) { s.put(s.cyl(0.42, 0.3, 0.3, 28), b, m.steel, [x, 0.15, 0.74]); s.put(s.ring(0.31, 0.03, 32), b, s.mat('#8fdcff', 0, 1, 1.4), [x, 0.22, 0.74]); }
  },
};

export function dress(s) {
  const w = s.worlds.space, g = s.gear; w.craft?.dispose();
  const c = (w.craft = new B.TransformNode('craft', s.scene)); c.parent = w.root;
  const foil = foilMat(s), white = s.mat('#868e96', 0.1, 0.55), dark = s.mat('#39414b', 0.7, 0.35), black = s.mat('#0d1117', 0.6, 0.2), steel = s.mat('#a9b2bb', 0.9, 0.25);
  if (!w.cell) { const m = (w.cell = new B.PBRMaterial('cells', s.scene)); m.albedoTexture = s.painted(512, 512, (x) => { x.fillStyle = '#aeb9c6'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { const q = x.createLinearGradient(i * 64, k * 64, i * 64 + 60, k * 64 + 60); q.addColorStop(0, '#122a66'); q.addColorStop(1, '#24489c'); x.fillStyle = q; x.beginPath(); x.roundRect(i * 64 + 2, k * 64 + 2, 60, 60, 9); x.fill(); x.strokeStyle = 'rgba(200,215,235,.35)'; x.lineWidth = 1; for (let l = 1; l < 4; l++) { x.beginPath(); x.moveTo(i * 64 + 2, k * 64 + l * 15 + 2); x.lineTo(i * 64 + 62, k * 64 + l * 15 + 2); x.stroke(); } } }); m.metallic = 0.5; m.roughness = 0.2; m.backFaceCulling = false; m.clearCoat.isEnabled = true; }
  const b = (w.sat = new B.TransformNode('sat', s.scene)); b.parent = c; b.rotation.set(0.25, 0.5, 0.12);
  const m = { foil, white, dark, black, steel }; (PAYLOAD[s.look.satellite] || PAYLOAD.recon)(s, b, m);
  s.put(s.cyl(0.9, 0.02, 0.04), b, steel, [0.45, 1.4, 0.2]); s.put(s.ball(0.07, 8), b, s.mat('#ff5d5d', 0, 1, 3), [0.45, 1.86, 0.2]);
  for (const x of [-0.25, 0.05]) s.put(s.cyl(0.3, 0.2, 0.11, 20), b, black, [x, 1.08, -0.3], [-0.4, 0, x]);
  const wide = g.has('space-panels') ? 4 : 2;
  for (const k of [1, -1]) {
    s.put(s.cyl(0.6, 0.08), b, steel, [k * 1.0, 0, 0], [0, 0, Math.PI / 2]); s.put(s.ball(0.17, 16), b, dark, [k * 1.32, 0, 0]);
    const wing = new B.TransformNode('wing', s.scene); wing.parent = b; wing.position.x = k * 1.42; wing.rotation.x = -0.95;
    s.put(s.cyl(wide * 1.12, 0.035), wing, steel, [k * wide * 0.56, -0.03, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < wide; i++) { s.put(s.box(1.02, 0.035, 1.5), wing, w.cell, [k * (0.55 + i * 1.11), 0, 0], [0, 0, k * (i % 2 ? -0.03 : 0.03)]); for (const z of [0.77, -0.77]) s.put(s.box(1.06, 0.055, 0.03), wing, steel, [k * (0.55 + i * 1.11), 0, z]); }
  }
  w.beam = null;
  if (g.has('space-dish')) {
    const dish = new B.TransformNode('dish', s.scene); dish.parent = b;
    // The comms satellite carries the big dish underneath. The others carry a smaller one on an arm.
    if (s.look.satellite === 'comms') { dish.position.set(0, -1.05, 0); dish.rotation.x = Math.PI; }
    else { dish.position.set(0, 0.25, 1.35); dish.rotation.x = 2.1; dish.scaling.setAll(0.55); s.put(s.box(0.08, 0.08, 0.8), b, steel, [0, 0.25, 0.95]); } s.put(s.cyl(0.3, 0.2), dish, dark, [0, -0.02, 0]);
    s.put(B.MeshBuilder.CreateLathe('l', { shape: Array.from({ length: 18 }, (_, i) => V(i * 0.066, 0.12 + (i * 0.066) ** 2 * 0.36, 0)), tessellation: 48, sideOrientation: B.Mesh.DOUBLESIDE }, s.scene), dish, white);
    s.put(s.ring(2.24, 0.035, 56), dish, steel, [0, 0.575, 0]); for (let i = 0; i < 3; i++) { const a = i * 2.0944; const leg = B.MeshBuilder.CreateTube('leg', { path: [V(0.7 * Math.cos(a), 0.3, 0.7 * Math.sin(a)), V(0, 0.95, 0)], radius: 0.014 }, s.scene); s.put(leg, dish, steel); } s.put(s.cyl(0.14, 0.16, 0.08), dish, s.mat('#b9ccff', 0, 1, 1.5), [0, 0.95, 0]);
    const bm = new B.StandardMaterial('beam', s.scene); bm.disableLighting = true; bm.emissiveColor = B.Color3.FromHexString('#6d95ff'); bm.alpha = 0.08; bm.alphaMode = B.Engine.ALPHA_ADD; bm.backFaceCulling = false; w.beam = bm; s.put(s.cyl(9, 1.7, 0.12, 32), dish, bm, [0, 5.4, 0]);
  }
  w.plumes = [];
  if (g.has('space-thruster')) for (let i = 0; i < 3; i++) {
    const a = i * 2.0944 + 0.3, x = 0.45 * Math.cos(a), z = 0.45 * Math.sin(a); s.put(s.cyl(0.2, 0.3, 0.24, 28), b, dark, [x, 1.05, z]); s.put(s.ring(0.25, 0.035, 28), b, s.mat('#8fdcff', 0, 1, 1.6), [x, 1.16, z]);
    for (const [cw, len, al] of [[0.24, 1.5, 0.22], [0.1, 1, 0.55]]) { const pm = new B.StandardMaterial('plume', s.scene); pm.disableLighting = true; pm.emissiveColor = B.Color3.FromHexString('#62c4ff'); pm.alphaMode = B.Engine.ALPHA_ADD; pm.alpha = al; pm.backFaceCulling = false; const m = s.cyl(len, 0.01, cw, 24); m.moves = true; m.setPivotPoint(V(0, -len / 2, 0)); s.put(m, b, pm, [x, 1.16 + len / 2, z]); w.plumes.push(m); }
  }
  s.fuse(b);
  const two = g.has('space-plane'); w.fleet = [];
  [[0.5, 0, two ? 6 : 2], two && [-0.55, 0.9, 6], g.has('space-polar') && [1.45, 0.25, 8]].forEach((ring, pl) => {
    if (!ring) return; const [x, z, count] = ring;
    const orbit = new B.TransformNode('orbit', s.scene); orbit.parent = c; orbit.position.set(...E0); orbit.rotation.set(x, 0, z); const R = 18.6 + pl * 1.1;
    const line = B.MeshBuilder.CreateLines('path', { points: Array.from({ length: 129 }, (_, i) => V(R * Math.cos((i / 64) * Math.PI), 0, R * Math.sin((i / 64) * Math.PI))) }, s.scene); line.color = B.Color3.FromHexString('#8fb0ff'); line.alpha = 0.28; line.parent = orbit;
    for (let i = 0; i < count; i++) { const n = new B.TransformNode('mini', s.scene); n.parent = orbit; s.put(s.cyl(0.42, 0.34, 0.34, 6), n, foil); for (const k of [1, -1]) s.put(s.box(0.66, 0.02, 0.36), n, w.cell, [k * 0.55, 0, 0], [-0.5, 0, 0]); s.put(s.cyl(0.05, 0.3, 0.1), n, white, [0, -0.25, 0]); s.put(s.ball(0.1, 8), n, s.mat('#cfe0ff', 0, 1, 4), [0, 0.28, 0]); w.fleet.push({ n, R, a: (i / count) * 6.283 + pl, v: [0.06, -0.05, 0.045][pl] }); }
  });
  w.move = fit(s, 'space', c);
  w.links = null;
  if (g.has('space-links')) {
    w.linkPts = () => { c.computeWorldMatrix(true); const p = w.fleet.map((f) => f.n.getAbsolutePosition().clone()); return p.map((q, i) => [q, i % 2 ? p[(i + 1) % p.length] : b.getAbsolutePosition().clone()]); };
    w.links = B.MeshBuilder.CreateLineSystem('links', { lines: w.linkPts(), updatable: true }, s.scene); w.links.color = B.Color3.FromHexString('#ff9d5c'); w.links.alpha = 0.6; const links = w.links; c.onDisposeObservable.add(() => links.dispose());
  }
}

function tick(s, t, dt) {
  const w = s.worlds.space, k = 1 + s.boost * 8, q = s.calm ? 0.1 : 1; w.earth.rotation.y -= dt * 0.006 * q; w.clouds.rotation.y -= dt * 0.009 * q; if (!w.sat) return;
  w.sat.rotation.y = 0.5 + 0.18 * Math.sin(t * 0.2) + s.boost * 0.8; w.sat.position.y = 0.12 * Math.sin(t * 0.5) + s.boost * 0.6;
  for (const f of w.fleet) { f.a += f.v * dt * k * q; f.n.position.set(f.R * Math.cos(f.a), 0, f.R * Math.sin(f.a)); f.n.rotation.y = -f.a; }
  w.move(t, dt); w.plumes.forEach((m, i) => { m.scaling.y = 0.6 + 0.07 * Math.sin(t * 30 + i) + s.boost * 1.4; }); if (w.beam) w.beam.alpha = 0.06 + 0.03 * Math.sin(t * 3) + s.boost * 0.15;
  if (w.links) w.links = B.MeshBuilder.CreateLineSystem('links', { lines: w.linkPts(), instance: w.links });
}
