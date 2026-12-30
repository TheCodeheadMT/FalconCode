// Draws a side-scrolling training level and reads the keyboard and mouse. The rules are in platformer.js.
import { FLAT } from './skins.js';
import { h, sound } from './ui.js';
import { Sparks, arena, calm } from './games.js';
import { FLOOR, FRIENDLY_LIMIT, GUN, VIEW_H, World } from './platformer.js';
import { bindings, hint } from './controls.js';
import { Scenery } from './scenery.js';

const HEAD = '"Barlow Condensed"', PM = 40;                              // pixels for each meter of a sprite
const LABELS = { ENGAGE: ['#ff6a5c', '#2a0503'], TRACK: ['#ffc72c', '#2a1e00'], HOLD: ['#8fd0ff', '#03213a'] };
const TIPS = {
  move: () => `Move with ${hint('left')} and ${hint('right')}. Your visor labels everyone ahead.`, jump: () => `Jump with ${hint('jump')}. Hold it to jump higher.`,
  fire: () => `Aim with the mouse and click to fire, or press ${hint('fire')}. Rounds reach 45 meters, so close in until the label says ENGAGE.`, crouch: () => `Hold ${hint('down')} to crouch under incoming rounds.`,
  support: () => `Pick up a radio, then press ${hint('support')} to call your aircraft.`, roll: () => `Press ${hint('roll')} to roll. Nothing can hit you at the start of a roll.`,
  drone: () => 'Drones keep moving while your round flies. Aim at the round marker ahead of them.', grenade: () => 'A ring on the ground shows where a grenade will land. Move out of it.', boss: () => 'The dish on top is the weak point. Wait for your timer, then hit it.',
};
const NEWS = { flag: 'Checkpoint reached. Armor restored.', friendly: 'Cease fire! That was a friendly.', open: 'Shield down! Hit the dish.', shield: 'The shield is back up.', stage: 'Good hits. The jammer starts again.', boss: 'The OPFOR commander is here.' };
const WARN = { low: 'Low shot: jump', high: 'High shot: crouch', lob: 'Grenades: move', drones: 'Drones launching', charge: 'It is charging: get up high' };

// Plain figures, for computers that can't draw the 3D models.
function simple(look) {
  const pose = (near, far, lean = 0) => {
    const legs = [far, near].map(([hip, knee]) => { const k = [Math.sin(hip) * 0.4, -0.9 + Math.cos(hip) * 0.4]; return [k, [k[0] + Math.sin(hip + knee) * 0.44, k[1] + Math.cos(hip + knee) * 0.44]]; }), sink = -0.05 - Math.max(...legs.map(([, f]) => f[1]));
    const c = document.createElement('canvas'); c.width = 165; c.height = 226; const g = c.getContext('2d'); g.scale(110, 110); g.translate(0.75, 2.0 + sink); g.lineCap = 'round';
    const limb = (a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    for (const [k, f] of legs) { limb([0, -0.9], k, 0.17, look.suit); limb(k, f, 0.14, look.suit); limb(f, [f[0] + 0.12, f[1]], 0.12, '#17191c'); }
    g.translate(0, -0.9); g.rotate(lean); limb([0, -0.05], [0, -0.45], 0.3, look.suit); g.fillStyle = look.skin; g.beginPath(); g.arc(0.03, -0.72, 0.12, 0, 7); g.fill(); g.fillStyle = look.helmet; g.beginPath(); g.arc(0, -0.77, 0.15, 2.4, 6.4); g.fill(); g.fillStyle = look.stripe; g.fillRect(-0.1, -0.92, 0.2, 0.04);
    return { img: c, w: 1.5, h: 2.05, l: -0.75, b: -0.05, sx: 0.43 * Math.sin(lean), sy: 0.9 + 0.43 * Math.cos(lean) - sink };
  };
  const run = Object.fromEntries(Array.from({ length: 8 }, (_, i) => { const f = (i / 8) * 6.2832, s = (q) => [0.6 * Math.sin(q), -0.2 - Math.max(0, Math.cos(q))]; return ['run' + i, pose(s(f), s(f + Math.PI), 0.08)]; }));
  const a = document.createElement('canvas'); a.width = 154; a.height = 105; const g = a.getContext('2d'); g.scale(110, 110); g.translate(0.35, 0.35); g.fillStyle = '#23282e'; if (look.gun !== false) { g.fillRect(0.1, -0.05, 0.85, 0.09); g.fillRect(0.3, 0, 0.08, 0.2); } g.strokeStyle = look.suit; g.lineWidth = 0.12; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0.1, 0.16); g.lineTo(look.gun === false ? 0.1 : 0.4, look.gun === false ? 0.45 : 0.06); g.stroke();
  return { idle: pose([0.1, 0], [-0.15, 0]), jump: pose([1, -1.3], [0, -0.9]), fall: pose([0.5, -0.5], [-0.3, -0.6]), crouch: pose([2.05, -2.45], [0.75, -2.3], 1.15), tagged: pose([0, -1.5], [0, -1.5]), ...run, arms: { img: a, w: 1.4, h: 0.95, l: -0.35, b: -0.6 } };
}
const plain = (look) => ({ me: simple({ suit: { 'suit-midnight': '#2b4378', 'suit-aggressor': '#25282d', 'suit-field': '#8a8562', ...FLAT }[look.suit] || '#6a7560', skin: look.skin, helmet: look.helmet, stripe: look.stripe }), foe: simple({ suit: '#96703f', skin: '#8f5d40', helmet: '#4a3623', stripe: '#d8353b' }), blue: simple({ suit: '#2b4378', skin: '#b98262', helmet: '#2f6fe0', stripe: '#fff' }), civ: simple({ suit: '#4c6f9c', skin: '#dba67f', helmet: '#2a2019', stripe: '#2a2019', gun: false }), paint: look.primary || '#8b949c' });

