// Draws the three Phase 3 games. The rules are in phase3.js.
import { calm } from './games.js';
import { hint } from './controls.js';
import { BLUE, GOLD, GOOD, RED, TAU, dot, paint, pic, pill } from './phase-shell.js';
import { AREA, BASE, BLOCK, BOOST, BOX, BUS, FALL, GAMES, GUNS, HIT, LIMIT, PACKET, PASSES, RELAY, TOWN, WALL, ZONE } from './phase3.js';

const HEAD = '"Barlow Condensed"', DARK = '#04122b', { w: W0, h: H0 } = AREA, blink = (w, t) => w.safe > 0 && !calm && Math.floor(t * 9) % 2, arrows = () => ['up', 'left', 'down', 'right'].map(hint).join(', ');
const size = (W, H) => Math.min(W / W0, H / H0), world = (x, y, W, H, k) => ({ x: (x - W / 2) / k + W0 / 2, y: (y - H / 2) / k + H0 / 2 });
const enter = (g, W, H, k) => { g.save(); g.translate(W / 2 - (W0 * k) / 2, H / 2 - (H0 * k) / 2); g.scale(k, k); };
const number = (g, text, x, y, c, px = 20) => { g.fillStyle = c; g.font = `700 ${px}px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1); };
const tick = (g, x, y) => { g.strokeStyle = GOOD; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x - 3, y + 8); g.lineTo(x + 11, y - 9); g.stroke(); };
const after = (g, k, H, sparks, dt) => { sparks.draw(g, dt); g.restore(); };
const some = (seed) => { let n = seed; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
/** A pale edge around a dark shape keeps it readable on any ground. */
const tag = (g, s, name, x, y) => pill(g, s.done ? `${name}, hit` : s.strong ? `${name}, on alert` : name, x, y, s.done ? '#1c6b4c' : s.strong ? '#8c1d14' : 'rgba(4,18,43,.9)', '#fff', 16);

// ---------- Precision strike ----------
const LAND = [['#6f8a5a', '#7f9a62', '#647d55', '#93a068'], ['#2f4960', '#36536b', '#2a4257', '#3d5a6f'], ['#a08a5c', '#ae9767', '#927d54', '#b7a273']];
function strikeView(w, art, tags, look) {
  const C = LAND[w.at], r = some(41 + w.at); let cam = 0;
  const tile = paint(W0 * 2, H0 * 2, (g) => {
    g.scale(2, 2); g.fillStyle = C[0]; g.fillRect(0, 0, W0, H0); for (let x = 0; x < W0; x += 160) for (let y = 0; y < H0; y += 108) { g.fillStyle = C[Math.floor(r() * 4)]; g.fillRect(x, y, 160, 108); g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 2; const up = r() < 0.5; for (let q = 8; q < (up ? 160 : 108); q += 11) { g.beginPath(); if (up) { g.moveTo(x + q, y); g.lineTo(x + q, y + 108); } else { g.moveTo(x, y + q); g.lineTo(x + 160, y + q); } g.stroke(); } }
    for (let i = 0; i < 70; i++) { const x = 14 + r() * (W0 - 28), y = r() * H0, z = 5 + r() * 9; g.fillStyle = 'rgba(0,0,0,.2)'; dot(g, x + 3, y + 4, z); g.fill(); g.fillStyle = w.at === 1 ? '#1e3947' : '#4d6b42'; dot(g, x, y, z); g.fill(); }
  });
  const road = (g, wide, path) => { g.lineJoin = 'round'; for (const [c, t] of [['rgba(0,0,0,.28)', wide + 6], ['#565b60', wide]]) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); path(); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.setLineDash([14, 14]); g.beginPath(); path(); g.stroke(); g.setLineDash([]); };
  return {
    size, world: (x, y, W, H, k) => { const p = world(x, y, W, H, k); return { x: p.x + cam, y: p.y }; },
    draw(g, W, H, k, t) {
      cam = w.x - 190; g.fillStyle = C[2]; g.fillRect(0, 0, W, H); enter(g, W, H, k); const side = (W / k - W0) / 2; g.beginPath(); g.rect(-side - 1, 0, W0 + side * 2 + 2, H0); g.clip(); g.translate(-cam, 0);
      const l = cam - side, e = cam + W0 + side; for (let x = Math.floor(l / W0) * W0; x < e; x += W0) g.drawImage(tile, x, 0, W0 + 0.5, H0);
      road(g, 17, () => { g.moveTo(-600, 270); for (const s of w.sites) { g.lineTo(s.x - 190, s.y); g.lineTo(s.x + 190, s.y); } g.lineTo(w.end + 1500, 270); }); for (const s of w.sites) if (s.bus && s.x > l - 80 && s.x < e + 80) road(g, 24, () => { g.moveTo(s.x, -20); g.lineTo(s.x, H0 + 20); });
      for (const s of w.sites) {
        if (s.x < l - 100 || s.x > e + 100) continue; g.save(); g.translate(s.x, s.y); g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(-22, -16, 56, 44); g.fillStyle = s.done ? '#2c2724' : s.strong ? '#7c2d24' : '#4d5665'; g.strokeStyle = s.done ? '#5a4b42' : s.strong ? '#ffc4ba' : '#d5deea'; g.lineWidth = 2.5; g.fillRect(-28, -21, 56, 42); g.strokeRect(-28, -21, 56, 42); if (!s.done) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(-28, 0); g.lineTo(28, 0); g.moveTo(0, -21); g.lineTo(0, 21); g.stroke(); g.globalAlpha = 1; }
        if (s.done) { g.fillStyle = '#ff9a3d'; for (const [x, y, z] of [[-9, 3, 9], [8, -5, 11], [12, 9, 7]]) { dot(g, x, y, z * (calm ? 0.8 : 0.7 + 0.25 * Math.sin(t * 9 + x))); g.fill(); } g.fillStyle = 'rgba(40,36,36,.55)'; for (let q = 0; q < 4; q++) { dot(g, 10 + q * 14, -12 - q * 15, 11 + q * 5); g.fill(); } } else { g.strokeStyle = s.strong ? RED : GOLD; g.lineWidth = 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x * 40, y * 20); g.lineTo(x * 40, y * 34); g.lineTo(x * 26, y * 34); g.stroke(); } }
        g.restore(); tag(g, s, tags[s.i].name, s.x, s.y < 110 ? s.y + 62 : s.y - 44);
        if (s.bus) { const b = w.busAt(s); g.save(); g.translate(b.x, b.y); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-7, -13, 22, 34); g.fillStyle = '#fff'; g.strokeStyle = '#0b6e4f'; g.lineWidth = 3; g.beginPath(); g.roundRect(-10, -17, 20, 34, 4); g.fill(); g.stroke(); g.fillStyle = '#0b6e4f'; g.fillRect(-7, -4, 14, 8); g.restore(); if (!s.done) { g.strokeStyle = GOOD; g.lineWidth = 2; g.setLineDash([5, 6]); dot(g, b.x, b.y, BUS - HIT + 10); g.stroke(); g.setLineDash([]); } pill(g, 'Bus', b.x + 36, b.y + 5, '#0b5c42', '#fff', 14); }
      }
      for (const q of w.guns) if (q.x > l - 60 && q.x < e + 60) { g.fillStyle = '#3a2a22'; g.strokeStyle = '#ffd0a0'; g.lineWidth = 2.5; dot(g, q.x, q.y, 14); g.fill(); g.stroke(); const a = Math.atan2(w.y - q.y, w.x - q.x); g.lineWidth = 6; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 21 * Math.cos(a), q.y + 21 * Math.sin(a)); g.stroke(); }
      for (const q of [...w.guns, ...w.sites]) if (q.warn > 0 && !q.done) { g.strokeStyle = '#ff3b2e'; g.lineWidth = 4; dot(g, q.x, q.y, 24 + 34 * (q.warn / w.lead)); g.stroke(); }
      const a = w.aim(), armed = w.bombs > 0 && w.rest <= 0; for (const [c, z] of [[DARK, 7], [armed ? '#fff' : '#aab4c4', 3]]) { g.strokeStyle = c; g.lineWidth = z; dot(g, a.x, a.y, HIT - 10); g.stroke(); g.beginPath(); g.moveTo(a.x - 38, a.y); g.lineTo(a.x - 12, a.y); g.moveTo(a.x + 12, a.y); g.lineTo(a.x + 38, a.y); g.moveTo(a.x, a.y - 38); g.lineTo(a.x, a.y - 12); g.moveTo(a.x, a.y + 12); g.lineTo(a.x, a.y + 38); g.stroke(); }
      for (const b of w.falling) { const f = b.t / FALL, x = b.x0 + (b.x - b.x0) * f, y = b.y0 + (b.y - b.y0) * f, z = 13 - 6 * f; g.save(); g.translate(x, y); g.fillStyle = '#20262e'; g.strokeStyle = GOLD; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, z, z * 0.42, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
      for (const m of w.shots) { if (m.missile) { g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.fillStyle = 'rgba(255,190,90,.9)'; g.beginPath(); g.moveTo(-14, -4); g.lineTo(-30 - (calm ? 0 : Math.random() * 8), 0); g.lineTo(-14, 4); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#c3281c'; g.lineWidth = 3; g.beginPath(); g.roundRect(-14, -5, 28, 10, 5); g.fill(); g.stroke(); g.restore(); } else { g.fillStyle = '#fff'; g.strokeStyle = '#ff3b2e'; g.lineWidth = 5; dot(g, m.x, m.y, 7); g.fill(); g.stroke(); } }
      if (!blink(w, t)) {
        const bank = Math.max(-0.2, Math.min(0.2, w.vy / 1300)); if (art) { g.save(); g.globalAlpha = 0.3; g.filter = 'brightness(0)'; g.translate(w.x + 16, w.y + 24); g.rotate(bank); pic(g, art, 0, 0, 104); g.restore(); }
        g.save(); g.translate(w.x, w.y); g.rotate(bank); if (art) { g.shadowColor = 'rgba(235,245,255,.9)'; g.shadowBlur = 6 * k; pic(g, art, 0, 0, 104); } else { g.fillStyle = look.primary || '#8c97a3'; g.strokeStyle = DARK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(44, 0); g.lineTo(-26, 54); g.lineTo(-38, 52); g.lineTo(-18, 14); g.lineTo(-34, 0); g.lineTo(-18, -14); g.lineTo(-38, -52); g.lineTo(-26, -54); g.closePath(); g.fill(); g.stroke(); g.fillStyle = look.accent || GOLD; dot(g, 12, 0, 5); g.fill(); } g.restore();
      }
    },
    after, spot: (e) => [e.x, e.y], cells: () => [['Bombs', w.bombs], ['Pass', `${w.pass} of ${PASSES}`]],
    tip: () => (w.x < 850 && w.pass === 1 ? `Move with ${arrows()}, or point. Press ${hint('jump')} when the cross is on a target.` : w.sites.some((s) => s.warn > 0 && !s.done) ? 'A missile is about to launch. Get ready to change direction.' : ''),
  };
}

// ---------- Guide the strike ----------
function guideView(w, _art, tags, look) {
  const board = paint(W0 * 2, H0 * 2, (g) => {
    const r = some(7 + w.at); g.scale(2, 2); g.fillStyle = '#0a1f3f'; g.fillRect(0, 0, W0, H0); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(70,120,150,.05)' : 'rgba(20,60,110,.12)'; g.beginPath(); g.ellipse(r() * W0, r() * H0, 40 + r() * 120, 25 + r() * 60, r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(120,170,235,.13)'; g.lineWidth = 1; for (let x = 0; x <= W0; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H0); g.stroke(); } for (let y = 0; y <= H0; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W0, y); g.stroke(); }
  }), trail = [];
  return {
    size, world,
    draw(g, W, H, k, t) {
      g.fillStyle = '#050f22'; g.fillRect(0, 0, W, H); enter(g, W, H, k); g.beginPath(); g.rect(0, 0, W0, H0); g.clip(); g.drawImage(board, 0, 0, W0, H0);
      for (const b of w.beams()) { const f = g.createRadialGradient(b.x, b.y, 10, b.x, b.y, w.r); f.addColorStop(0, 'rgba(111,227,180,.1)'); f.addColorStop(1, 'rgba(111,227,180,.24)'); g.fillStyle = f; dot(g, b.x, b.y, w.r); g.fill(); g.strokeStyle = 'rgba(111,227,180,.75)'; g.lineWidth = 2.5; g.setLineDash([10, 7]); g.stroke(); g.setLineDash([]); g.fillStyle = GOOD; g.fillRect(b.x - 5, b.y - 6, 10, 12); g.fillRect(b.x - 22, b.y - 4, 14, 8); g.fillRect(b.x + 8, b.y - 4, 14, 8); }
      for (const z of w.zones) { g.fillStyle = 'rgba(200,50,40,.4)'; g.strokeStyle = RED; g.lineWidth = 3; dot(g, z.x, z.y, ZONE); g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(z.x - 11, z.y - 11); g.lineTo(z.x + 11, z.y + 11); g.moveTo(z.x + 11, z.y - 11); g.lineTo(z.x - 11, z.y + 11); g.stroke(); }
      for (const z of w.towns) { g.fillStyle = 'rgba(220,232,250,.16)'; g.strokeStyle = '#dfe9ff'; g.lineWidth = 2; g.setLineDash([4, 5]); dot(g, z.x, z.y, TOWN); g.fill(); g.stroke(); g.setLineDash([]); g.fillStyle = '#dfe9ff'; for (const [x, y] of [[-13, 2], [1, -9], [9, 5]]) { g.fillRect(z.x + x - 5, z.y + y - 3, 11, 9); g.beginPath(); g.moveTo(z.x + x - 7, z.y + y - 3); g.lineTo(z.x + x + 0.5, z.y + y - 10); g.lineTo(z.x + x + 8, z.y + y - 3); g.fill(); } pill(g, 'Town', z.x, z.y + TOWN - 3, 'rgba(4,18,43,.9)', '#dfe9ff', 13); }
      w.sites.forEach((s, i) => {
        const c = s.done ? GOOD : s.strong ? RED : GOLD; g.fillStyle = DARK; g.strokeStyle = c; g.lineWidth = 3.5; dot(g, s.x, s.y, 17); g.fill(); g.stroke(); if (s.done) tick(g, s.x, s.y); else { number(g, i + 1, s.x, s.y, c); g.lineWidth = 2.5; for (let q = 0; q < 4; q++) { const a = q * (TAU / 4); g.beginPath(); g.moveTo(s.x + 19 * Math.cos(a), s.y + 19 * Math.sin(a)); g.lineTo(s.x + 26 * Math.cos(a), s.y + 26 * Math.sin(a)); g.stroke(); } if (s.strong) { g.strokeStyle = '#ff6a5c'; g.lineWidth = 9; g.beginPath(); g.arc(s.x, s.y, GUNS - 4, s.face - WALL, s.face + WALL); g.stroke(); } }
      });
      const q = w.shot; if (!q) trail.length = 0; else if (!trail.length || Math.hypot(trail[trail.length - 1][0] - q.x, trail[trail.length - 1][1] - q.y) > 7) trail.push([q.x, q.y]); g.strokeStyle = look.accent || GOLD; g.lineWidth = 2.5; g.globalAlpha = 0.6; g.beginPath(); trail.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = DARK; g.strokeStyle = BLUE; g.lineWidth = 3; g.fillRect(BASE.x - 19, BASE.y - 19, 38, 38); g.strokeRect(BASE.x - 19, BASE.y - 19, 38, 38);
      const ship = (x, y, a, on) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = look.primary || '#e8edf3'; g.strokeStyle = on ? '#fff' : '#ff6a5c'; g.lineWidth = 2; g.beginPath(); g.moveTo(17, 0); g.lineTo(6, -4); g.lineTo(-2, -13); g.lineTo(-7, -13); g.lineTo(-5, -4); g.lineTo(-13, -6); g.lineTo(-13, 6); g.lineTo(-5, 4); g.lineTo(-7, 13); g.lineTo(-2, 13); g.lineTo(6, 4); g.closePath(); g.fill(); g.stroke(); g.restore(); };
      if (q) { ship(q.x, q.y, q.a, q.link); if (!q.link) { g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.setLineDash([6, 7]); g.beginPath(); g.moveTo(q.x + 20 * Math.cos(q.a), q.y + 20 * Math.sin(q.a)); g.lineTo(q.x + 130 * Math.cos(q.a), q.y + 130 * Math.sin(q.a)); g.stroke(); g.setLineDash([]); pill(g, 'No signal', q.x, q.y - 22, '#8c1d14', '#fff', 14); } }
      else { ship(BASE.x, BASE.y, w.a, true); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.setLineDash([7, 8]); g.beginPath(); g.moveTo(BASE.x + 26 * Math.cos(w.a), BASE.y + 26 * Math.sin(w.a)); g.lineTo(BASE.x + 190 * Math.cos(w.a), BASE.y + 190 * Math.sin(w.a)); g.stroke(); g.setLineDash([]); }
    },
    after, spot: (e) => [e.x, e.y], cells: () => [['Signal', w.shot && !w.shot.link ? 'none' : 'good'], ['Time left', `${Math.ceil(LIMIT - w.time)} s`]],
    tip: () => (w.shot && !w.shot.link ? 'No signal. It flies straight until a circle reaches it.' : w.time < 10 ? `Turn with ${hint('left')} and ${hint('right')}, or point. Press ${hint('jump')} to launch, then hold it to go faster.` : ''),
  };
}

// ---------- Break in ----------
function breakView(w, _art, tags, look) {
  const board = paint(W0 * 2, H0 * 2, (g) => { g.scale(2, 2); const f = g.createLinearGradient(0, 0, 0, H0); f.addColorStop(0, '#12305e'); f.addColorStop(1, '#07172f'); g.fillStyle = f; g.fillRect(0, 0, W0, H0); g.strokeStyle = 'rgba(120,170,235,.1)'; g.lineWidth = 1; for (let x = 0; x <= W0; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H0); g.stroke(); } for (let y = 0; y <= H0; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W0, y); g.stroke(); } });
  const tail = [];
  return {
    size: (W, H) => Math.min(W / (W0 + 16), H / (H0 + 8)), world,
    draw(g, W, H, k, t) {
      g.fillStyle = '#050f22'; g.fillRect(0, 0, W, H); enter(g, W, H, k); g.drawImage(board, 0, 0, W0, H0); g.strokeStyle = '#8fc1ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H0); g.lineTo(0, 0); g.lineTo(W0, 0); g.lineTo(W0, H0); g.stroke();
      for (const s of w.sites) if (s.warn > 0 && !s.done) { g.fillStyle = 'rgba(255,80,66,.25)'; g.fillRect(s.x - 11, s.y, 22, H0 - s.y); g.strokeStyle = '#ff5a4d'; g.lineWidth = 2; g.setLineDash([10, 9]); g.strokeRect(s.x - 11, s.y, 22, H0 - s.y + 10); g.setLineDash([]); }
      for (const q of w.blocks) { g.fillStyle = '#2d5796'; g.strokeStyle = '#8fc1ff'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(q.x - BLOCK.w, q.y - BLOCK.h, BLOCK.w * 2, BLOCK.h * 2, 3); g.fill(); g.stroke(); }
      w.sites.forEach((s) => { const c = s.done ? '#50688c' : s.strong ? RED : GOLD; g.fillStyle = s.done ? 'rgba(4,18,43,.6)' : DARK; g.strokeStyle = c; g.lineWidth = s.done ? 1.5 : 3.5; g.beginPath(); g.roundRect(s.x - BOX.w, s.y - BOX.h, BOX.w * 2, BOX.h * 2, 5); g.fill(); g.stroke(); if (s.done) tick(g, s.x, s.y); else { number(g, tags[s.i].name.replace(' Server', ''), s.x, s.y - (s.strong ? 4 : 0), '#fff', 19); if (s.strong) for (let q = 0; q < 2; q++) { g.fillStyle = q < s.hp ? RED : '#3b4c68'; g.fillRect(s.x - 17 + q * 18, s.y + 8, 15, 5); } } });
      const f = w.friend; g.fillStyle = '#0b5c42'; g.strokeStyle = GOOD; g.lineWidth = 3; g.beginPath(); g.roundRect(f.x - 26, f.y - 20, 52, 40, 5); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(f.x - 4, f.y - 12, 8, 24); g.fillRect(f.x - 12, f.y - 4, 24, 8); pill(g, 'Hospital', Math.max(34, Math.min(W0 - 34, f.x)), f.y + 38, '#0b5c42', '#fff', 14);
      for (const q of w.traces) { g.fillStyle = '#fff'; g.strokeStyle = '#ff3b2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x, q.y + 16); g.lineTo(q.x - 9, q.y - 8); g.lineTo(q.x + 9, q.y - 8); g.closePath(); g.fill(); g.stroke(); }
      const b = w.ball; if (b) { tail.push([b.x, b.y]); if (tail.length > 12) tail.shift(); if (!calm) tail.forEach(([x, y], i) => { g.globalAlpha = i / 26; g.fillStyle = w.hot ? '#ffd76b' : look.accent || GOLD; dot(g, x, y, (PACKET * i) / 12); g.fill(); }); g.globalAlpha = 1; if (w.hot) { g.fillStyle = 'rgba(255,215,107,.35)'; dot(g, b.x, b.y, 18); g.fill(); } } else tail.length = 0;
      g.fillStyle = w.hot ? '#fff3c4' : '#fff'; g.strokeStyle = look.accent || GOLD; g.lineWidth = 3; dot(g, b ? b.x : w.x, b ? b.y : RELAY.y - 21, PACKET); g.fill(); g.stroke();
      if (!blink(w, t)) { const up = w.push > 0 ? 5 * (w.push / BOOST) : 0; g.fillStyle = look.primary || '#dfe6ee'; g.strokeStyle = w.push > 0 ? '#ffd76b' : w.cool > 0 ? '#7d8fae' : '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(w.x - RELAY.w, RELAY.y - 7 - up, RELAY.w * 2, 15, 7); g.fill(); g.stroke(); g.fillStyle = look.accent || GOLD; for (const x of [-34, 0, 34]) g.fillRect(w.x + x - 8, RELAY.y - 2 - up, 16, 4); }
    },
    after, spot: (e) => [e.x, e.y], cells: () => [['Boost', w.hot > 0 ? 'on' : 'off'], ['Time left', `${Math.ceil(w.clock)} s`]],
    tip: () => (w.sites.some((s) => s.warn > 0 && !s.done && Math.abs(s.x - w.x) < RELAY.w + 20) ? 'A trace is about to fall on you. Leave the red lane.' : !w.ball ? `Press ${hint('jump')} to send the packet.` : w.time < 12 ? `Move with ${hint('left')} and ${hint('right')}, or point. Press ${hint('jump')} just as the packet lands to boost it.` : ''),
  };
}

export const pack = {
  games: GAMES, views: { air: strikeView, space: guideView, cyber: breakView }, list: 'Targets',
  keys: { air: { left: 'Slow down', right: 'Speed up', up: 'Move up', down: 'Move down', jump: 'Release a bomb', pause: 'Pause' }, space: { left: 'Turn left', right: 'Turn right', jump: 'Launch, then hold to go faster', pause: 'Pause' }, cyber: { left: 'Move left', right: 'Move right', jump: 'Send the packet, then boost it', pause: 'Pause' } },
  mouse: { air: 'The aircraft follows the mouse, and a click releases a bomb.', space: 'The weapon turns toward the mouse. Click to launch, then hold the button to go faster.', cyber: 'The relay follows the mouse, and a click sends or boosts the packet.' },
  touch: { air: 'Release', space: 'Launch, hold for speed', cyber: 'Boost' },
  words: { air: ['Targets hit', 'hit'], space: ['Targets hit', 'hit'], cyber: ['Servers taken', 'taken'] }, unit: { air: 'Targets hit', space: 'Targets hit', cyber: 'Servers taken' }, waste: { air: 'Bombs that hit a bus', space: 'Weapons that reached a town', cyber: 'Hits on the hospital server' },
  hurt: { shell: 'A shell hit you.', missile: 'A missile hit you.', zone: 'That weapon flew into a defense zone.', wall: 'The guns stopped it. Come in from behind.', trace: 'A trace hit your relay.', drop: 'You lost the packet.' },
  news: { air: { good: 'Target hit.', miss: 'Missed.', waste: 'That hit a bus. Wait for the road to clear.', again: 'Second pass. Hit the targets that are left.' }, space: { good: 'Target hit.', miss: 'That weapon is lost. Launch another.', waste: 'It reached a town and shut itself down.', link: 'Signal is back. Steer now.' }, cyber: { good: 'Server taken.', crack: 'Hit. That server needs one more.', waste: 'You hit the hospital server.', bounce: 'Boosted.' } },
  why: {
    air: { short: 'Too many targets were still standing after your last pass.', lives: 'You lost the last aircraft.' },
    space: { short: 'Time ran out with too many targets still standing.', lives: 'The defenses stopped too many weapons.' },
    cyber: { short: 'Time ran out before you took enough servers.', lives: 'You lost the last connection.' },
  },
  tips: {
    air: 'Slow down before a target with a bus, so you can wait for the road to clear. Save a few bombs for the second pass.',
    space: 'Find a circle that is moving your way and stay inside it. If there is no signal, point the weapon at open ground first.',
    cyber: 'Hit the packet with the edge of the relay to send it off at an angle. Once it is above the firewall, it hits several servers in a row.',
  },
};
