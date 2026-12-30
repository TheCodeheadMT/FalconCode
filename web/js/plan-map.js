// The map on the planning table: made-up terrain, the cadet's plan, and enemy moves during a wargame.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const TINT = { air: '#8fc1ff', space: '#ffd35c', cyber: '#6fe3b4' };
const FOE = '#ff8f7f', RATIO = 0.625, SPAN = [-0.4, 1.4, -0.5, 1.5];       // the part of the world that has terrain
const smooth = (t) => t * t * (3 - 2 * t);

export function noise(seed) {
  const at = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}

/** Shaded land with contour lines, painted once for each scenario. */
function terrain(s) {
  const W = 1080, H = 750, c = document.createElement('canvas'); c.width = W; c.height = H;
  const links = s.links.map((l) => l.map((id) => s.places.find((p) => p.id === id)));
  const g = c.getContext('2d'), img = g.createImageData(W, H), n = noise(s.seed), z = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = SPAN[0] + ((SPAN[1] - SPAN[0]) * i) / W, y = SPAN[2] + ((SPAN[3] - SPAN[2]) * j) / H; let v = -0.52, f = 5, a = 0.52;
    for (let o = 0; o < 5; o++) { v += (n(x * f + 40, y * RATIO * f + 40) - 0.35) * a; f *= 2.1; a *= 0.5; }
    for (const p of s.places) { const d = Math.hypot(x - p.x, (y - p.y) * RATIO); v += p.kind === 'sea' ? -0.9 * Math.exp(-((d / 0.13) ** 2)) : 0.62 * Math.exp(-((d / 0.12) ** 2)); }
    let join = 0; for (const [a, b] of links) { const ax = a.x, ay = a.y * RATIO, ux = b.x - ax, uy = b.y * RATIO - ay, t = Math.max(0, Math.min(1, ((x - ax) * ux + (y * RATIO - ay) * uy) / (ux * ux + uy * uy))); join = Math.max(join, Math.exp(-((Math.hypot(x - ax - ux * t, y * RATIO - ay - uy * t) / 0.09) ** 2))); } v += join * 0.5;
    const edge = Math.max(Math.abs(x - 0.5) / 0.9, Math.abs(y - 0.5)); z[j * W + i] = v - Math.max(0, edge - 0.72) * 5;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, v = z[k], r = z[k + (i < W - 1 ? 1 : 0)], d = z[k + (j < H - 1 ? W : 0)], o = k * 4; let c;
    if (v > 0) { const light = 1 + Math.max(-0.4, Math.min(0.5, (v - r + v - d) * 9)), h = Math.min(1, v * 1.5); c = [34 + 44 * h, 66 + 50 * h, 92 + 46 * h].map((q) => q * light); if (Math.floor(v / 0.09) !== Math.floor(r / 0.09) || Math.floor(v / 0.09) !== Math.floor(d / 0.09)) c = c.map((q) => q * 1.28 + 8); }
    else { const h = Math.max(-1, v * 2.2); c = [10 + 8 * (1 + h), 32 + 20 * (1 + h), 62 + 32 * (1 + h)]; }
    if (v > 0 !== r > 0 || v > 0 !== d > 0) c = [158, 200, 232];
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}

