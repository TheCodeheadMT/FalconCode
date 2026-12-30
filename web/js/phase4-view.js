// Draws the three Phase 4 games. The rules are in phase4.js.
import { calm } from './games.js';
import { hint } from './controls.js';
import { Scenery } from './scenery.js';
import { BLUE, GOLD, GOOD, RED, TAU, dot, paint, pic, pill } from './phase-shell.js';
import { AID, BOARD, BODY, CHARGES, CITY, DEPOT, GAMES, GENTLE, HOLD, HOME, PAD, REACH, REPAIR, ROOM, SEATS, SHIFT, SLOW, WIDE, reach } from './phase4.js';

const HEAD = '"Barlow Condensed"', DARK = '#04122b', { w: W0, h: H0 } = ROOM, blink = (w, t) => w.safe > 0 && !calm && Math.floor(t * 9) % 2, arrows = () => ['up', 'left', 'down', 'right'].map(hint).join(', ');
const size = (W, H) => Math.min(W / W0, H / H0), world = (x, y, W, H, k) => ({ x: (x - W / 2) / k + W0 / 2, y: (y - H / 2) / k + H0 / 2 });
const enter = (g, W, H, k) => { g.save(); g.translate(W / 2 - (W0 * k) / 2, H / 2 - (H0 * k) / 2); g.scale(k, k); };
const after = (g, k, H, sparks, dt) => { sparks.draw(g, dt); g.restore(); };
const secs = (s) => `${Math.max(0, Math.ceil(s.left))} s`, low = (w) => w.sites.some((s) => s.strong && !s.done && !s.gone && !s.on && s.left < 15);
const cross = (g, x, y, c, z = 9) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x - z, y - z); g.lineTo(x + z, y + z); g.moveTo(x + z, y - z); g.lineTo(x - z, y + z); g.stroke(); };

