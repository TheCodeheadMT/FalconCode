// Draws the three Phase 2 games. The rules are in phase2.js.
import { calm } from './games.js';
import { hint } from './controls.js';
import { Scenery } from './scenery.js';
import { BLUE, GOLD, GOOD, RED, TAU, dot, paint, pic, pill } from './phase-shell.js';
import { FIELD, GAMES, GUARD, HOME, PASS, PUSH, SHIELD, SKY, SPAN } from './phase2.js';

const HEAD = '"Barlow Condensed"', blink = (w, t) => w.safe > 0 && !calm && Math.floor(t * 9) % 2;
const arrows = () => ['up', 'left', 'down', 'right'].map(hint).join(', ');
// Fit the whole field on screen, and turn a point on screen into a point in the game.
const fit = (w, h, edge = 0) => ({ size: (W, H) => Math.min(W / (w + edge), H / (h + edge)), world: (x, y, W, H, k) => ({ x: (x - W / 2) / k + w / 2, y: (y - H / 2) / k + h / 2 }) });

// ---------- Clear skies ----------
function skyView(w, art, tags, look) {
  const scene = new Scenery(['morning', 'night', 'dusk'][w.at], true), clouds = Array.from({ length: 9 }, (_, i) => [((i * 733) % 1000) / 1000, ((i * 397) % 1000) / 1000, 0.6 + ((i * 7) % 5) / 6]), puff = scene.look === 'night' ? '120,150,200' : '255,255,255';
  const jet = (g, s) => { const strong = s.strong; g.fillStyle = strong ? '#7c1f1a' : '#4b4038'; g.strokeStyle = strong ? '#ffb0a4' : '#e2d2bd'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-44, 3); g.lineTo(-20, -6); g.lineTo(14, -8); g.lineTo(32, -26); g.lineTo(42, -26); g.lineTo(38, -4); g.lineTo(42, 6); g.lineTo(6, 10); g.lineTo(-24, 9); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-6, 3); g.lineTo(26, 18); g.lineTo(34, 17); g.lineTo(18, 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ffcf6b'; g.beginPath(); g.ellipse(-16, -7, 9, 4, 0, 0, TAU); g.fill(); g.fillStyle = `rgba(255,150,60,${calm ? 0.8 : 0.6 + Math.random() * 0.4})`; g.beginPath(); g.moveTo(41, -3); g.lineTo(62, 1); g.lineTo(41, 5); g.fill(); };
  return {
    ...fit(SKY.w, SKY.h),
    draw(g, W, H, k, t) {
      g.save(); g.translate(W / 2 - (SKY.w * k) / 2, H / 2 - (SKY.h * k) / 2); g.scale(k, k); const side = (W / k - SKY.w) / 2, over = (H / k - SKY.h) / 2, wide = SKY.w + side * 2, roll = calm ? 0 : t * 260;
      g.save(); g.translate(-side, over); scene.sky(g, roll, wide, -over * 2); g.restore();
      for (const [x, y, z] of clouds) { const cx = (((x * (wide + 400) - roll * z * 0.7) % (wide + 400)) + wide + 400) % (wide + 400) - 200 - side, cy = 30 + y * 430; g.fillStyle = `rgba(${puff},${0.1 + z * 0.13})`; for (const [a, b, r] of [[0, 0, 34], [38, 6, 26], [-40, 8, 24], [14, -14, 26]]) { g.beginPath(); g.ellipse(cx + a * z, cy + b * z, r * z * 1.5, r * z * 0.7, 0, 0, TAU); g.fill(); } }
      for (const s of w.sites) {
        if (!w.live(s)) continue;
        if (s.mode === 'set' || s.mode === 'dive') { g.fillStyle = 'rgba(255,80,66,.2)'; g.fillRect(-side, s.y - 28, s.x + side - 40, 56); g.strokeStyle = '#ff5a4d'; g.lineWidth = 2; g.setLineDash([12, 9]); g.strokeRect(-side - 4, s.y - 28, s.x + side - 36, 56); g.setLineDash([]); }
        g.save(); g.translate(s.x, s.y); jet(g, s); if (s.warn > 0) { g.fillStyle = 'rgba(255,240,150,.95)'; dot(g, -46, 3, 7 + 9 * (1 - s.warn / w.flash)); g.fill(); g.strokeStyle = '#ff5a4d'; g.lineWidth = 3; g.stroke(); } g.restore();
        g.fillStyle = '#04122b'; g.fillRect(s.x - 30, s.y - 42, 60, 9); g.fillStyle = s.strong ? RED : GOLD; g.fillRect(s.x - 28, s.y - 40, (56 * s.hp) / s.full, 5); pill(g, `${tags[s.i].name}${s.strong ? ', strong' : ''}`, s.x, s.y - 52, s.strong ? '#8c1d14' : 'rgba(4,18,43,.88)', '#fff', 16);
      }
      g.lineCap = 'round'; for (const b of w.rounds) { g.strokeStyle = '#04122b'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x - 18, b.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#ffe98a'; g.lineWidth = 3; g.stroke(); } g.lineCap = 'butt';
      for (const b of w.shots) { g.fillStyle = '#fff'; g.strokeStyle = '#ff3b2e'; g.lineWidth = 5; dot(g, b.x, b.y, 7); g.fill(); g.stroke(); }
      if (!blink(w, t)) {
        g.save(); g.translate(w.x, w.y); g.rotate(Math.max(-0.22, Math.min(0.22, w.vy / 1400))); if (art) { g.shadowColor = 'rgba(200,226,255,.95)'; g.shadowBlur = 9 * k; pic(g, art, 0, 0, 142); g.shadowBlur = 0; } else { g.fillStyle = look.primary || '#aeb8c2'; g.strokeStyle = '#04122b'; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 2); g.lineTo(14, -9); g.lineTo(-28, -8); g.lineTo(-44, -26); g.lineTo(-50, -4); g.lineTo(-46, 8); g.lineTo(20, 9); g.closePath(); g.fill(); g.stroke(); } g.restore();
        g.fillStyle = '#04122b'; g.fillRect(w.x - 32, w.y + 34, 64, 10); g.fillStyle = w.jam ? '#ff5a4d' : w.heat > 0.7 ? '#ffb14d' : GOOD; g.fillRect(w.x - 30, w.y + 36, 60 * Math.min(1, w.heat), 6); if (w.jam) pill(g, 'Gun jammed', w.x, w.y + 62, '#8c1d14', '#fff', 15);
      }
    },
    after(g, k, H, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, e.y],
    cells: () => [['Got away', w.sites.filter((s) => s.gone).length], ['Gun heat', `${Math.round(Math.min(1, w.heat) * 100)}%`]],
    tip: () => (w.jam ? 'The gun jammed. Dodge until it cools.' : w.sites.some((s) => s.mode === 'set' && !s.done) ? 'A pilot is about to dive. Leave the red lane.' : w.time < 9 ? `Move with ${arrows()}, or point. Hold ${hint('jump')} to fire, and let go to cool the gun.` : ''),
  };
}