export function platformer({ n, tools, art, look, relaxed, hard, done }) {
  art = art || plain(look);
  const world = new World(n, tools, hard), scene = new Scenery(world.level.look), sparks = new Sparks(), pops = [];
  const map = bindings(), held = new Set(), pointer = { on: false, x: 0, y: 0, fire: false };
  let bank = 0, paused = false, ended = 0, shake = 0, glow = 0, k = 1, wide = 720, warning = null, top = 0, tipOf = '', stopped = false;
  // Status row and tips are ordinary text, so they stay sharp and screen readers can find them.
  const cells = {}, cell = (id, name) => h('div', {}, h('dt', {}, name), (cells[id] = h('dd', {})));
  const hud = h('dl', { class: 'hud' }, cell('lives', 'Lives'), cell('armor', 'Armor'), cell('mag', 'Rounds'), cell('radio', 'Radios'), cell('friendly', 'Friendlies tagged'), cell('score', 'Score'));
  const set = (id, v) => { if (cells[id].textContent !== v) cells[id].textContent = v; };
  const tip = h('p', { class: 'tip', role: 'status' }), menu = h('div', { class: 'paused', hidden: true });
  const say = (t) => { if (tip.textContent !== t) tip.textContent = t; };

  const pause = (on) => {
    if (ended || paused === on) return; paused = on; held.clear(); pointer.fire = false; menu.hidden = !on;
    if (on) { menu.replaceChildren(h('div', { role: 'dialog', 'aria-label': 'Paused' }, h('h2', {}, 'Paused'), h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: () => pause(false) }, 'Resume'), h('a', { class: 'btn', href: '#/training' }, 'Leave level')))); menu.querySelector('.primary').focus(); } else view.box.focus();
  };
  const down = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (map.pause.includes(e.code)) { e.preventDefault(); if (!e.repeat) pause(!paused); return; }
    if (paused || !Object.values(map).some((c) => c.includes(e.code))) return;
    if (e.target.closest?.('a,button') && e.code === 'Space') return;
    e.preventDefault(); held.add(e.code); if (map.fire.includes(e.code)) pointer.on = false;
  };
  const release = (e) => held.delete(e.code), blur = () => pause(true);
  const is = (id) => map[id].some((c) => held.has(c));

  function advance(dt) {
    bank += Math.min(0.1, dt) * (relaxed ? 0.65 : 1);
    const point = pointer.on ? { x: pointer.x / k + world.camera, y: pointer.y / k - top } : null;
    while (bank >= 1 / 60) {
      bank -= 1 / 60;
      const keys = { left: is('left'), right: is('right'), up: is('up'), down: is('down'), jump: is('jump') || (pointer.on && is('up')), fire: is('fire') || pointer.fire, roll: is('roll'), reload: is('reload'), support: is('support') };
      world.step(keys, point); for (const e of world.events.splice(0)) react(e);
    }
    if (world.over && !ended) { ended = performance.now(); say({ won: 'Training objective complete.', lives: hard ? 'You were hit.' : 'Out of lives.', friendly: 'Exercise stopped: too many friendlies tagged.' }[world.over]); setTimeout(() => { if (!stopped) done({ stars: world.stars(), why: world.over, score: world.score, friendly: world.friendly, lost: world.lost, hard: !!hard }); }, 1500); }
  }
  const pop = (x, y, text, c) => pops.push({ x, y, text, c, t: 1 });
  function react(e) {
    const c = { spark: '#ffe6a3', hit: '#ffd08a', tag: '#ffc72c', crash: '#ff8a3d', boom: '#ff8a5c', friendly: '#8fd0ff', clang: '#7fd4ff', land: null, flash: '#fff' }[e.name];
    if (e.name === 'boom') sparks.add(e.x, e.y, c, 34); else if (c) sparks.add(e.x, e.y, c, e.name === 'spark' || e.name === 'clang' ? 6 : 18);
    if (e.name === 'tag') pop(e.x, e.y - 30, 'Tagged +100', '#ffe08a'); if (e.name === 'crash') pop(e.x, e.y - 20, 'Down +150', '#ffe08a'); if (e.name === 'friendly') pop(e.x, e.y - 40, 'FRIENDLY -150', '#8fd0ff'); if (e.name === 'pick') pop(e.x, e.y - 20, e.kind === 'med' ? 'Armor +1' : 'Radio +1', '#b9f5cf');
    if (e.name === 'warn') warning = { text: WARN[e.kind], t: 1.5 };
    if (!calm && ['boom', 'hurt', 'crash', 'cannon'].includes(e.name)) shake = 7; if (e.name === 'hurt') glow = 1;
    if (NEWS[e.name]) { say(NEWS[e.name]); tipOf = 'news'; setTimeout(() => { if (tipOf === 'news') tipOf = ''; }, 3200); }
    const s = { shot: 'shot', tag: 'hit', crash: 'hit', hit: 'tap', hurt: 'miss', friendly: 'miss', down: 'miss', flag: 'win', won: 'win', pick: 'buy', boom: 'boom', clang: 'clang', open: 'win', warn: 'warn', cannon: 'boom', ready: 'tap', support: 'buy' }[e.name]; if (s) sound.play(s);
  }

  // ---------- drawing ----------
  const pic = (g, p, x, y, m = PM) => g.drawImage(p.img, x + p.l * m, y - (p.b + p.h) * m, p.w * m, p.h * m);
  function figure(g, set, c, { pose, aim = null, spin = 0, alpha = 1 }) {
    const x = c.x + c.w / 2, y = c.y + c.h, p = set[pose] || set.idle; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(c.face || 1, 1);
    if (spin) { g.translate(0, -22); g.rotate(spin); g.translate(0, 22); }
    pic(g, p, 0, 0);
    if (!spin) { g.translate(p.sx * PM, -p.sy * PM); if (aim != null) g.rotate(Math.atan2(Math.sin(aim), Math.cos(aim) * (c.face || 1))); pic(g, set.arms, 0, 0); }
    g.restore();
  }
  const running = (c) => 'run' + (Math.floor((c.stride || 0) / 17) % 8);
  function pill(g, text, x, y, [bg, ink], size = 15) { g.font = `700 ${size}px ${HEAD}`; const w = g.measureText(text).width + 12; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - size, w, size + 5, 3); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(text, x, y); }
  function flag(g, x, y, color, lit) { g.fillStyle = '#d5dbe2'; g.fillRect(x - 2, y - 96, 4, 96); g.fillStyle = lit ? color : '#7a8796'; g.beginPath(); g.moveTo(x + 2, y - 94); g.lineTo(x + 46, y - 80); g.lineTo(x + 2, y - 64); g.fill(); }

  function draw(g, w, H, dt) {
    if (!paused) advance(dt);
    wide += ((world.boss ? 1010 : 720) - wide) * Math.min(1, dt * 3 + (calm ? 1 : 0));                  // step back so the whole boss arena fits
    k = Math.min(H / VIEW_H, w / wide); const W = w / k, cam = Math.round(world.camera * k) / k, p = world.player, t = world.time; world.view = W; top = H / k - VIEW_H;
    g.save(); g.scale(k, k); g.translate(0, top); scene.sky(g, cam, W, -top); if (shake > 0) { shake = Math.max(0, shake - dt * 30); g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); }
    g.translate(-cam, 0); const near = (o, m = 80) => o.x + (o.w || 0) > cam - m && o.x < cam + W + m;
    g.fillStyle = scene.P.pit; g.fillRect(cam - 20, 500, W + 40, 60);
    for (const s of world.solids) if (near(s)) if (s.kind === 'ground') scene.ground(g, s, cam); else scene.prop(g, s);
    for (const f of world.flags) if (near(f)) flag(g, f.x, f.y, '#4be3a0', f.up);
    if (world.end && near(world.end)) { flag(g, world.end.x, world.end.y, '#ffc72c', true); pill(g, 'FINISH', world.end.x + 14, world.end.y - 104, ['#ffc72c', '#002554']); }
    for (const i of world.items) if (near(i)) { const y = i.y + (calm ? 0 : Math.sin(t * 3 + i.x) * 3); g.fillStyle = i.kind === 'med' ? '#f4f7fa' : '#2c4a75'; g.beginPath(); g.roundRect(i.x, y, 28, 26, 5); g.fill(); g.strokeStyle = '#0a1a33'; g.lineWidth = 2; g.stroke(); if (i.kind === 'med') { g.fillStyle = '#c8202f'; g.fillRect(i.x + 11, y + 5, 6, 16); g.fillRect(i.x + 6, y + 10, 16, 6); } else { g.fillStyle = '#ffc72c'; g.fillRect(i.x + 6, y + 9, 10, 12); g.fillRect(i.x + 19, y - 10, 3, 31); } }

    for (const c of world.pals) if (near(c)) figure(g, art[c.kind], c, { pose: Math.abs(Math.cos(c.t * 0.9)) > 0.25 ? running(c) : 'idle', aim: c.kind === 'blue' ? (c.face > 0 ? 0.55 : Math.PI - 0.55) : null });
    for (const f of world.foes) if (near(f) && (!f.out || f.out < 6)) {
      if (f.kind === 'drone') { if (f.out) { if (f.out > 0.8) continue; g.save(); g.globalAlpha = 1 - f.out; g.translate(f.x + 22, f.y + 11 + f.out * 260); g.rotate(f.out * 6); if (art.drone) pic(g, art.drone, 0, 0, 34); g.restore(); continue; } if (art.drone) pic(g, art.drone, f.x + 22, f.y + 11, 34); else { g.fillStyle = '#2a2622'; g.fillRect(f.x, f.y + 6, f.w, 10); } continue; }
      if (f.out) { figure(g, art.foe, f, { pose: 'tagged', aim: f.face > 0 ? -1.35 : Math.PI + 1.35, alpha: Math.min(1, 6 - f.out) }); continue; }     // kneels with the rifle raised, out of the exercise
      const aim = f.aim > 0 || f.burst ? Math.atan2(p.y + p.h - f.y - f.h, p.x - f.x) : f.kind === 'gren' ? (f.face > 0 ? -0.9 : Math.PI + 0.9) : f.face > 0 ? 0.25 : Math.PI - 0.25;
      if (f.aim > 0) { g.strokeStyle = 'rgba(255,90,77,.75)'; g.lineWidth = 1.5; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(f.x + 13, f.y + f.h - GUN); g.lineTo(p.x + 13, p.y + p.h - GUN); g.stroke(); g.setLineDash([]); }
      if (f.flash) g.filter = 'brightness(1.8)'; figure(g, art.foe, f, { pose: 'idle', aim: f.burst ? f.lock : aim }); g.filter = 'none';
      if (f.kind === 'gren') { g.fillStyle = '#d8353b'; g.beginPath(); g.arc(f.x + 13 - f.face * 13, f.y + 26, 8, 0, 7); g.fill(); }
    }
    if (world.boss) drawBoss(g, world.boss, t);
    figure(g, art.me, p, { pose: world.stop > 0 ? 'tagged' : p.roll || p.low ? 'crouch' : !p.ground ? (p.vy < 0 ? 'jump' : 'fall') : Math.abs(p.vx) > 5 ? running(p) : 'idle', aim: p.aim, spin: p.roll ? (0.42 - p.roll) * 15 * (p.rollTo * p.face) : 0, alpha: p.safe && !p.roll && !calm && Math.floor(t * 10) % 2 ? 0.45 : 1 });
    if (world.jet) { const j = world.jet, y = 96 - top * 0.4; if (art.craft) pic(g, art.craft, j.x, y + (art.craft.b + art.craft.h / 2) * 26, 26); else { g.fillStyle = art.paint; g.beginPath(); g.moveTo(j.x + 120, y); g.lineTo(j.x - 120, y - 16); g.lineTo(j.x - 90, y + 14); g.fill(); } }

    for (const s of world.shots) { const a = Math.atan2(s.vy, s.vx), len = s.shell ? 15 : 13; g.strokeStyle = s.mine ? '#fff6cf' : '#ff5a4d'; g.lineWidth = s.shell ? 15 : 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - Math.cos(a) * len, s.y - Math.sin(a) * len); g.stroke(); if (!s.mine) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } }
    for (const b of world.bombs) {
      if (b.boom) { g.globalAlpha = 1 - b.boom / 0.35; g.fillStyle = b.kind === 'paint' ? '#ff6a5c' : '#e9d9c2'; g.beginPath(); g.arc(b.x, b.y, b.r * Math.min(1, 0.4 + b.boom * 4), 0, 7); g.fill(); g.globalAlpha = 1; continue; }
      if (b.mark) { g.strokeStyle = '#fff'; g.lineWidth = 5; for (const c of ['#7a0f0f', '#ff6a5c']) { g.strokeStyle = c; g.beginPath(); g.ellipse(b.mark.x, b.mark.y - 3, 78, 9, 0, 0, 7); g.stroke(); g.lineWidth = 2; } }
      g.fillStyle = b.fuse > 0 && Math.floor(t * 16) % 2 ? '#fff' : b.kind === 'paint' ? '#ff6a5c' : '#2f3b2c'; g.beginPath(); g.arc(b.x, b.y, 8, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
    }
    // What the cadet's programs add to the picture
    if (world.stop <= 0) for (const c of [...world.foes.filter((f) => !f.out), ...world.pals]) if (near(c, 0)) { const word = world.label(c); pill(g, word, c.x + c.w / 2, c.y - (c.kind === 'drone' ? 12 : 22), LABELS[word] || ['#e9edf2', '#1b2430']); }
    if (n > 1) for (const d of world.foes) if (d.kind === 'drone' && !d.out && near(d, 0) && world.metersTo(d) < 48) { const a = world.leadOf(d); g.strokeStyle = '#04122b'; g.lineWidth = 5; for (const c of ['#04122b', '#ffe08a']) { g.strokeStyle = c; g.beginPath(); g.arc(a.x, a.y, 11, 0, 7); g.moveTo(a.x - 17, a.y); g.lineTo(a.x + 17, a.y); g.moveTo(a.x, a.y - 17); g.lineTo(a.x, a.y + 17); g.stroke(); g.lineWidth = 2; } }
    sparks.draw(g, dt);
    for (const q of pops) { q.t -= dt * 0.8; g.globalAlpha = Math.max(0, Math.min(1, q.t * 2)); pill(g, q.text, q.x, q.y - (1 - q.t) * 34, ['rgba(4,18,43,.85)', q.c], 18); } while (pops[0]?.t <= 0) pops.shift(); g.globalAlpha = 1;
    if (pointer.on && !ended) { const x = pointer.x / k + cam, y = pointer.y / k - top; g.lineWidth = 4; for (const c of ['#04122b', '#fff']) { g.strokeStyle = c; g.beginPath(); g.arc(x, y, 10, 0, 7); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * 5, y + b * 5); g.lineTo(x + a * 16, y + b * 16); } g.stroke(); g.lineWidth = 2; } }
    g.translate(cam, 0); if (world.boss) bossBar(g, world.boss, W, -top);
    if (p.reload > 0) { g.fillStyle = 'rgba(4,18,43,.8)'; g.fillRect(p.x - cam - 17, p.y - 34, 60, 8); g.fillStyle = '#ffc72c'; g.fillRect(p.x - cam - 16, p.y - 33, 58 * (1 - p.reload), 6); }
    if (glow > 0) { glow = Math.max(0, glow - dt * 2.5); g.strokeStyle = `rgba(255,80,70,${glow * 0.7})`; g.lineWidth = 26; g.strokeRect(0, -top, W, VIEW_H + top); }
    g.restore();
    set('lives', String(world.lives)); set('armor', world.hard ? 'One hit' : `${Math.max(0, p.armor)} of ${world.full}`); set('mag', p.reload ? 'Reloading' : String(p.mag)); set('radio', String(world.radios)); set('friendly', `${world.friendly} of ${FRIENDLY_LIMIT}`); set('score', String(world.score));
    if (!ended && tipOf !== 'news') { const at = p.x / 40, s = [...world.level.signs].reverse().find((q) => at > q[0] - 5 && at < q[0] + 12); const id = s ? s[2] : 'none'; if (id !== tipOf) { tipOf = id; say(s ? TIPS[id]() : ''); } }
  }
  function drawBoss(g, b, t) {
    if (b.done) g.globalAlpha = 0.6; const cx = b.x + b.w / 2, rattle = b.move?.kind === 'charge' && !calm ? Math.sin(t * 60) * 2 : 0;
    if (b.flash) g.filter = 'brightness(1.5)'; if (art.boss) pic(g, art.boss, cx + rattle, FLOOR, PM); else { g.fillStyle = '#8a6a42'; g.fillRect(b.x, b.y + 30, b.w, 90); }
    const d = world.dish(), up = b.shield ? 14 : 0; if (art.dish) pic(g, art.dish, d.x + d.w / 2 + rattle, d.y + d.h - 6 + up, 48); else { g.fillStyle = '#ff5a4d'; g.fillRect(d.x + 20, d.y + 10, 36, 40); } g.filter = 'none';
    if (!b.shield && !b.done) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([10, 7]); g.lineDashOffset = calm ? 0 : -t * 30; g.beginPath(); g.ellipse(d.x + d.w / 2, d.y + d.h / 2, 52, 44, 0, 0, 7); g.stroke(); g.setLineDash([]); pill(g, 'HIT HERE', d.x + d.w / 2, d.y - 22, ['#ff6a5c', '#2a0503'], 17); }
    if (b.move && !b.move.fired && ['low', 'high'].includes(b.move.kind)) { const y = FLOOR - (b.move.kind === 'low' ? 18 : 55); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(b.x - 4, y, 6 + b.move.t * 14, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,224,138,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, y); g.lineTo(b.x - 700, y); g.stroke(); }
    if (b.shield) { const f = g.createRadialGradient(cx, FLOOR - 60, 90, cx, FLOOR - 60, 200); f.addColorStop(0, 'rgba(90,190,255,.03)'); f.addColorStop(1, `rgba(120,215,255,${b.clang ? 0.6 : 0.32})`); g.fillStyle = f; g.strokeStyle = '#a9e4ff'; g.lineWidth = b.clang ? 4 : 2; g.beginPath(); g.ellipse(cx, FLOOR, 188, 212, 0, Math.PI, 0); g.fill(); g.stroke(); }
    g.globalAlpha = 1;
  }
  function bossBar(g, b, W, y) {
    if (b.done) return; const w = Math.min(420, W - 60), x = (W - w) / 2; g.fillStyle = '#0b1d38'; g.strokeStyle = '#4b6da1'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x - 14, y + 12, w + 28, 74, 6); g.fill(); g.stroke(); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 19px ${HEAD}`; g.fillText(`OPFOR commander, part ${b.part + 1} of 3`, x, y + 34);
    g.fillStyle = '#33445f'; g.fillRect(x, y + 42, w, 9); g.fillStyle = '#ff6a5c'; g.fillRect(x, y + 42, (w * b.hp) / 10, 9); g.font = `600 19px ${HEAD}`; g.fillStyle = b.shield ? '#8fd0ff' : '#ffe08a';
    g.fillText(b.shield ? `Jammer at ${b.charge}%. Shield down in ${b.shown} s` : `Shield down! ${Math.ceil(b.open)} s left`, x, y + 74);
    if (warning && warning.t > 0 && !paused) { warning.t -= 1 / 60; pill(g, warning.text, W / 2, y + 122, ['#ffc72c', '#2a1e00'], 24); }
  }

  const view = arena(draw); view.box.tabIndex = 0; view.box.setAttribute('role', 'application'); view.box.setAttribute('aria-label', 'Training level. Uses the keyboard, or the keyboard and mouse.'); view.box.append(menu);
  const place = (e) => { const r = view.box.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = true; };
  view.box.addEventListener('pointermove', place); view.box.addEventListener('pointerdown', (e) => { if (e.target.closest('.paused')) return; place(e); if (e.button === 0) { pointer.fire = true; view.box.focus(); } }); view.box.addEventListener('contextmenu', (e) => e.preventDefault());
  const lift = () => { pointer.fire = false; }; addEventListener('pointerup', lift); addEventListener('keydown', down); addEventListener('keyup', release); addEventListener('blur', blur);
  setTimeout(() => view.box.focus(), 50);
  return { world, pause, el: h('div', { class: 'level' }, hud, view.box, tip), stop: () => { stopped = true; view.stop(); removeEventListener('pointerup', lift); removeEventListener('keydown', down); removeEventListener('keyup', release); removeEventListener('blur', blur); } };
}