/** Returns the map element. set() changes the plan it shows, and game puts a wargame on it. */
export function planMap(s, art) {
  const el = document.createElement('div'); el.className = 'arena plan-map'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Map of ${s.places.map((p) => p.name).join(', ')}`);
  const cv = document.createElement('canvas'); el.append(cv); const g = cv.getContext('2d'), land = terrain(s), spot = Object.fromEntries(s.places.map((p) => [p.id, p]));
  const enemy = s.places.find((p) => p.kind === 'enemy'), base = s.places.find((p) => p.kind === 'base'), others = s.places.filter((p) => p !== enemy && p !== base), goals = [others[0], others[1] || others[0], enemy];
  let order = null, clock = 0, W = 0, H = 0, k = 1, ox = 0, oy = 0, raf = 0, last = 0, on = true; const map = { el, art, game: null };
  const X = (x) => ox + x * k, Y = (y) => oy + y * k * RATIO;
  const size = () => { const r = el.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; cv.width = W * q; cv.height = H * q; g.setTransform(q, 0, 0, q, 0, 0); k = Math.min(W, H / RATIO); ox = (W - k) / 2; oy = (H - k * RATIO) / 2; draw(); };
  const curve = (a, b, bend = 0.16) => { const x = X(a.x), y = Y(a.y), u = X(b.x), v = Y(b.y), cx = (x + u) / 2 + (v - y) * bend, cy = (y + v) / 2 - (u - x) * bend; return (t) => [(1 - t) ** 2 * x + 2 * t * (1 - t) * cx + t * t * u, (1 - t) ** 2 * y + 2 * t * (1 - t) * cy + t * t * v]; };
  const trace = (f, a, b) => { g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...f(a + ((b - a) * i) / 40)); g.stroke(); };
  function tag(text, x, y, ink = '#eef3fa', back = 'rgba(6,18,36,.88)', big = 15) {
    g.font = `600 ${big}px Barlow, sans-serif`; const w = g.measureText(text).width + 14, h = big + 10; x = Math.max(4, Math.min(W - w - 4, x - w / 2)); y = Math.max(4, Math.min(H - h - 4, y));
    g.fillStyle = back; g.beginPath(); g.roundRect(x, y, w, h, 4); g.fill(); g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, x + 7, y + h / 2 + 1);
  }
  function route(domain, i) {
    const to = goals[i], c = TINT[domain], from = domain === 'space' ? { x: to.x + 0.05, y: -0.02 } : base, f = domain === 'air' ? curve(from, to, 0.2) : domain === 'space' ? curve(from, to, 0) : (t) => { const m = (from.x + to.x) / 2, legs = [[from.x, from.y], [m, from.y], [m, to.y], [to.x, to.y]], q = Math.min(2.999, t * 3), n = Math.floor(q), a = legs[n], b = legs[n + 1]; return [X(a[0] + (b[0] - a[0]) * (q - n)), Y(a[1] + (b[1] - a[1]) * (q - n))]; };
    g.strokeStyle = c; g.lineWidth = 3; g.setLineDash(domain === 'air' ? [] : domain === 'space' ? [2, 7] : [10, 6]); g.lineCap = 'round'; g.lineDashOffset = calm ? 0 : -clock * 22; trace(f, 0, 1); g.setLineDash([]);
    const go = calm ? 0.55 : (clock * 0.16 + i * 0.31) % 1, [x, y] = f(go), [u] = f(Math.min(1, go + 0.02));
    if (domain === 'air') { const p = map.art?.craft; if (p) { const w = Math.min(170, k * 0.19), h = (w * p.h) / p.w; g.save(); g.translate(x, y); if (u < x) g.scale(-1, 1); g.drawImage(p.img, -w / 2, -h / 2, w, h); g.restore(); } else { g.fillStyle = c; g.beginPath(); g.moveTo(x + 13, y); g.lineTo(x - 11, y - 9); g.lineTo(x - 6, y); g.lineTo(x - 11, y + 9); g.fill(); } }
    else if (domain === 'space') { const [a, b] = f(0.12); g.fillStyle = c; g.fillRect(a - 6, b - 6, 12, 12); g.fillRect(a - 26, b - 4, 16, 8); g.fillRect(a + 10, b - 4, 16, 8); }
    else { g.fillStyle = c; g.fillRect(x - 6, y - 6, 12, 12); }
    const [nx, ny] = f(domain === 'space' ? 0.45 : 0.5); g.fillStyle = '#061224'; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.arc(nx, ny, 13, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '700 16px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, nx, ny + 1);
  }
  function battle(w) {
    if (w.over) return; const m = w.moves[w.at], a = spot[m.from], b = spot[m.to], f = curve(a, b, -0.18), [lo, hi] = w.zone;
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,143,127,.55)'; g.lineWidth = 4; trace(f, 0, 1); g.strokeStyle = '#ffc72c'; g.lineWidth = 13; trace(f, lo, hi);
    const [zx, zy] = f((lo + hi) / 2); tag('Send now', zx, zy + 16, '#2a1e00', '#ffc72c', 14);
    if (w.t > 0 || w.sent) {
      const at = w.sent?.x ?? w.x, inside = at >= lo && at <= hi, [x, y] = f(at); g.fillStyle = w.sent && !w.sent.none && w.results.at(-1) === 'stopped' ? '#6fe3b4' : FOE; g.strokeStyle = '#fff'; g.lineWidth = inside ? 4 : 2; const r = inside && !w.sent ? 15 : 12;
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill(); g.stroke();
      if (w.sent) { const q = 1.5 - w.wait; if (!calm) { g.globalAlpha = Math.max(0, 1 - q / 1.2); g.beginPath(); g.arc(x, y, 14 + q * 50, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    }
    tag(m.text, X(a.x), Y(a.y) + 34, '#2b0a05', FOE, 16);
  }
  function draw() {
    if (!W) return; g.fillStyle = '#0a2340'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
    g.drawImage(land, X(SPAN[0]), Y(SPAN[2]), k * (SPAN[1] - SPAN[0]), k * RATIO * (SPAN[3] - SPAN[2]));
    g.strokeStyle = 'rgba(169,205,255,.13)'; g.lineWidth = 1; g.beginPath(); const step = k / 10; for (let x = ((ox % step) + step) % step; x < W; x += step) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = ((oy % step) + step) % step; y < H; y += step) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    if (order && !map.game) order.forEach(route);
    for (const p of s.places) {
      const x = X(p.x), y = Y(p.y), foe = p.kind === 'enemy'; g.fillStyle = foe ? FOE : p.kind === 'base' ? '#8fc1ff' : '#fff'; g.strokeStyle = '#061224'; g.lineWidth = 3; g.beginPath();
      if (foe) { g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y); g.closePath(); } else if (p.kind === 'base') g.rect(x - 11, y - 9, 22, 18); else g.arc(x, y, 8, 0, 7);
      g.stroke(); g.fill(); tag(p.name, x, foe && map.game ? y - 44 : y + 16);
    }
    if (map.game) battle(map.game);
  }
  map.set = (next) => { order = next; draw(); };
  map.tick = (dt) => { clock += dt; if (map.game) { map.game.step(dt); map.onStep?.(); } draw(); };
  const loop = (now) => { if (!on) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (map.game || order) map.tick(dt); };
  const watch = new ResizeObserver(size); watch.observe(el); raf = requestAnimationFrame(loop);
  map.redraw = draw; map.stop = () => { on = false; cancelAnimationFrame(raf); watch.disconnect(); };
  return map;
}