// ---------- Clear signal ----------
function signalView(w, art, tags, look) {
  const S = 560, at = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
  const board = paint(S * 2, S * 2, (g) => {
    g.scale(2, 2); g.translate(S / 2, S / 2); const f = g.createRadialGradient(0, 0, 20, 0, 0, S / 2); f.addColorStop(0, '#123463'); f.addColorStop(1, '#071a35'); g.fillStyle = f; dot(g, 0, 0, FIELD + 42); g.fill();
    g.strokeStyle = 'rgba(143,193,255,.22)'; g.lineWidth = 1; for (const r of [40, SHIELD, 122, 168, FIELD]) { dot(g, 0, 0, r); g.stroke(); } for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; g.beginPath(); g.moveTo(...at(a, FIELD + (i % 6 ? 34 : 28))); g.lineTo(...at(a, FIELD + 42)); g.stroke(); }
  });
  const stars = Array.from({ length: 200 }, (_, i) => [((i * 7919) % 1000) / 1000, ((i * 104729) % 997) / 997, 0.6 + (i % 5) * 0.3]);
  return {
    size: (W, H) => Math.min(W, H) / S, world: (x, y, W, H, k) => ({ x: (x - W / 2) / k, y: (y - H / 2) / k }),
    draw(g, W, H, k, t) {
      g.fillStyle = '#040d1f'; g.fillRect(0, 0, W, H); g.fillStyle = '#dfe9ff'; for (const [x, y, r] of stars) { g.globalAlpha = 0.3 + r * 0.3; g.fillRect(x * W, y * H, r, r); } g.globalAlpha = 1;
      g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.drawImage(board, -S / 2, -S / 2, S, S);
      for (const p of w.pulses) {
        const c = p.friend ? GOOD : p.back ? GOLD : '#ff6a5c';
        if (p.wait > 0) { const f = 1 - p.wait / w.lead; g.strokeStyle = c; g.globalAlpha = 0.35 + f * 0.6; g.lineWidth = 2; g.setLineDash([7, 8]); g.beginPath(); g.moveTo(...at(p.a, FIELD - 20)); g.lineTo(...at(p.a, SHIELD + 6)); g.stroke(); g.setLineDash([]); g.lineWidth = 4; dot(g, ...at(p.a, FIELD), 23 + 16 * (1 - f)); g.stroke(); g.globalAlpha = 1; if (p.friend) pill(g, 'Message', ...at(p.a, FIELD + 6), GOOD, '#04162f', 15); continue; }
        g.strokeStyle = c; for (const [i, d] of [0, 13, 26].entries()) { const r = p.r + (p.back ? -d : d); if (r < 6) continue; g.globalAlpha = 1 - i * 0.3; g.lineWidth = 6 - i * 1.3; g.beginPath(); g.arc(0, 0, r, p.a - 0.17, p.a + 0.17); g.stroke(); } g.globalAlpha = 1;
      }
      w.sites.forEach((s, i) => {
        const c = s.done ? '#5d7598' : s.strong ? RED : BLUE; g.fillStyle = '#04122b'; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); if (s.strong) { g.moveTo(s.x, s.y - 23); g.lineTo(s.x + 23, s.y); g.lineTo(s.x, s.y + 23); g.lineTo(s.x - 23, s.y); g.closePath(); } else g.arc(s.x, s.y, 18, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = c; g.font = `700 21px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, s.x, s.y + 1); if (s.done) { g.strokeStyle = GOOD; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x + 8, s.y + 14); g.lineTo(s.x + 14, s.y + 20); g.lineTo(s.x + 25, s.y + 6); g.stroke(); } else if (s.strong) for (let q = 0; q < s.hp; q++) { g.fillStyle = RED; dot(g, ...at(s.a - 0.035 + q * 0.07, FIELD + 33), 5); g.fill(); }
      });
      const hot = w.push > 0; if (hot) { g.strokeStyle = `rgba(255,216,110,${w.push / PUSH})`; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, SHIELD + 6 + 22 * (1 - w.push / PUSH), w.a - SPAN, w.a + SPAN); g.stroke(); }
      g.lineCap = 'round'; g.strokeStyle = '#04122b'; g.lineWidth = 15; g.beginPath(); g.arc(0, 0, SHIELD - 5, w.a - SPAN, w.a + SPAN); g.stroke(); g.strokeStyle = hot ? '#fff' : w.cool > 0 ? '#7d8fae' : GOLD; g.lineWidth = 9; g.stroke(); g.lineCap = 'butt';
      if (!blink(w, t)) { if (art) pic(g, art, 0, 0, 84); else { g.fillStyle = look.accent || GOLD; g.fillRect(-9, -11, 18, 22); g.fillStyle = '#5b86c9'; g.fillRect(-42, -7, 28, 14); g.fillRect(14, -7, 28, 14); } }
    },
    after(g, k, H, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, e.y],
    cells: () => [['Messages through', w.got], ['Pass ends in', `${Math.ceil(PASS - w.time)} s`]],
    tip: () => (w.pulses.some((p) => p.friend && p.wait > 0) ? 'A friendly message is coming. Turn the shield away from it.' : w.time < 11 ? `Turn the shield with ${hint('left')} and ${hint('right')}, or point. Press ${hint('jump')} just before a red pulse hits the shield.` : ''),
  };
}

// ---------- Cut the links ----------
function linkView(w, _art, tags, look) {
  const W0 = 960, H0 = 540;
  const board = paint(W0 * 2, H0 * 2, (g) => {
    g.scale(2, 2); g.fillStyle = '#0a1f3f'; g.fillRect(0, 0, W0, H0); g.strokeStyle = 'rgba(120,170,235,.12)'; g.lineWidth = 1; for (let x = 0; x <= W0; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H0); g.stroke(); } for (let y = 0; y <= H0; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W0, y); g.stroke(); }
    for (const c of w.lines) { g.fillStyle = 'rgba(3,12,30,.75)'; g.fillRect(c.x - 23, 0, 46, H0); g.strokeStyle = 'rgba(255,143,127,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(c.x - 23, 0); g.lineTo(c.x - 23, H0); g.moveTo(c.x + 23, 0); g.lineTo(c.x + 23, H0); g.stroke(); g.strokeStyle = 'rgba(255,143,127,.4)'; g.lineWidth = 3; for (let y = 30; y < H0; y += 60) { const d = Math.sign(c.v) * 6; g.beginPath(); g.moveTo(c.x - 7, y - d); g.lineTo(c.x, y + d); g.lineTo(c.x + 7, y - d); g.stroke(); } }
    g.fillStyle = 'rgba(111,227,180,.1)'; g.fillRect(0, 0, 90, H0); g.strokeStyle = 'rgba(111,227,180,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 0); g.lineTo(90, H0); g.stroke();
  });
  return {
    ...fit(W0, H0, 20),
    draw(g, W, H, k, t) {
      g.fillStyle = '#050f22'; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2 - (W0 * k) / 2, H / 2 - (H0 * k) / 2); g.scale(k, k); g.drawImage(board, 0, 0, W0, H0);
      w.sites.forEach((s, i) => {
        const open = w.unlocked(s), c = s.done ? GOOD : s.strong ? RED : BLUE; g.strokeStyle = s.done ? 'rgba(93,117,152,.35)' : 'rgba(143,193,255,.2)'; g.lineWidth = 4; g.setLineDash(s.done ? [5, 12] : []); g.beginPath(); g.moveTo(90, s.y); g.lineTo(HOME + 14, s.y); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#04122b'; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.roundRect(HOME + 16, s.y - 23, 76, 46, 6); g.fill(); g.stroke(); g.fillStyle = c; g.font = `700 24px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, HOME + 42, s.y + 1);
        if (s.done) { g.lineWidth = 5; g.beginPath(); g.moveTo(HOME + 60, s.y); g.lineTo(HOME + 67, s.y + 8); g.lineTo(HOME + 80, s.y - 9); g.stroke(); } else if (s.strong) { g.strokeStyle = open ? GOOD : RED; g.lineWidth = 4; g.strokeRect(HOME + 62, s.y - 2, 18, 13); g.beginPath(); g.arc(HOME + 71 + (open ? 9 : 0), s.y - 4, 6, Math.PI, 0); g.stroke(); if (!open) { g.fillStyle = RED; g.fillRect(HOME + 9, s.y - 25, 7, 50); } }
      });
      g.save(); g.beginPath(); g.rect(0, 0, W0, H0); g.clip(); for (const c of w.lines) for (const y of w.guards(c)) { g.fillStyle = '#6d1a12'; g.strokeStyle = '#ff8f7f'; g.lineWidth = 3; g.beginPath(); g.roundRect(c.x - GUARD.w, y - GUARD.h, GUARD.w * 2, GUARD.h * 2, 6); g.fill(); g.stroke(); g.fillStyle = '#ffd9d3'; const d = Math.sign(c.v); g.beginPath(); g.moveTo(c.x - 7, y + 6 * d); g.lineTo(c.x + 7, y + 6 * d); g.lineTo(c.x, y + 15 * d); g.fill(); } g.restore();
      g.strokeStyle = '#8fc1ff'; g.lineWidth = 3; g.strokeRect(0, 0, W0, H0);
      if (!blink(w, t)) { g.save(); g.translate(w.x, w.y); if (w.dash) { g.fillStyle = 'rgba(255,216,110,.4)'; dot(g, -14 * Math.cos(w.face), -14 * Math.sin(w.face), 15); g.fill(); } g.fillStyle = 'rgba(111,227,180,.25)'; dot(g, 0, 0, 19); g.fill(); g.rotate((w.face || 0) + Math.PI / 4); g.fillStyle = look.primary || '#e8edf3'; g.strokeStyle = '#04122b'; g.lineWidth = 2.5; g.fillRect(-9, -9, 18, 18); g.strokeRect(-9, -9, 18, 18); g.fillStyle = look.accent || GOLD; dot(g, 0, 0, 5); g.fill(); g.restore(); if (w.cool > 0) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.arc(w.x, w.y, 23, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - w.cool / 1.3)); g.stroke(); } }
    },
    after(g, k, H, sparks, dt) { sparks.draw(g, dt); g.restore(); }, spot: (e) => [e.x, e.y],
    cells: () => [['Time left', `${Math.ceil(w.clock)} s`], ['Dash', w.cool > 0 ? 'charging' : 'ready']],
    tip: () => (w.shut ? 'Locked. Wait beside it until the lock turns green.' : w.time < 10 ? `Move with ${arrows()}, or point. Press ${hint('jump')} while moving to dash.` : ''),
  };
}

