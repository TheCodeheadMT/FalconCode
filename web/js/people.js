// The cadet as a real character: shape, skeleton and idle movement from files in web/models, made by tools/people.py.
// The uniform is painted here, so every suit, vest color and skin tone works on every person.
import { grain, measure } from './surface.js';
import { weave } from './skins.js';
const B = window.BABYLON, SIZE = 1024;
const at = (file) => new URL('../models/' + file, import.meta.url).href;
const PARTS = { suit: 40, trim: 80, vest: 120, gloves: 160, boots: 200, gear: 240 };

const kept = {};
const picture = async (file) => { const i = new Image(); i.src = at(file); await i.decode(); return i; };
const pixels = (image, size = SIZE) => { const c = new OffscreenCanvas(size, size), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };

/** Fetch a person once. The answer is kept in kept[name].ready, or kept[name].failed. */
export function load(name) {
  if (kept[name]) return kept[name].job;
  const box = (kept[name] = {});
  box.job = (async () => {
    const [bin, cloth, parts, face, skin] = await Promise.all([fetch(at(name + '.bin')).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }), ...['-cloth.webp', '-parts.png', '-face.webp', '-skin.png'].map((f) => picture(name + f))]);
    const n = new DataView(bin).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n))), kind = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u1: Uint8Array, f4: Float32Array };
    const a = Object.fromEntries(Object.entries(head.arrays).map(([k, [from, size, type]]) => [k, new kind[type](bin, 4 + n + from, size)]));
    const pick = (data) => Uint8Array.from({ length: SIZE * SIZE }, (_, i) => data[i * 4]);
    box.ready = { ...head, a, cloth: pick(pixels(cloth)), parts: pick(pixels(parts)), face: pixels(face), skin: pick(pixels(skin)) };
    return box.ready;
  })().catch((e) => { console.warn('Using the simple avatar:', e.message); box.failed = true; return null; });
  return box.job;
}
export const person = (name) => kept[name];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Paint the uniform: each part's color or pattern, times the light and dark of its folds. */
function uniform(g, d, { suit, trim, vest }, camo) {
  const c = new OffscreenCanvas(256, 256), q = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), out = img.data, flat = {};
  if (suit[0] === '#') { q.fillStyle = suit; q.fillRect(0, 0, 256, 256); } else if (suit === 'camo') camo(q); else weave(q, suit);
  const cloth = q.getImageData(0, 0, 256, 256).data; for (const [k, hex] of Object.entries({ trim, vest, gloves: '#2b2f31', boots: '#33302c', gear: '#2a2e31' })) flat[PARTS[k]] = rgb(hex);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, from = flat[d.parts[i]], w = ((y & 255) * 256 + (x & 255)) * 4, k = (d.cloth[i] / 168) * 0.94;
    for (let n = 0; n < 3; n++) out[i * 4 + n] = (from ? from[n] : cloth[w + n]) * k;
    out[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

/** Change the skin tone, and leave the eyes, lips and hair alone. */
function complexion(g, d, hex) {
  if (!d.mean) { const sum = [0, 0, 0]; let n = 0; for (let i = 0; i < SIZE * SIZE; i += 7) { const w = d.skin[i] / 255; n += w; for (let k = 0; k < 3; k++) sum[k] += w * d.face[i * 4 + k]; } d.mean = sum.map((v) => v / n); }
  const img = g.createImageData(SIZE, SIZE), out = img.data, tone = rgb(hex), dim = 0.98 - 0.36 * (tone[1] / 255), to = tone.map((v) => v * dim);   // light skin must not wash out under the hangar lights
  for (let i = 0; i < SIZE * SIZE; i++) { const w = d.skin[i] / 255; for (let k = 0; k < 3; k++) { const v = d.face[i * 4 + k]; out[i * 4 + k] = v * (1 - w) + to[k] * (v / d.mean[k]) ** 0.85 * w; } out[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}

function material(s, name, part, roughness, grained) {
  s.cloths ??= {}; const key = name + part; if (s.cloths[key]) return s.cloths[key];
  const m = new B.PBRMaterial(key, s.scene); m.metallic = 0; m.roughness = roughness;
  m.albedoTexture = new B.DynamicTexture(key, { width: SIZE, height: SIZE }, s.scene, true); m.albedoTexture.anisotropicFilteringLevel = 8;
  m.bumpTexture = new B.Texture(at(name + (part === 'head' ? '-face' : '') + '-bumps.webp'), s.scene); m.bumpTexture.anisotropicFilteringLevel = 8; m.invertNormalMapX = true;
  m.specularIntensity = part === 'head' ? 0.6 : 0.3; m.bumpTexture.level = part === 'head' ? 1 : 0.65;
  if (grained) { grain(s, m, grained); m.detailMap.diffuseBlendLevel = 0.3; m.detailMap.bumpLevel *= 0.5; }
  return (s.cloths[key] = m);
}
const repaint = (m, key, draw) => { if (m.painted === key) return; m.painted = key; draw(m.albedoTexture.getContext()); m.albedoTexture.update(); };

/** Put a loaded person together under a new node. badge(label) gives the material of a patch, or nothing to leave it off. */
export function stand(s, name, look, colors, camo, badge) {
  const d = kept[name].ready, { a } = d, p = new B.TransformNode('pilot', s.scene);
  const sk = new B.Skeleton(name, name, s.scene), bones = []; d.bones.forEach(([n, up, m]) => bones.push(new B.Bone(n, sk, bones[up] || null, B.Matrix.FromArray(m))));
  const body = material(s, name, 'body', 0.95, 'cloth'), head = material(s, name, 'head', 0.52, 'skin');
  repaint(body, JSON.stringify(colors), (g) => uniform(g, d, colors, camo)); repaint(head, look.skin, (g) => complexion(g, d, look.skin));
  for (const [label, from, count] of d.groups) {
    const mat = { body, head }[label] || badge(label); if (!mat) continue;
    let lo = 1e9, hi = 0; for (let i = from; i < from + count; i++) { lo = Math.min(lo, a.index[i]); hi = Math.max(hi, a.index[i]); }
    const cut = (k, n, by) => Float32Array.from(a[k].subarray(lo * n, (hi + 1) * n), (v) => v / by), v = new B.VertexData();
    Object.assign(v, { positions: cut('points', 3, 16000), normals: cut('normals', 3, 127), uvs: cut('uv', 2, 65535), matricesIndices: cut('bones', 4, 1), matricesWeights: cut('weights', 4, 255), indices: Array.from(a.index.subarray(from, from + count), (i) => i - lo) });
    const m = new B.Mesh(label, s.scene); v.applyToMesh(m); m.skeleton = sk; m.numBoneInfluencers = 4; m.moves = true; m.alwaysSelectAsActiveMesh = true;
    const cast = s.casting; if (!{ body, head }[label]) s.casting = false; s.put(m, p, mat); s.casting = cast;
  }
  // Things worn on the head go under this node, placed as if the person stood in the resting pose
  const hat = new B.TransformNode('hat', s.scene), skull = bones.find((b) => b.name === 'Head'); hat.parent = p; hat.rotationQuaternion = new B.Quaternion();
  const rest = bones.map((b, i) => { const m = B.Matrix.FromArray(d.bones[i][2]); return m; }); d.bones.forEach(([, up], i) => { if (up >= 0) rest[i] = rest[i].multiply(rest[up]); });
  const back = B.Matrix.Invert(rest[bones.indexOf(skull)]);
  const move = rest.map(() => ({ q: new B.Quaternion(), t: new B.Vector3(), r: new B.Quaternion(), u: new B.Quaternion() })), one = B.Vector3.One(), still = new B.Vector3(), M = new B.Matrix(), world = rest.map(() => new B.Matrix());
  d.bones.forEach(([, , m], i) => move[i].t.set(m[12], m[13], m[14]));
  p.pose = (t) => {
    const f = (t * d.fps) % d.frames, i = Math.floor(f), j = (i + 1) % d.frames, k = f - i, n = bones.length;
    bones.forEach((b, c) => {
      const o = move[c], from = (q, w) => q.set(a.spin[w] / 32767, a.spin[w + 1] / 32767, a.spin[w + 2] / 32767, a.spin[w + 3] / 32767);
      B.Quaternion.SlerpToRef(from(o.q, (i * n + c) * 4), from(o.r, (j * n + c) * 4), k, o.u);
      if (!c) o.t.set(...[0, 1, 2].map((x) => a.hips[i * 3 + x] * (1 - k) + a.hips[j * 3 + x] * k));
      const m = b.getLocalMatrix(); B.Matrix.ComposeToRef(one, o.u, o.t, m); b.markAsDirty();
      const up = d.bones[c][1]; if (up < 0) world[c].copyFrom(m); else m.multiplyToRef(world[up], world[c]);
    });
    back.multiplyToRef(world[bones.indexOf(skull)], M); M.decompose(still, hat.rotationQuaternion, hat.position);
  };
  p.pose(0); p.hat = hat; p.onDisposeObservable.add(() => sk.dispose());
  return p;
}
