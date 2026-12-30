// Draws the three Phase 1 games and reads the keyboard, mouse and touch. The rules are in phase1.js.
import { h, sound } from './ui.js';
import { Sparks, arena, calm } from './games.js';
import { bindings, hint } from './controls.js';
import { Scenery } from './scenery.js';
import { noise } from './plan-map.js';
import { ARC, BLAST, CELL, CLOSE, COLS, FAR, FUSE, GAMES, NEAR, PLANET, RADAR, READY, RING, ROWS, SCAN, SOFT, ZONE } from './phase1.js';

const HEAD = '"Barlow Condensed"', GOLD = '#ffc72c', RED = '#ff8f7f', GOOD = '#6fe3b4', BLUE = '#8fc1ff', TAU = Math.PI * 2;
/** The name of each control in each game. */
export const KEYS = {
  air: { left: 'Slow down', right: 'Speed up', up: 'Climb', down: 'Descend', jump: 'Drop supplies', pause: 'Pause' },
  space: { left: 'Turn back', right: 'Speed ahead', up: 'Higher orbit', down: 'Lower orbit', jump: 'Release a satellite', pause: 'Pause' },
  cyber: { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', jump: 'Hold to map a node', pause: 'Pause' },
};
export const MOUSE = { air: 'The aircraft follows the mouse, and a click drops supplies.', space: 'The launch vehicle follows the mouse, and a click releases a satellite.', cyber: 'The probe follows the mouse. Hold the mouse button to map a node.' };
const TOUCH = { air: 'Drop', space: 'Release', cyber: 'Hold to map' };
const HURT = { gun: 'Hit by gunfire.', ground: 'You clipped the ground.', hard: 'That landing was too hard. Come around again.', past: 'You flew past the runway. Come around again.', end: 'You ran off the runway. Come around again.', junk: 'Debris hit you.', missile: 'A missile hit you.', seen: 'They saw you. The probe is back at its last safe place.' };
const NEWS = {
  air: { good: 'On target.', taken: 'The enemy took that crate.', miss: 'Missed the site.', radar: 'Radar can see you. Get lower.', touch: 'Smooth landing. Braking now.' },
  space: { land: 'Satellite in place.', good: 'Site covered.', miss: 'Debris destroyed the satellite.', warn: 'Missile warning. Change your path.' },
  cyber: { good: 'Node mapped.', warn: 'They can see you. Get behind a wall.', enough: 'You can return to the gateway now, or map the rest first.' },
};

const pill = (g, text, x, y, back, ink, size = 16) => { g.font = `700 ${size}px ${HEAD}`; const w = g.measureText(text).width + 14; g.fillStyle = back; g.beginPath(); g.roundRect(x - w / 2, y - size, w, size + 7, 4); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, x, y + 1); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const pic = (g, p, x, y, wide) => { const w = wide, t = (wide * p.h) / p.w; g.drawImage(p.img, x - w / 2, y - t / 2, w, t); };
const paint = (w, t, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = t; draw(c.getContext('2d'), c); return c; };

// ---------- Airlift ----------
function airView(w, art, tags, look) {
  const scene = new Scenery(['morning', 'night', 'dusk'][w.at], true), P = scene.P, H = 540, Y = (y) => H - y; let cam = 0;
  return {
    wide: 860, size: (W, hgt) => Math.max(hgt / H, W / 1500), world: (x, y, W, hgt, k) => ({ x: x / k + cam, y: (hgt - y) / k }),
    draw(g, W, hgt, k, t) {
      const wide = W / k, top = hgt / k - H; g.save(); g.scale(k, k); g.translate(0, top); cam = w.x - wide * 0.27;
      scene.sky(g, Math.max(0, cam), wide, -top); g.translate(-cam, 0); const near = (x, m = 200) => x > cam - m && x < cam + wide + m;
      // The radar line: above it, every gun in the area can see the aircraft.
      if (w.x < w.start) { const hot = w.y > RADAR; g.fillStyle = hot ? 'rgba(255,90,77,.16)' : 'rgba(255,90,77,.07)'; g.fillRect(cam, -top, wide, Y(RADAR) + top); g.strokeStyle = '#ff6a5c'; g.lineWidth = 2; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(cam, Y(RADAR)); g.lineTo(cam + wide, Y(RADAR)); g.stroke(); g.setLineDash([]); pill(g, 'Radar sees you above this line', cam + wide - 130, Y(RADAR) - 8, 'rgba(60,8,4,.85)', '#ffd9d3', 15); }
      const soil = g.createLinearGradient(0, Y(230), 0, H); soil.addColorStop(0, P.soil[0]); soil.addColorStop(1, P.soil[1]); g.fillStyle = soil; g.beginPath(); g.moveTo(cam - 10, H); for (let x = cam - 10; x <= cam + wide + 10; x += 10) g.lineTo(x, Y(w.land(x))); g.lineTo(cam + wide + 10, H); g.fill();
      g.strokeStyle = P.top; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); for (let x = cam - 10; x <= cam + wide + 10; x += 10) g.lineTo(x, Y(w.land(x)) + 3); g.stroke(); g.strokeStyle = P.edge; g.lineWidth = 3; g.stroke();
      if (near(w.start, 1700)) {
        g.fillStyle = '#3a424d'; g.fillRect(w.start, Y(50) - 5, w.end - w.start, 16); g.fillStyle = '#fff'; for (let x = w.start + 20; x < w.end - 60; x += 90) g.fillRect(x, Y(50) - 1, 46, 4);
        for (let x = w.start; x <= w.end; x += 100) { g.fillStyle = x > w.end - 350 ? '#ff6a5c' : '#fff1b8'; g.fillRect(x - 3, Y(50) - 11, 6, 7); } pill(g, 'Runway', w.start + 70, Y(50) - 26, GOLD, '#002554', 18);
      }
      w.sites.forEach((s, i) => {
        if (!near(s.x)) return; const c = s.done ? GOOD : s.guarded ? RED : BLUE, y = Y(s.y); g.fillStyle = s.guarded ? 'rgba(255,90,77,.5)' : s.done ? 'rgba(111,227,180,.6)' : 'rgba(143,193,255,.6)'; g.fillRect(s.x - ZONE, y - 4, ZONE * 2, 10); g.fillStyle = c; for (const d of [-ZONE, ZONE - 5]) g.fillRect(s.x + d, y - 26, 5, 30);
        if (s.guarded) { const a = Math.atan2(w.y - s.y - 24, w.x - s.x); g.fillStyle = '#33231a'; g.fillRect(s.x - 20, y - 16, 40, 16); g.save(); g.translate(s.x, y - 20); g.rotate(-Math.max(0.2, Math.min(2.94, a < 0 ? 0.3 : a))); g.fillRect(0, -7, 38, 4); g.fillRect(0, 3, 38, 4); g.restore(); dot(g, s.x, y - 19, 12); g.fill(); g.fillStyle = '#ff5a4d'; dot(g, s.x, y - 19, 4); g.fill(); }
        else { g.fillStyle = '#5b4a35'; g.fillRect(s.x - 46, y - 24, 32, 22); g.fillStyle = '#a34236'; g.beginPath(); g.moveTo(s.x - 52, y - 23); g.lineTo(s.x - 30, y - 40); g.lineTo(s.x - 8, y - 23); g.fill(); if (s.done) crate(g, s.x + 22, y - 11); }
        const gust = w.wind(s.x); g.strokeStyle = '#e6ebf1'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x + ZONE + 34, y); g.lineTo(s.x + ZONE + 34, y - 62); g.stroke(); g.fillStyle = '#ff9d3c'; g.beginPath(); const l = gust * 1.1 + Math.sign(gust || 1) * 6; g.moveTo(s.x + ZONE + 34, y - 62); g.lineTo(s.x + ZONE + 34 + l, y - 56); g.lineTo(s.x + ZONE + 34, y - 46); g.fill();
        pill(g, `${tags[i].name}: ${s.done ? 'supplied' : s.taken ? 'crate lost' : tags[i].status}`, s.x, y + 34, c, '#04162f', 18);
      });
      if (!w.ground && w.crates && w.x < w.start - 200) { const x = w.aim(), y = Y(w.land(x)), on = w.sites.find((s) => Math.abs(s.x - x) <= ZONE && !s.done), c = on ? (on.guarded ? '#ff5a4d' : GOOD) : '#fff'; for (const [q, wd] of [['#04122b', 7], [c, 3.5]]) { g.strokeStyle = q; g.lineWidth = wd; g.beginPath(); g.ellipse(x, y - 4, 26, 8, 0, 0, TAU); g.moveTo(x, y - 46); g.lineTo(x, y - 14); g.moveTo(x - 8, y - 24); g.lineTo(x, y - 14); g.lineTo(x + 8, y - 24); g.stroke(); } }
      for (const c of w.falling) { if (c.t > 0.35) { g.fillStyle = '#f2f5f8'; g.beginPath(); g.arc(c.x, Y(c.y) - 32, 20, Math.PI, 0); g.fill(); g.strokeStyle = '#dfe6ee'; g.lineWidth = 1.5; g.beginPath(); for (const d of [-19, 0, 19]) { g.moveTo(c.x + d, Y(c.y) - 32); g.lineTo(c.x, Y(c.y) - 6); } g.stroke(); } crate(g, c.x, Y(c.y)); }
      for (const b of w.bursts) { const y = Y(b.y); if (b.t < FUSE) { const f = b.t / FUSE; g.fillStyle = 'rgba(255,70,56,.2)'; dot(g, b.x, y, BLAST); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ff5a4d'; g.stroke(); g.strokeStyle = '#fff'; dot(g, b.x, y, BLAST * (1 - f) + 2); g.stroke(); } else { g.globalAlpha = 1 - (b.t - FUSE) / 0.35; g.fillStyle = '#2b2422'; dot(g, b.x, y, BLAST * 0.9); g.fill(); g.fillStyle = '#ffb14d'; dot(g, b.x, y, BLAST * 0.45); g.fill(); g.globalAlpha = 1; } }
      if (!(w.safe > 0 && !calm && Math.floor(t * 9) % 2)) { g.save(); g.translate(w.x, Y(w.y) - (w.ground ? 6 : 0)); g.rotate(w.ground ? 0 : -Math.max(-0.3, Math.min(0.3, w.vy / 700))); if (art) pic(g, art, 0, 0, 150); else { g.fillStyle = look.primary || '#8b949c'; g.beginPath(); g.moveTo(66, 0); g.lineTo(40, -14); g.lineTo(-40, -12); g.lineTo(-66, -34); g.lineTo(-60, 6); g.lineTo(40, 12); g.fill(); } g.restore(); }
      if (!w.ground && w.x > w.start - 500) { const v = Math.round(-w.vy / 10), ok = -w.vy < SOFT; pill(g, v > 0 ? `Sink rate ${v}. ${ok ? 'Good' : 'Too fast, ease up'}` : 'Descend gently', w.x, Y(w.y) - 44, ok ? '#0b5a3d' : '#8c1d14', '#fff', 19); }
    },
    after(g, k, hgt, sparks, dt) { g.translate(-cam, 0); sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, Y(e.y)],
    cells: () => [['Crates left', w.crates], ['Wind', `${Math.abs(w.wind())} ${w.wind() < 0 ? 'left' : 'right'}`]],
    tip: () => (w.ground ? 'Hold on while you slow down.' : w.x > w.start - 700 ? `Land on the runway. Come down slowly, and ease up just before you touch.` : w.x < 700 ? `Climb and descend with ${hint('up')} and ${hint('down')}, or point. The ring on the ground shows where a crate would land.` : ''),
  };
}
function crate(g, x, y) { g.fillStyle = '#b98a4e'; g.fillRect(x - 11, y - 10, 22, 20); g.strokeStyle = '#5c3f1c'; g.lineWidth = 2; g.strokeRect(x - 11, y - 10, 22, 20); g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x + 11, y); g.stroke(); }