// ---------- Airlift to safety ----------
function rescueView(w, art, tags, look) {
  const scene = new Scenery(['morning', 'night', 'dusk'][w.at], true), P = scene.P, H = 540, Y = (y) => H - y; let cam = 0;
  const person = (g, x, y, c) => { g.fillStyle = '#04122b'; dot(g, x, y - 17, 5); g.fill(); g.fillRect(x - 5, y - 13, 10, 14); g.fillStyle = '#e7b48c'; dot(g, x, y - 17, 3.6); g.fill(); g.fillStyle = c; g.fillRect(x - 3.6, y - 12, 7.2, 12); };
  const crate = (g, x, y) => { g.fillStyle = '#b98a4e'; g.strokeStyle = '#5c3f1c'; g.lineWidth = 2; g.fillRect(x - 9, y - 9, 18, 18); g.strokeRect(x - 9, y - 9, 18, 18); g.fillStyle = '#fff'; g.fillRect(x - 1.5, y - 5, 3, 10); g.fillRect(x - 5, y - 1.5, 10, 3); };
  return {
    size: (W, hgt) => Math.max(hgt / H, W / 1400), world: (x, y, W, hgt, k) => ({ x: x / k + cam, y: (hgt - y) / k }),
    draw(g, W, hgt, k, t) {
      const wide = W / k, top = hgt / k - H; g.save(); g.scale(k, k); g.translate(0, top); cam = Math.max(-40, Math.min(w.long + 60 - wide, w.x - wide / 2)); scene.sky(g, Math.max(0, cam), wide, -top); g.translate(-cam, 0); const near = (x, m = 160) => x > cam - m && x < cam + wide + m;
      const soil = g.createLinearGradient(0, Y(230), 0, H); soil.addColorStop(0, P.soil[0]); soil.addColorStop(1, P.soil[1]); g.fillStyle = soil; g.beginPath(); g.moveTo(cam - 10, H); for (let x = cam - 10; x <= cam + wide + 10; x += 8) g.lineTo(x, Y(w.land(x))); g.lineTo(cam + wide + 10, H); g.fill();
      g.strokeStyle = P.top; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); for (let x = cam - 10; x <= cam + wide + 10; x += 8) g.lineTo(x, Y(w.land(x)) + 3); g.stroke(); g.strokeStyle = P.edge; g.lineWidth = 3; g.stroke();
      const G = Y(50); if (near(HOME, 260)) { g.fillStyle = '#3a424d'; g.fillRect(HOME - PAD - 20, G - 3, (PAD + 20) * 2, 9); g.fillStyle = '#e8edf3'; g.fillRect(HOME - 160, G - 58, 48, 58); g.fillStyle = '#c3281c'; g.fillRect(HOME - 140, G - 48, 8, 26); g.fillRect(HOME - 149, G - 39, 26, 8); pill(g, 'Base', HOME, G + 32, GOLD, '#002554', 18); }
      w.sites.forEach((s, i) => {
        if (!near(s.x)) return; const c = s.done || s.on ? GOOD : s.gone ? '#aab4c4' : s.strong ? RED : BLUE; g.fillStyle = c; g.globalAlpha = 0.6; g.fillRect(s.x - PAD, G - 2, PAD * 2, 7); g.globalAlpha = 1; for (const d of [-PAD, PAD - 5]) g.fillRect(s.x + d, G - 24, 5, 26);
        g.fillStyle = '#5b4a35'; g.fillRect(s.x - 62, G - 30, 38, 30); g.fillStyle = '#a34236'; g.beginPath(); g.moveTo(s.x - 68, G - 29); g.lineTo(s.x - 43, G - 49); g.lineTo(s.x - 18, G - 29); g.fill(); if (!s.done && !s.on && !s.gone) for (let q = 0; q < 3; q++) person(g, s.x + 28 + q * 13, G - (calm ? 0 : Math.max(0, Math.sin(t * 5 + q * 2 + i)) * 4), s.strong ? '#ff6a5c' : GOLD);
        pill(g, `${tags[i].name}: ${s.done ? 'safe' : s.on ? 'aboard' : s.gone ? 'left' : s.strong ? secs(s) : 'waiting'}`, s.x, G + 32, c, '#04162f', 18); if (s.load > 0 && !s.on && !s.done) { g.fillStyle = DARK; g.fillRect(s.x - 34, G - 106, 68, 11); g.fillStyle = GOOD; g.fillRect(s.x - 32, G - 104, (64 * s.load) / BOARD, 7); }
      });
      for (const q of w.guns) if (near(q.x)) { const y = Y(q.y), a = Math.atan2(Y(w.y) - y, w.x - q.x); g.fillStyle = '#33231a'; g.strokeStyle = '#ffd0a0'; g.lineWidth = 2; g.beginPath(); g.roundRect(q.x - 22, y - 6, 44, 18, 4); g.fill(); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(q.x, y - 6); g.lineTo(q.x + 26 * Math.cos(a), y - 6 + 26 * Math.min(0, Math.sin(a))); g.stroke(); if (q.warn > 0) { g.strokeStyle = '#ff3b2e'; g.lineWidth = 4; dot(g, q.x, y - 4, 20 + 30 * (q.warn / w.lead)); g.stroke(); } }
      for (const c of w.falling) { g.fillStyle = '#f2f5f8'; g.beginPath(); g.arc(c.x, Y(c.y) - 28, 17, Math.PI, 0); g.fill(); g.strokeStyle = '#dfe6ee'; g.lineWidth = 1.5; g.beginPath(); for (const d of [-16, 16]) { g.moveTo(c.x + d, Y(c.y) - 28); g.lineTo(c.x, Y(c.y) - 6); } g.stroke(); crate(g, c.x, Y(c.y)); }
      for (const b of w.shots) { g.fillStyle = '#fff'; g.strokeStyle = '#ff3b2e'; g.lineWidth = 5; dot(g, b.x, Y(b.y), 7); g.fill(); g.stroke(); }
      if (!blink(w, t)) {
        g.save(); g.translate(w.x, Y(w.y) - 8); g.scale(w.way, 1); g.rotate(Math.max(-0.24, Math.min(0.24, Math.abs(w.vx) / 1500))); if (art) { g.shadowColor = 'rgba(220,235,255,.9)'; g.shadowBlur = 6 * k; pic(g, art, 0, 0, 122); g.shadowBlur = 0; } else { g.fillStyle = look.primary || '#7f8a95'; g.strokeStyle = DARK; g.lineWidth = 2; g.beginPath(); g.ellipse(6, 0, 34, 14, 0, 0, TAU); g.rect(-62, -5, 40, 7); g.fill(); g.stroke(); g.fillStyle = '#dfe6ee'; g.fillRect(-44, -22, 96, 4); } g.restore();
        for (let q = 0; q < SEATS; q++) { g.fillStyle = q < w.aboard.length ? GOOD : 'rgba(4,18,43,.7)'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; dot(g, w.x - 16 + q * 16, Y(w.y) - 52, 5.5); g.fill(); g.stroke(); }
        const v = -w.vy, high = w.y - w.land(w.x); if (!w.down && high < 130 && v > 40) pill(g, v < GENTLE ? 'Good speed' : 'Too fast', w.x, Y(w.y) - 70, v < GENTLE ? '#0b5a3d' : '#8c1d14', '#fff', 17);
      }
      // Arrows at the edge point to urgent places that are off screen.
      for (const s of w.sites) if (s.strong && !s.done && !s.gone && !s.on && !near(s.x, 0)) { const left = s.x < cam; pill(g, left ? `< ${secs(s)}` : `${secs(s)} >`, left ? cam + 38 : cam + wide - 38, 150 + s.i * 34, '#8c1d14', '#fff', 18); }
    },
    after(g, k, hgt, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, Y(e.y)],
    cells: () => [['Aboard', `${w.aboard.length} of ${SEATS}`], ['Aid', w.crates], ['Time left', `${Math.ceil(w.clock)} s`]],
    tip: () => (w.aboard.length >= SEATS ? 'The helicopter is full. Fly back to base and land.' : w.here ? 'Stay on the ground while they board.' : w.time < 9 ? `Fly with ${arrows()}, or point. Climb first, because hills are close.` : low(w) ? `Someone is almost out of time. Reach them, or drop aid with ${hint('jump')} for ${AID} more seconds.` : ''),
  };
}

