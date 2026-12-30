// Painted backgrounds, ground and props for the side-scrolling levels.
import { TILE, VIEW_H, FLOOR } from './platformer.js';

const W = 1600, LOOKS = {
  morning: { sky: ['#5b9bd1', '#a9d0ea', '#fbe3bd'], sun: [1180, 250, '#fff6da', 46], far: '#8fb0c8', mid: '#6d8c86', near: '#4c6b57', soil: ['#8b6d47', '#5c4630'], top: '#7ea04f', edge: '#a9c56d', box: '#a47a45', boxEdge: '#6e4e29', steel: '#7f8c98', pit: '#6b5130' },
  dusk: { sky: ['#2b2a5a', '#b4557a', '#ffb066'], sun: [420, 330, '#ffe2a6', 60], far: '#6e4470', mid: '#4d3259', near: '#372645', soil: ['#7d5c4c', '#4a3436'], top: '#a07a58', edge: '#d3a271', box: '#8a6248', boxEdge: '#543826', steel: '#8e8291', pit: '#2a1c30' },
  night: { sky: ['#040b1f', '#0a1f45', '#1c3a68'], sun: [1240, 120, '#e8efff', 30], far: '#12284c', mid: '#0d1f3d', near: '#0a182f', soil: ['#3b4657', '#222b3a'], top: '#56647a', edge: '#8393ab', box: '#4a5a72', boxEdge: '#27344a', steel: '#7d8da5', pit: '#050b18' },
};
const rng = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const canvas = (w, h, k, draw) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); draw(g); return c; };

// Hills that join up at both ends, so the picture can repeat.
const ridge = (g, color, base, tall, seed, rough) => {
  const r = rng(seed), waves = Array.from({ length: rough }, (_, i) => [i + 1, r() * 6.28, tall / (i * 0.8 + 1)]);
  g.fillStyle = color; g.beginPath(); g.moveTo(0, VIEW_H);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, base - waves.reduce((t, [n, p, a]) => t + a * Math.sin((x / W) * 6.2832 * n + p), 0) * 0.6);
  g.lineTo(W, VIEW_H); g.fill();
};
const DETAIL = {
  morning(g, P, r) {
    ridge(g, P.near, 420, 26, 91, 4);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = 395 + r() * 24, s = 14 + r() * 20; g.fillStyle = i % 2 ? '#3f5c49' : '#476652'; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(x - s * (0.7 - q * 0.15), y - q * s * 0.6); g.lineTo(x, y - s - q * s * 0.6); g.lineTo(x + s * (0.7 - q * 0.15), y - q * s * 0.6); g.fill(); } }
    for (const x of [260, 980]) { g.fillStyle = '#5b5f55'; for (const d of [-22, 22]) g.fillRect(x + d - 2, 280, 4, 140); g.fillRect(x - 34, 250, 68, 34); g.fillStyle = '#3d4139'; g.fillRect(x - 40, 240, 80, 10); g.fillStyle = '#b9d6e6'; g.fillRect(x - 26, 257, 52, 13); }
  },
  dusk(g, P, r) {
    for (let x = 0; x < W; ) { const w = 70 + r() * 90, h = 70 + r() * 110; if (x + w > W) break; g.fillStyle = r() < 0.5 ? P.near : '#402c4e'; g.fillRect(x, 430 - h, w, h + 110); if (r() < 0.3) { g.beginPath(); g.arc(x + w / 2, 430 - h, w * 0.3, Math.PI, 0); g.fill(); } for (let y = 446 - h; y < 420; y += 30) for (let q = x + 14; q < x + w - 16; q += 26) { g.fillStyle = r() < 0.4 ? '#ffcf7d' : '#2a1d37'; g.fillRect(q, y, 10, 14); } x += w + r() * 20; }
  },
  night(g, P, r) {
    for (let x = 30; x < W - 200; x += 330) { g.fillStyle = P.near; g.beginPath(); g.moveTo(x, 430); g.lineTo(x, 350); g.quadraticCurveTo(x + 110, 270, x + 220, 350); g.lineTo(x + 220, 430); g.fill(); g.fillStyle = '#f7d27a'; g.fillRect(x + 40, 372, 140, 5); g.fillStyle = '#142a4e'; for (let q = 0; q < 5; q++) g.fillRect(x + 42 + q * 28, 380, 24, 50); }
    for (const x of [270, 930, 1560]) { g.fillStyle = '#1b3157'; g.fillRect(x - 2, 210, 4, 230); g.fillStyle = '#fff1c4'; g.fillRect(x - 16, 204, 32, 9); const l = g.createLinearGradient(0, 210, 0, 430); l.addColorStop(0, 'rgba(255,236,180,.22)'); l.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(x - 14, 212); g.lineTo(x + 14, 212); g.lineTo(x + 95, 430); g.lineTo(x - 95, 430); g.fill(); }
  },
};