// ---------- Coverage ----------
function spaceView(w, art, tags, look) {
  const n = noise(31 + w.at * 17), n2 = noise(90 + w.at), S = PLANET * 4, R = S / 2, stars = Array.from({ length: 240 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, 0.6 + (i % 5) * 0.3]);
  const world = paint(S, S, (g) => {
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x - R) / R, v = (y - R) / R, d = Math.hypot(u, v); if (d > 1) continue; const z = Math.sqrt(1 - d * d), bulge = 1 + d * d * 0.5; let q = 0, a = 0.5, f = 2.2; for (let o = 0; o < 5; o++) { q += a * n((u * bulge + 3) * f, (v * bulge + 3) * f); a *= 0.5; f *= 2.1; }
      const cloud = Math.max(0, n2((u * bulge + 5) * 5, (v * bulge + 5) * 9) * 0.6 + n2((u + 5) * 13, (v + 5) * 17) * 0.4 - 0.55) * 1.7, light = Math.max(0.16, (-u * 0.5 - v * 0.55 + z * 0.75)); let c = q > 0.5 ? [90 + (q - 0.5) * 420, 122 + (q - 0.5) * 160, 74] : [16, 62 + q * 70, 118 + q * 80]; if (q > 0.485 && q <= 0.5) c = [70, 160, 178]; const ice = Math.max(0, Math.min(1, (0.1 + (q - 0.3) * 0.75 - d) * 9)); c = c.map((v, i) => v + ([206, 222, 232][i] - v) * ice);
      const o = (y * S + x) * 4; for (let i = 0; i < 3; i++) img.data[o + i] = Math.min(255, (c[i] * (1 - cloud) + 245 * cloud) * light * 1.15); img.data[o + 3] = Math.min(255, (1 - d) * R * 255);
    }
    g.putImageData(img, 0, 0);
  });
  const at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
  return {
    size: (W, hgt) => Math.min(W, hgt) / 548, world: (x, y, W, hgt, k) => ({ x: (x - W / 2) / k, y: (y - hgt / 2) / k }),
    draw(g, W, hgt, k, t) {
      const sky = g.createRadialGradient(W / 2, hgt / 2, 0, W / 2, hgt / 2, Math.max(W, hgt) * 0.6); sky.addColorStop(0, '#0d2348'); sky.addColorStop(1, '#030a1a'); g.fillStyle = sky; g.fillRect(0, 0, W, hgt); g.fillStyle = '#dfe9ff'; for (const [x, y, r] of stars) { g.globalAlpha = 0.35 + r * 0.3; g.fillRect(x * W, y * hgt, r, r); } g.globalAlpha = 1;
      g.save(); g.translate(W / 2, hgt / 2); g.scale(k, k);
      // What each satellite sees
      for (const q of w.ring) { const [x, y] = at(q.a, RING); g.fillStyle = 'rgba(255,199,44,.13)'; g.strokeStyle = 'rgba(255,216,110,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.arc(0, 0, PLANET, q.a - ARC, q.a + ARC); g.closePath(); g.fill(); g.stroke(); }
      const air = g.createRadialGradient(0, 0, PLANET - 4, 0, 0, PLANET + 17); air.addColorStop(0, 'rgba(110,180,255,.75)'); air.addColorStop(1, 'rgba(110,180,255,0)'); g.fillStyle = air; dot(g, 0, 0, PLANET + 17); g.fill(); g.drawImage(world, -PLANET, -PLANET, PLANET * 2, PLANET * 2);
      g.strokeStyle = 'rgba(169,205,255,.7)'; g.lineWidth = 1.5; g.setLineDash([5, 7]); dot(g, 0, 0, RING); g.stroke(); g.setLineDash([]);
      w.sites.forEach((s, i) => { const [x, y] = at(s.a, PLANET), c = s.done ? GOOD : s.guarded ? RED : BLUE; if (w.shots.some((m) => m.wait > 0 && m.x0 === x) && Math.floor(t * 8) % 2) { g.fillStyle = 'rgba(255,90,77,.6)'; dot(g, x, y, 21); g.fill(); } g.fillStyle = c; g.strokeStyle = '#04122b'; g.lineWidth = 3; if (s.guarded) { g.beginPath(); g.moveTo(x, y - 17); g.lineTo(x + 17, y); g.lineTo(x, y + 17); g.lineTo(x - 17, y); g.closePath(); } else dot(g, x, y, 13); g.stroke(); g.fill(); g.fillStyle = '#04122b'; g.font = `700 18px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + 1); if (s.guarded && !s.done) { const [a, b] = at(s.a, PLANET - 30 - 16 * Math.abs(Math.cos(s.a))); pill(g, `${s.seen} of 2`, a, b + 6, 'rgba(4,18,43,.88)', '#fff', 14); } });
      for (const j of w.junk) { const [x, y] = at(j.a, j.r), far = at(j.a - Math.sign(j.v) * 0.16, j.r); g.strokeStyle = 'rgba(255,170,140,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(...far); g.lineTo(x, y); g.stroke(); g.save(); g.translate(x, y); g.rotate(j.spin + (calm ? 0 : t * 1.4)); g.fillStyle = '#b9a497'; g.strokeStyle = '#ff9d86'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = j.size * (0.78 + 0.3 * ((i * 37) % 5) / 4); g.lineTo(r * Math.cos(a), r * Math.sin(a)); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
      const craft = (a, r, wide) => { const [x, y] = at(a, r); g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); if (art) pic(g, art, 0, 0, wide); else { g.fillStyle = look.accent || '#ffd35c'; g.fillRect(-6, -7, 12, 14); g.fillStyle = '#5b86c9'; g.fillRect(-wide / 2, -5, wide / 2 - 9, 10); g.fillRect(9, -5, wide / 2 - 9, 10); } g.restore(); };
      for (const q of w.ring) craft(q.a, RING, 62); for (const q of w.rising) craft(q.a, q.r, 50);
      if (w.left && !w.over) { const q = w.ghost(), c = w.rest ? '#9fb0c8' : q.hit ? '#ff6a5c' : GOOD, [x, y] = at(q.a, RING), hit = w.sites.filter((s) => Math.abs(Math.atan2(Math.sin(q.a - s.a), Math.cos(q.a - s.a))) <= ARC && !s.done); g.strokeStyle = c; g.lineWidth = 3; g.setLineDash([6, 5]); dot(g, x, y, 15); g.stroke(); g.beginPath(); g.moveTo(...at(q.a - ARC, PLANET + 9)); g.arc(0, 0, PLANET + 9, q.a - ARC, q.a + ARC); g.stroke(); g.setLineDash([]); g.lineWidth = 2.5; g.strokeStyle = '#fff'; for (const s of hit) { dot(g, ...at(s.a, PLANET), 21); g.stroke(); } if (q.hit && !w.rest) { const [a, b] = at(q.a, RING - 26); pill(g, 'Debris', a, b + 6, '#8c1d14', '#fff', 14); } }
      for (const m of w.shots) { if (m.wait > 0) { g.strokeStyle = 'rgba(255,90,77,.85)'; g.lineWidth = 2; g.setLineDash([9, 7]); g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + m.vx * 1.1, m.y + m.vy * 1.1); g.stroke(); g.setLineDash([]); continue; } const a = Math.atan2(m.vy, m.vx); g.strokeStyle = '#ffb14d'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(m.x - 20 * Math.cos(a), m.y - 20 * Math.sin(a)); g.lineTo(m.x, m.y); g.stroke(); g.fillStyle = '#fff'; dot(g, m.x, m.y, 4); g.fill(); g.lineCap = 'butt'; }
      if (!(w.safe > 0 && !calm && Math.floor(t * 9) % 2)) { const [x, y] = [w.x, w.y], dir = w.a + (w.va < 0 ? -1 : 1) * Math.PI / 2; g.save(); g.translate(x, y); g.rotate(dir); g.fillStyle = '#7fd0ff'; g.globalAlpha = Math.min(1, Math.abs(w.va)); g.beginPath(); g.moveTo(-17, -5); g.lineTo(-30 - Math.abs(w.va) * 10, 0); g.lineTo(-17, 5); g.fill(); g.globalAlpha = 1; g.fillStyle = look.primary || '#e8edf3'; g.strokeStyle = '#04122b'; g.lineWidth = 2; g.beginPath(); g.moveTo(21, 0); g.quadraticCurveTo(12, -10, -3, -9); g.lineTo(-17, -13); g.lineTo(-14, 0); g.lineTo(-17, 13); g.lineTo(-3, 9); g.quadraticCurveTo(12, 10, 21, 0); g.fill(); g.stroke(); g.fillStyle = look.accent || GOLD; g.fillRect(-7, -4, 13, 8); g.restore(); }
      if (w.rest > 0 && w.left) { g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.arc(w.x, w.y, 28, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - w.rest / READY)); g.stroke(); }
    },
    after(g, k, hgt, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, e.y],
    cells: () => [['Satellites left', w.left], ['Window', `${Math.ceil(w.clock)} s`]],
    tip: () => (w.time < 9 ? `Move with ${hint('left')} and ${hint('right')}, and change height with ${hint('up')} and ${hint('down')}, or point. The dashed ring shows where a satellite would stop.` : w.rest > 0 ? 'Getting the next satellite ready.' : w.left ? 'Ready. Release when the dashed ring is green and over sites that need cover.' : ''),
  };
}

// ---------- Quiet map ----------
function cyberView(w, _art, tags, look) {
  const W0 = COLS * CELL, H0 = ROWS * CELL, wall = (c, r) => w.wall((c + 0.5) * CELL, (r + 0.5) * CELL);
  const board = paint(W0 * 2, H0 * 2, (g) => {
    g.scale(2, 2); g.fillStyle = '#0a1f3f'; g.fillRect(0, 0, W0, H0); g.strokeStyle = 'rgba(120,170,235,.13)'; g.lineWidth = 1; for (let x = 0; x <= W0; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H0); g.stroke(); } for (let y = 0; y <= H0; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W0, y); g.stroke(); }
    const list = w.sites; g.strokeStyle = 'rgba(111,227,180,.3)'; g.lineWidth = 3; list.forEach((s, i) => { const path = w.route([Math.floor(s.x / CELL), Math.floor(s.y / CELL)], [Math.floor((list[i + 1] || w.gate).x / CELL), Math.floor((list[i + 1] || w.gate).y / CELL)]); g.beginPath(); path?.forEach(([c, r]) => g.lineTo((c + 0.5) * CELL, (r + 0.5) * CELL)); g.stroke(); });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (wall(c, r)) { const x = c * CELL, y = r * CELL, f = g.createLinearGradient(x, y, x, y + CELL); f.addColorStop(0, '#365c95'); f.addColorStop(1, '#213f6e'); g.fillStyle = f; g.fillRect(x, y, CELL, CELL); g.fillStyle = 'rgba(4,18,43,.5)'; for (let q = 0; q < 3; q++) g.fillRect(x + 12, y + 14 + q * 13, CELL - 24, 5); g.fillStyle = (c + r) % 3 ? '#6fa8f0' : '#6fe3b4'; g.fillRect(x + 14, y + 15, 5, 3); }
    g.strokeStyle = '#8fc1ff'; g.lineWidth = 2; g.beginPath(); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (wall(c, r)) { const x = c * CELL, y = r * CELL; if (!wall(c, r - 1) && r) { g.moveTo(x, y); g.lineTo(x + CELL, y); } if (!wall(c, r + 1) && r < ROWS - 1) { g.moveTo(x, y + CELL); g.lineTo(x + CELL, y + CELL); } if (!wall(c - 1, r) && c) { g.moveTo(x, y); g.lineTo(x, y + CELL); } if (!wall(c + 1, r) && c < COLS - 1) { g.moveTo(x + CELL, y); g.lineTo(x + CELL, y + CELL); } } g.stroke();
  });
  // Light stops at walls, so the picture shows exactly what a sensor can see.
  const reach = (e, a) => { let d = 8; while (d < e.far && !w.wall(e.x + d * Math.cos(a), e.y + d * Math.sin(a))) d += 6; return Math.min(d, e.far); };
  return {
    size: (W, hgt) => Math.min(W / (W0 + 24), hgt / (H0 + 24)), world: (x, y, W, hgt, k) => ({ x: (x - W / 2) / k + W0 / 2, y: (y - hgt / 2) / k + H0 / 2 }),
    draw(g, W, hgt, k, t) {
      g.fillStyle = '#050f22'; g.fillRect(0, 0, W, hgt); g.save(); g.translate(W / 2 - (W0 * k) / 2, hgt / 2 - (H0 * k) / 2); g.scale(k, k); g.drawImage(board, 0, 0, W0, H0); g.strokeStyle = '#8fc1ff'; g.lineWidth = 3; g.strokeRect(0, 0, W0, H0);
      for (const e of w.eyes()) { const f = g.createRadialGradient(e.x, e.y, 4, e.x, e.y, e.far); const c = e.fixed ? '255,199,44' : '255,106,92'; f.addColorStop(0, `rgba(${c},.75)`); f.addColorStop(1, `rgba(${c},.2)`); g.fillStyle = f; g.beginPath(); g.moveTo(e.x, e.y); for (let i = 0; i <= 18; i++) { const a = e.a - e.wide + (e.wide * 2 * i) / 18, d = reach(e, a); g.lineTo(e.x + d * Math.cos(a), e.y + d * Math.sin(a)); } g.fill(); }
      const enough = w.done >= w.need; g.strokeStyle = enough ? GOOD : '#a9cdff'; g.lineWidth = 4; g.strokeRect(w.gate.x - 21, w.gate.y - 21, 42, 42); if (enough) { g.lineWidth = 3; dot(g, w.gate.x, w.gate.y, 34 + (calm ? 0 : 4 * Math.sin(t * 5))); g.stroke(); } pill(g, 'Gateway', Math.max(34, w.gate.x), w.gate.y + 38, enough ? GOOD : '#a9cdff', '#04162f', 15);
      w.sites.forEach((s, i) => {
        const c = s.done ? GOOD : s.guarded ? '#ffc72c' : BLUE; g.fillStyle = '#04122b'; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let q = 0; q < 6; q++) g.lineTo(s.x + 19 * Math.cos(q * 1.0472), s.y + 19 * Math.sin(q * 1.0472)); g.closePath(); g.fill(); g.stroke(); g.fillStyle = c; g.font = `700 20px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, s.x, s.y + 1);
        if (w.near === s) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.setLineDash([5, 6]); dot(g, s.x, s.y, CLOSE); g.stroke(); g.setLineDash([]); } if (s.scan > 0 && !s.done) { g.strokeStyle = GOOD; g.lineWidth = 6; g.beginPath(); g.arc(s.x, s.y, 28, -Math.PI / 2, -Math.PI / 2 + (TAU * s.scan) / SCAN); g.stroke(); }
      });
      for (const e of w.eyes()) if (!e.fixed) { g.save(); g.translate(e.x, e.y); g.rotate(e.a); g.fillStyle = '#3a0d08'; g.strokeStyle = '#ff6a5c'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 0); g.lineTo(-10, -13); g.lineTo(-5, 0); g.lineTo(-10, 13); g.closePath(); g.fill(); g.stroke(); g.restore(); }
      if (!(w.safe > 0 && !calm && Math.floor(t * 9) % 2)) { g.save(); g.translate(w.x, w.y); g.fillStyle = 'rgba(111,227,180,.25)'; dot(g, 0, 0, 19); g.fill(); g.rotate((w.face || 0) + Math.PI / 4); g.fillStyle = look.primary || '#e8edf3'; g.strokeStyle = '#04122b'; g.lineWidth = 2.5; g.fillRect(-9, -9, 18, 18); g.strokeRect(-9, -9, 18, 18); g.fillStyle = look.accent || GOLD; dot(g, 0, 0, 5); g.fill(); g.restore(); }
      if (w.alarm > 0) { g.fillStyle = '#04122b'; g.fillRect(w.x - 31, w.y - 37, 62, 11); g.fillStyle = w.alarm > 0.6 ? '#ff5a4d' : GOLD; g.fillRect(w.x - 29, w.y - 35, 58 * w.alarm, 7); }
    },
    after(g, k, hgt, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, e.y],
    cells: () => [['Time left', `${Math.ceil(w.clock)} s`], ['Alarm', `${Math.round(w.alarm * 100)}%`]],
    tip: () => (w.near ? `Hold ${hint('jump')} to map ${tags[w.near.i].name}.` : w.time < 8 ? `Move with ${['up', 'left', 'down', 'right'].map(hint).join(', ')}, or point where to go. Stay out of the light.` : w.done >= w.need ? 'Go back to the gateway to finish, or map the rest first.' : ''),
  };
}