// ---------- Bring the signal back ----------
function repairView(w, art, tags, look) {
  const stars = Array.from({ length: 170 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, 0.6 + (i % 5) * 0.35]);
  const board = paint(W0 * 2, H0 * 2, (g) => { g.scale(2, 2); const f = g.createRadialGradient(480, 900, 420, 480, 900, 640); f.addColorStop(0, '#2d6fb4'); f.addColorStop(0.78, '#123f78'); f.addColorStop(0.8, 'rgba(90,160,240,.35)'); f.addColorStop(1, 'rgba(90,160,240,0)'); g.fillStyle = f; g.fillRect(0, 0, W0, H0); });
  return {
    size, world,
    draw(g, W, H, k, t) {
      g.fillStyle = '#040d1f'; g.fillRect(0, 0, W, H); g.fillStyle = '#dfe9ff'; for (const [x, y, r] of stars) { g.globalAlpha = 0.25 + r * 0.3; g.fillRect(x * W, y * H, r, r); } g.globalAlpha = 1; enter(g, W, H, k); g.drawImage(board, 0, 0, W0, H0); g.strokeStyle = 'rgba(143,193,255,.5)'; g.lineWidth = 2; g.strokeRect(1, 1, W0 - 2, H0 - 2);
      g.strokeStyle = GOLD; g.lineWidth = 3; g.fillStyle = 'rgba(255,199,44,.1)'; dot(g, DEPOT.x, DEPOT.y, DEPOT.r); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,199,44,.6)'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { const a = i * (TAU / 4) + 0.78; g.beginPath(); g.arc(DEPOT.x, DEPOT.y, DEPOT.r + 9, a - 0.35, a + 0.35); g.stroke(); } pill(g, 'Parts depot', DEPOT.x, DEPOT.y + DEPOT.r + 32, 'rgba(4,18,43,.9)', GOLD, 15);
      w.sites.forEach((s, i) => {
        const c = s.done ? GOOD : s.gone ? '#8795ab' : s.strong ? RED : BLUE; g.save(); g.translate(s.x, s.y); g.rotate(s.done || calm ? 0 : Math.sin(t * 0.7 + i) * 0.5); g.globalAlpha = s.gone ? 0.5 : 1; g.fillStyle = s.done ? '#2f6db0' : '#33455f'; g.strokeStyle = c; g.lineWidth = 2.5; for (const d of [-1, 1]) { g.fillRect(d > 0 ? 13 : -41, -8, 28, 16); g.strokeRect(d > 0 ? 13 : -41, -8, 28, 16); } g.fillStyle = DARK; g.fillRect(-13, -14, 26, 28); g.strokeRect(-13, -14, 26, 28); g.fillStyle = c; g.font = `700 19px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 0, 1); g.restore();
        if (s.done) { g.strokeStyle = GOOD; g.lineWidth = 2.5; for (let q = 1; q < 3; q++) { g.globalAlpha = 0.8 / q; g.beginPath(); g.arc(s.x, s.y - 16, 7 + q * 8, -2.2, -0.94); g.stroke(); } g.globalAlpha = 1; } else if (!s.gone) { g.strokeStyle = w.at === s ? GOOD : 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([5, 7]); dot(g, s.x, s.y, REACH); g.stroke(); g.setLineDash([]); if (s.fix > 0) { g.strokeStyle = GOOD; g.lineWidth = 6; g.beginPath(); g.arc(s.x, s.y, REACH, -Math.PI / 2, -Math.PI / 2 + (TAU * s.fix) / REPAIR); g.stroke(); } }
        pill(g, `${tags[i].name}${s.done ? '' : s.gone ? ', lost' : s.strong ? `, ${secs(s)}` : ''}`, s.x, s.y + 42, s.done ? '#0b5c42' : s.strong && !s.gone ? '#8c1d14' : 'rgba(4,18,43,.9)', '#fff', 15);
      });
      for (const r of w.rocks) { g.save(); g.translate(r.x, r.y); g.rotate(calm ? r.r : t * 0.6 + r.r); g.fillStyle = '#6f6257'; g.strokeStyle = '#f0c9a4'; g.lineWidth = 2; g.beginPath(); for (let q = 0; q < 7; q++) { const a = (q / 7) * TAU, d = r.r * (q % 2 ? 0.8 : 1.08); g.lineTo(d * Math.cos(a), d * Math.sin(a)); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
      const v = w.speed; if (v > 25) { const ok = v < SLOW; g.strokeStyle = ok ? GOOD : v > 135 ? '#ff6a5c' : GOLD; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(w.x, w.y); g.lineTo(w.x + w.vx * 0.6, w.y + w.vy * 0.6); g.stroke(); g.setLineDash([]); }
      if (!blink(w, t)) { const p = w.push; if (p && Math.hypot(p.x, p.y) > 0.3) { g.fillStyle = 'rgba(160,215,255,.85)'; const a = Math.atan2(-p.y, -p.x); g.beginPath(); g.moveTo(w.x + 13 * Math.cos(a + 0.6), w.y + 13 * Math.sin(a + 0.6)); g.lineTo(w.x + (30 + (calm ? 0 : Math.random() * 8)) * Math.cos(a), w.y + 34 * Math.sin(a)); g.lineTo(w.x + 13 * Math.cos(a - 0.6), w.y + 13 * Math.sin(a - 0.6)); g.fill(); } if (art) { g.shadowColor = 'rgba(200,226,255,.9)'; g.shadowBlur = 7 * k; pic(g, art, w.x, w.y, 78); g.shadowBlur = 0; } else { g.fillStyle = look.primary || '#e8edf3'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillRect(w.x - 9, w.y - 11, 18, 22); g.strokeRect(w.x - 9, w.y - 11, 18, 22); g.fillStyle = look.accent || GOLD; g.fillRect(w.x - 36, w.y - 6, 24, 12); g.fillRect(w.x + 12, w.y - 6, 24, 12); } for (let q = 0; q < HOLD; q++) { g.fillStyle = q < w.parts ? GOLD : 'rgba(4,18,43,.8)'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.fillRect(w.x - 13 + q * 15, w.y - 38, 11, 11); g.strokeRect(w.x - 13 + q * 15, w.y - 38, 11, 11); } }
    },
    after, spot: (e) => [e.x, e.y], cells: () => [['Parts', `${w.parts} of ${HOLD}`], ['Speed', w.speed < SLOW ? 'safe' : 'fast'], ['Time left', `${Math.ceil(w.clock)} s`]],
    tip: () => (w.time < 9 ? `Push with ${arrows()}, or point. Hold ${hint('jump')} to brake.` : !w.parts ? 'You are out of parts. Go back to the depot.' : w.at ? 'Repairing. Stay close.' : w.sites.some((s) => !s.done && !s.gone && Math.hypot(s.x - w.x, s.y - w.y) < REACH + BODY && w.speed >= SLOW) ? `Too fast to repair. Hold ${hint('jump')} to brake.` : low(w) ? 'A battery is almost empty. Go there next.' : ''),
  };
}

// ---------- Hold the line ----------
function defendView(w, _art, tags, look) {
  const board = paint(W0 * 2, H0 * 2, (g) => {
    g.scale(2, 2); const f = g.createLinearGradient(0, 0, 0, H0); f.addColorStop(0, '#071a38'); f.addColorStop(1, '#17386a'); g.fillStyle = f; g.fillRect(0, 0, W0, H0); g.strokeStyle = 'rgba(120,170,235,.1)'; g.lineWidth = 1; for (let x = 0; x <= W0; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H0); g.stroke(); } for (let y = 0; y < CITY.y; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W0, y); g.stroke(); }
    g.fillStyle = '#0c2347'; for (let i = 0; i < 40; i++) { const h = 26 + ((i * 53) % 60); g.fillRect(i * 25, CITY.y - h + 14, 21, h); } g.fillStyle = '#081833'; g.fillRect(0, CITY.y + 14, W0, H0);
  });
  // A simple sign for each service, drawn from boxes and lines.
  const SIGN = [(g) => { g.fillRect(-4, -12, 8, 24); g.fillRect(-12, -4, 24, 8); }, (g) => { g.beginPath(); g.moveTo(3, -14); g.lineTo(-9, 3); g.lineTo(-1, 3); g.lineTo(-4, 14); g.lineTo(9, -4); g.lineTo(1, -4); g.fill(); }, (g) => { g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(12, 3, 0, 12); g.quadraticCurveTo(-12, 3, 0, -13); g.fill(); }, (g) => { g.fillRect(-2, -4, 4, 17); g.lineWidth = 3; for (const r of [7, 13]) { g.beginPath(); g.arc(0, -4, r, -2.4, -0.75); g.stroke(); } }, (g) => { g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(12, 0, 8, 9); g.quadraticCurveTo(0, 16, -8, 9); g.quadraticCurveTo(-10, 1, -3, -2); g.fill(); }, (g) => { g.fillRect(-11, -9, 9, 9); g.fillRect(2, -9, 9, 9); g.fillRect(-11, 3, 22, 9); }, (g) => { for (const y of [-9, 0, 9]) { dot(g, 0, y, 4); g.fill(); } g.lineWidth = 2; g.strokeRect(-7, -15, 14, 30); }, (g) => { g.fillRect(-12, 8, 24, 4); for (const x of [-9, -2, 5]) g.fillRect(x, -3, 4, 10); g.beginPath(); g.moveTo(-13, -5); g.lineTo(0, -13); g.lineTo(13, -5); g.fill(); }];
  return {
    size, world,
    draw(g, W, H, k, t) {
      g.fillStyle = '#050f22'; g.fillRect(0, 0, W, H); enter(g, W, H, k); g.beginPath(); g.rect(0, 0, W0, H0); g.clip(); g.drawImage(board, 0, 0, W0, H0);
      w.sites.forEach((s, i) => {
        const c = !s.done ? '#77869d' : s.hp < 2 ? RED : GOOD; g.fillStyle = s.done ? DARK : '#1b2433'; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.roundRect(s.x - 34, CITY.y - 18, 68, 42, 5); g.fill(); g.stroke(); g.save(); g.translate(s.x, CITY.y + 3); g.fillStyle = g.strokeStyle = s.done ? '#fff' : '#5c6a80'; SIGN[i](g); g.restore(); if (!s.done) cross(g, s.x, CITY.y + 3, '#ff6a5c', 14);
        pill(g, tags[i].name, s.x, CITY.y + 48, s.done ? (s.hp < 2 ? '#8c1d14' : 'rgba(4,18,43,.9)') : '#2a3548', '#fff', 15); if (s.done) for (let q = 0; q < s.full; q++) { g.fillStyle = q < s.hp ? c : '#3b4c68'; g.fillRect(s.x - (s.full * 17) / 2 + q * 17 + 1, CITY.y - 28, 15, 5); }
      });
      for (const q of w.falls) { const c = q.friend ? GOOD : '#ff6a5c'; g.strokeStyle = c; g.globalAlpha = 0.55; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x0, q.y0); g.lineTo(q.x, q.y); g.stroke(); g.globalAlpha = 1; g.fillStyle = q.friend ? '#0b5c42' : '#fff'; g.strokeStyle = c; g.lineWidth = 3.5; g.beginPath(); if (q.friend) g.rect(q.x - 10, q.y - 7, 20, 14); else { g.moveTo(q.x, q.y + 11); g.lineTo(q.x - 9, q.y - 7); g.lineTo(q.x + 9, q.y - 7); g.closePath(); } g.fill(); g.stroke(); if (q.friend) pill(g, 'Repair', q.x, q.y - 14, '#0b5c42', '#fff', 13); }
      for (const b of w.bursts) { const r = reach(b); if (!r) { g.strokeStyle = GOLD; g.lineWidth = 2; g.setLineDash([5, 6]); dot(g, b.x, b.y, WIDE); g.stroke(); g.setLineDash([]); } else { g.fillStyle = 'rgba(143,193,255,.4)'; g.strokeStyle = '#fff'; g.lineWidth = 3; dot(g, b.x, b.y, r); g.fill(); g.stroke(); } }
      const on = w.charge >= 1, c = on ? look.accent || GOLD : '#8795ab'; for (const [q, z] of [[DARK, 7], [c, 3]]) { g.strokeStyle = q; g.lineWidth = z; dot(g, w.x, w.y, 13); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; g.moveTo(w.x + 8 * Math.cos(a), w.y + 8 * Math.sin(a)); g.lineTo(w.x + 24 * Math.cos(a), w.y + 24 * Math.sin(a)); } g.stroke(); } for (let q = 0; q < CHARGES; q++) { g.fillStyle = q < Math.floor(w.charge) ? GOLD : 'rgba(4,18,43,.8)'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.fillRect(w.x - 23 + q * 12, w.y + 29, 9, 6); g.strokeRect(w.x - 23 + q * 12, w.y + 29, 9, 6); }
    },
    after, spot: (e) => [e.x, e.y], cells: () => [['Charges', `${Math.floor(w.charge)} of ${CHARGES}`], ['Time left', `${Math.ceil(SHIFT - w.time)} s`]],
    tip: () => (w.time < 10 ? `Aim with ${arrows()}, or point. Press ${hint('jump')} to open a pulse ahead of an attack.` : w.charge < 1 ? 'No charges. Wait for one to refill.' : w.falls.some((q) => q.friend && q.y < 200) ? 'A green repair message is coming. Let it through.' : ''),
  };
}

const MOVE = { pause: 'Pause' };
export const pack = {
  games: GAMES, views: { air: rescueView, space: repairView, cyber: defendView }, list: 'Reports', gone: { air: 'left', space: 'lost', cyber: 'down' }, fragile: { cyber: 'one hit left' },
  keys: { air: { left: 'Fly left', right: 'Fly right', up: 'Climb', down: 'Descend', jump: 'Drop aid', ...MOVE }, space: { left: 'Push left', right: 'Push right', up: 'Push up', down: 'Push down', jump: 'Hold to brake', ...MOVE }, cyber: { left: 'Aim left', right: 'Aim right', up: 'Aim up', down: 'Aim down', jump: 'Open a pulse', ...MOVE } },
  mouse: { air: 'The helicopter follows the mouse, and a click drops aid.', space: 'The satellite flies toward the mouse. Hold the button to brake.', cyber: 'Aim with the mouse, and click to open a pulse.' },
  touch: { air: 'Drop aid', space: 'Brake', cyber: 'Pulse' },
  words: { air: ['Groups safe', 'safe'], space: ['Satellites repaired', 'repaired'], cyber: ['Services running', 'running'] }, unit: { air: 'Groups brought to safety', space: 'Satellites repaired', cyber: 'Services running' }, waste: 'Repair messages blocked',
  hurt: { shot: 'You were hit. Everyone aboard went back to wait.', ground: 'You hit a hill. Climb before you move.', hard: 'That landing was too hard. Come down slowly.', junk: 'Debris hit you.', ram: 'You hit that satellite too fast.', down: 'A service went down.' },
  news: { air: { aboard: 'They are aboard.', good: 'Safe at base.', aid: `Aid delivered. They can wait ${AID} more seconds.`, miss: 'That aid missed. Drop it beside an urgent place.', away: 'One group gave up waiting.' }, space: { good: 'Satellite repaired.', stock: 'Parts loaded.', away: 'A battery ran out.' }, cyber: { waste: 'You blocked a repair message.', mail: 'A service is repaired.', boom: 'A service took a hit.', empty: 'No charges left.' } },
  why: {
    air: { short: 'Too few groups made it back to base.', lives: 'You lost the last helicopter.' }, space: { short: 'Too few satellites are working again.', lives: 'You lost the last repair satellite.' }, cyber: { short: 'Too many services went down.', lives: 'Three services went down.' },
  },
  tips: {
    air: 'Go to the urgent places first, and carry three groups each trip. If you can\'t get to one in time, drop aid as you fly over.',
    space: 'Let go early and drift. Start braking about halfway to the satellite, and take two repairs on each trip.',
    cyber: 'Protect the services that can take only one hit. Aim below an attack, because it keeps falling while the pulse opens.',
  },
};