export class Scenery {
  /** open: hills only, for a view from the air. */
  constructor(look, open = false) {
    const P = (this.P = LOOKS[look]), k = Math.min(2, Math.max(1, devicePixelRatio)); this.look = look;
    const layer = (draw) => canvas(W, VIEW_H, k, draw), r = rng(77);
    this.layers = [
      [0.06, layer((g) => { ridge(g, P.far, 330, 95, 11, 9); if (look === 'morning') { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let x = 0; x <= W; x += 14) g.lineTo(x, 262 + (x % 28 ? 12 : 0)); g.lineTo(W, 0); g.lineTo(0, 0); g.fill(); g.restore(); } })],
      [0.16, layer((g) => ridge(g, P.mid, 385, 48, 29, 6))], [0.34, layer((g) => (open ? ridge(g, P.near, 445, 34, 91, 5) : DETAIL[look](g, P, r)))],
    ];
    this.stars = look === 'night' ? Array.from({ length: 90 }, () => [r(), r() * 0.6, 0.6 + r() * 1.3]) : [];
    const speck = canvas(160, 160, 1, (g) => { for (let i = 0; i < 90; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(r() * 160, r() * 160, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); g.fill(); } });
    this.speck = speck;
  }

  sky(g, cam, w, top) {
    const P = this.P, s = g.createLinearGradient(0, top, 0, FLOOR); P.sky.forEach((c, i) => s.addColorStop([0, 0.6, 1][i], c));
    g.fillStyle = s; g.fillRect(0, top, w, VIEW_H - top);
    g.fillStyle = '#fff'; for (const [x, y, z] of this.stars) g.fillRect(x * w, top + y * (FLOOR - top), z, z);
    const [sx, sy, c, size] = P.sun, x = (sx / W) * w; g.fillStyle = c; g.globalAlpha = 0.25; g.beginPath(); g.arc(x, sy, size * 1.7, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, sy, size, 0, 7); g.fill();
    for (const [speed, img] of this.layers) { let x0 = -((cam * speed) % W); for (; x0 < w; x0 += W) g.drawImage(img, x0, 0, W, VIEW_H); }
  }

  ground(g, s, cam) {
    const P = this.P, high = this.look === 'dusk' && s.y < FLOOR - TILE * 1.5, f = g.createLinearGradient(0, s.y, 0, 560);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(s.x + 5, s.y + 6, s.w, 600);
    f.addColorStop(0, high ? '#b98a66' : P.soil[0]); f.addColorStop(1, high ? '#6f4c46' : P.soil[1]); g.fillStyle = f; g.fillRect(s.x, s.y, s.w, 600);
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, 600); g.clip();
    const x0 = Math.max(s.x, Math.floor(cam / 160) * 160 - 160); for (let x = x0 - (((x0 - s.x) % 160) + 160) % 160; x < Math.min(s.x + s.w, cam + 1500); x += 160) g.drawImage(this.speck, x, s.y + 6);
    if (high) for (let x = s.x + 34; x < s.x + s.w - 50; x += 92) for (let y = s.y + 44; y < 500; y += 80) { g.fillStyle = '#5a3b3c'; g.fillRect(x - 4, y - 4, 40, 46); g.fillStyle = Math.round((x + y) / 7) % 3 ? '#33233a' : '#ffc46b'; g.fillRect(x, y, 32, 38); g.fillStyle = '#5a3b3c'; g.fillRect(x + 14, y, 4, 38); }
    if (this.look === 'night') { g.fillStyle = 'rgba(0,0,0,.22)'; for (let x = s.x + 120; x < s.x + s.w; x += 120) g.fillRect(x, s.y, 2, 300); }
    g.restore();
    g.fillStyle = high ? '#8f654c' : P.top; g.fillRect(s.x - (high ? 5 : 0), s.y, s.w + (high ? 10 : 0), high ? 13 : 9); g.fillStyle = high ? '#e0b184' : P.edge; g.fillRect(s.x - (high ? 5 : 0), s.y, s.w + (high ? 10 : 0), 3);
    if (this.look === 'night' && s.y < FLOOR) for (let x = s.x; x < s.x + s.w - 10; x += 26) { g.fillStyle = '#ffc72c'; g.beginPath(); g.moveTo(x, s.y + 9); g.lineTo(x + 12, s.y + 9); g.lineTo(x + 6, s.y + 18); g.lineTo(x - 6 < s.x ? s.x : x - 6, s.y + 18); g.fill(); }
    if (this.look === 'morning') { g.strokeStyle = P.edge; g.lineWidth = 2; g.beginPath(); for (let x = s.x + 6; x < s.x + s.w - 4; x += 17) { g.moveTo(x, s.y); g.lineTo(x + 3, s.y - 5 - (x % 5)); } g.stroke(); }
  }

  prop(g, s) {
    const P = this.P;
    if (s.thin) {
      const lift = s.kind === 'lift'; g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(s.x + 3, s.y + 5, s.w, s.h);
      g.fillStyle = lift ? '#ffc72c' : P.steel; g.fillRect(s.x, s.y, s.w, s.h); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(s.x, s.y, s.w, 3);
      if (lift) { g.fillStyle = '#1d242c'; for (let x = s.x + 4; x < s.x + s.w - 10; x += 20) { g.beginPath(); g.moveTo(x + 6, s.y + 4); g.lineTo(x + 14, s.y + 4); g.lineTo(x + 8, s.y + 15); g.lineTo(x, s.y + 15); g.fill(); } }
      else { g.strokeStyle = P.steel; g.lineWidth = 3; g.globalAlpha = 0.65; g.beginPath(); for (const x of [s.x + 8, s.x + s.w - 8]) { g.moveTo(x, s.y + s.h); g.lineTo(x, Math.min(FLOOR, s.y + 420)); } g.stroke(); g.globalAlpha = 1; }
      return;
    }
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(s.x + 5, s.y + 5, s.w, s.h - 5);
    if (s.h > s.w * 1.2 || s.w > TILE) {                                  // shipping container
      g.fillStyle = P.box; g.fillRect(s.x, s.y, s.w, s.h); g.fillStyle = P.boxEdge; for (let x = s.x + 7; x < s.x + s.w - 4; x += 11) g.fillRect(x, s.y + 6, 4, s.h - 12);
      g.strokeStyle = P.boxEdge; g.lineWidth = 4; g.strokeRect(s.x + 2, s.y + 2, s.w - 4, s.h - 4);
    } else {                                                              // crate
      g.fillStyle = P.box; g.fillRect(s.x, s.y, s.w, s.h); g.strokeStyle = P.boxEdge; g.lineWidth = 4; g.strokeRect(s.x + 2, s.y + 2, s.w - 4, s.h - 4); g.beginPath(); g.moveTo(s.x + 4, s.y + 4); g.lineTo(s.x + s.w - 4, s.y + s.h - 4); g.moveTo(s.x + s.w - 4, s.y + 4); g.lineTo(s.x + 4, s.y + s.h - 4); g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(s.x, s.y, s.w, 3);
  }
}