const MOVE = { left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down', pause: 'Pause' };
export const pack = {
  games: GAMES, views: { air: skyView, space: signalView, cyber: linkView }, list: 'Threats',
  keys: { air: { ...MOVE, jump: 'Hold to fire' }, space: { left: 'Turn left', right: 'Turn right', jump: 'Push the shield', pause: 'Pause' }, cyber: { ...MOVE, jump: 'Dash' } },
  mouse: { air: 'The aircraft follows the mouse. Hold the mouse button to fire.', space: 'The shield points at the mouse, and a click pushes it.', cyber: 'The probe follows the mouse, and a click makes it dash.' },
  touch: { air: 'Hold to fire', space: 'Push', cyber: 'Dash' },
  words: { air: ['Shot down', 'shot down'], space: ['Silenced', 'silenced'], cyber: ['Links cut', 'cut'] }, unit: { air: 'Pilots shot down', space: 'Jammers silenced', cyber: 'Links cut' }, waste: 'Friendly messages blocked',
  hurt: { shot: 'Hit by enemy fire.', ram: 'An enemy hit you.', jam: 'Jamming hit the satellite.', guard: 'A guard packet caught you. Back to the start.' },
  news: { air: { good: 'Enemy down.', away: 'One got away.' }, space: { good: 'Jammer silenced.', chip: 'Hit. That jammer needs one more.', block: 'Blocked. Push to send it back.', waste: 'You blocked a friendly message.', mail: 'Message received.' }, cyber: { good: 'Link cut.' } },
  why: {
    air: { short: 'Too many enemy pilots got past you.', lives: 'You lost the last aircraft.' },
    space: { short: 'The pass ended with too many jammers still working.', lives: 'The satellite took too much jamming.' },
    cyber: { short: 'Time ran out with too many links still working.', lives: 'The guards caught the last probe.' },
  },
  tips: {
    air: 'Fire in short bursts while you match a pilot\'s height, and keep moving between shots. A nose flash means you should change direction.',
    space: 'Turn to the dashed line as soon as it appears, then wait. Push when the pulse is almost touching the shield.',
    cyber: 'Cross one column at a time and rest in the gaps. Guards in each column always move the same way, so cross behind one.',
  },
};