const VIEWS = { air: airView, space: spaceView, cyber: cyberView }, WORDS = { air: ['Sites supplied', 'supplied'], space: ['Sites covered', 'covered'], cyber: ['Nodes mapped', 'mapped'] };
const ENDS = { won: 'Phase objective complete.', short: 'Not enough sites.', lives: 'Out of lives.', time: 'Out of time.' };

/** Start a game. tags: the name and status of each site, as the cadet's program printed them. */
export function phaseGame({ domain, setup, tags, art, look, relaxed, done }) {
  const world = new GAMES[domain](setup), V = VIEWS[domain](world, art, tags, look), sparks = new Sparks(), map = bindings(), held = new Set(), pointer = { on: false, x: 0, y: 0, act: false };
  let bank = 0, paused = false, ended = false, stopped = false, press = false, glow = 0, clock = 0, box = [1, 1, 1], news = 0;
  const act = [...map.jump, ...map.fire], cells = {}, hud = h('dl', { class: 'hud' }), set = (name, v) => { if (!cells[name]) hud.append(h('div', {}, h('dt', {}, name), (cells[name] = h('dd', {})))); if (cells[name].textContent !== String(v)) cells[name].textContent = v; };
  const tip = h('p', { class: 'tip', role: 'status' }), menu = h('div', { class: 'paused', hidden: true }), say = (t) => { if (tip.textContent !== t) tip.textContent = t; };
  const rows = tags.map((q) => { const state = h('small', {}, q.status); return { state, li: h('li', { class: 'is-' + q.status }, h('span', {}, q.name), state) }; }), list = h('ol', { class: 'sites', 'aria-label': 'Sites, from your intel program' }, rows.map((r) => r.li));

  const pause = (on) => {
    if (ended || paused === on) return; paused = on; held.clear(); pointer.act = false; menu.hidden = !on;
    if (on) { menu.replaceChildren(h('div', { role: 'dialog', 'aria-label': 'Paused' }, h('h2', {}, 'Paused'), h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => pause(false) }, 'Resume'), h('a', { class: 'btn', href: '#/campaign' }, 'Leave game')))); menu.querySelector('.primary').focus(); } else view.box.focus();
  };
  const down = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (map.pause.includes(e.code)) { e.preventDefault(); if (!e.repeat) pause(!paused); return; }
    const move = ['left', 'right', 'up', 'down'].some((q) => map[q].includes(e.code)); if (paused || (!move && !act.includes(e.code)) || (e.target.closest?.('a,button') && e.code === 'Space')) return;
    e.preventDefault(); held.add(e.code); if (move) pointer.on = false; else if (!e.repeat) press = true;
  };
  const release = (e) => held.delete(e.code), blur = () => pause(true), is = (id) => map[id].some((c) => held.has(c));
  function advance(dt) {
    bank += Math.min(0.1, dt) * (relaxed ? 0.65 : 1); const [W, hgt, k] = box;
    while (bank >= 1 / 60) { bank -= 1 / 60; world.step({ left: is('left'), right: is('right'), up: is('up'), down: is('down'), act: press || pointer.act || act.some((c) => held.has(c)), point: pointer.on ? V.world(pointer.x, pointer.y, W, hgt, k) : null }); press = false; for (const e of world.events.splice(0)) react(e); }
    if (world.over && !ended) { ended = true; say(ENDS[world.over]); setTimeout(() => { if (!stopped) done({ stars: world.stars(), why: world.over, done: world.done, need: world.need, goal: world.goal, lost: world.lost, waste: world.waste || 0 }); }, 1500); }
  }
  function react(e) {
    const text = e.name === 'hurt' ? HURT[e.why] : NEWS[domain][e.name], c = { hurt: '#ff6a5c', good: GOOD, boom: '#ffb14d', miss: '#dfe6ee', taken: '#ff6a5c' }[e.name]; if (c) sparks.add(...V.spot(e), c, 20); if (e.name === 'hurt') glow = 1; if (text) { say(text); news = 2.4; }
    const s = { drop: 'shot', good: 'win', hurt: 'miss', taken: 'miss', boom: 'boom', warn: 'warn', radar: 'warn', land: 'hit', touch: 'hit', enough: 'buy', miss: 'tap' }[e.name]; if (s) sound.play(s);
  }
  function draw(g, W, hgt, dt) {
    const k = V.size(W, hgt); box = [W, hgt, k]; if (!paused) { advance(dt); clock += dt; }
    V.draw(g, W, hgt, k, clock); V.after(g, k, hgt, sparks, dt);
    if (glow > 0) { glow = Math.max(0, glow - dt * 2); g.strokeStyle = `rgba(255,80,70,${glow * 0.75})`; g.lineWidth = 26; g.strokeRect(0, 0, W, hgt); }
    set('Lives', world.lives); set(WORDS[domain][0], `${world.done} of ${world.goal}`); for (const [name, v] of V.cells()) set(name, v);
    world.sites.forEach((s, i) => { const t = s.done ? WORDS[domain][1] : s.taken ? 'crate lost' : tags[i].status; if (rows[i].state.textContent !== t) { rows[i].state.textContent = t; rows[i].li.classList.toggle('done', s.done); } });
    news -= dt; if (!ended && news <= 0) say(V.tip());
  }
  const view = arena(draw); view.box.tabIndex = 0; view.box.setAttribute('role', 'application'); view.box.setAttribute('aria-label', 'Campaign game. Uses the keyboard, a mouse or touch.');
  const place = (e) => { const r = view.box.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = true; }, lift = () => { pointer.act = false; };
  const button = h('button', { class: 'btn primary act', type: 'button', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); pointer.act = true; press = true; } }, TOUCH[domain]);
  view.box.append(menu); view.box.addEventListener('pointermove', (e) => { if (!e.target.closest('.paused')) place(e); });
  view.box.addEventListener('pointerdown', (e) => { if (e.target.closest('.paused')) return; place(e); if (e.pointerType !== 'touch' && e.button === 0) { pointer.act = true; press = true; } view.box.focus({ preventScroll: true }); }); view.box.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('keydown', down); addEventListener('keyup', release); addEventListener('blur', blur); setTimeout(() => view.box.focus({ preventScroll: true }), 50);
  return { world, pause, advance, el: h('div', { class: 'level phase ' + domain }, hud, h('div', { class: 'phase-top' }, view.box, button, h('aside', {}, h('h2', {}, 'Your intel'), list)), tip), stop: () => { stopped = true; view.stop(); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); removeEventListener('keydown', down); removeEventListener('keyup', release); removeEventListener('blur', blur); } };
}
