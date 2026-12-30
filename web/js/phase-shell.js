// What every campaign game shares: the screen around it, the keyboard, mouse and touch, and a few drawing tools.
import { h, sound } from './ui.js';
import { Sparks, arena } from './games.js';
import { bindings } from './controls.js';

const HEAD = '"Barlow Condensed"'; export const GOLD = '#ffc72c', RED = '#ff8f7f', GOOD = '#6fe3b4', BLUE = '#8fc1ff', TAU = Math.PI * 2;
export const pill = (g, text, x, y, back, ink, size = 16) => { g.font = `700 ${size}px ${HEAD}`; const w = g.measureText(text).width + 14; g.fillStyle = back; g.beginPath(); g.roundRect(x - w / 2, y - size, w, size + 7, 4); g.fill(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, x, y + 1); };
export const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
export const pic = (g, p, x, y, wide) => { const w = wide, t = (wide * p.h) / p.w; g.drawImage(p.img, x - w / 2, y - t / 2, w, t); };
export const paint = (w, t, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = t; draw(c.getContext('2d'), c); return c; };

const ENDS = { won: 'Phase objective complete.', short: 'Not enough this time.', lives: 'Out of lives.', time: 'Out of time.' };

/**
 * Start a game. pack: one phase's rules, views and words. tags: the name and status of each site or threat, as the cadet's program printed them.
 */
export function phaseGame({ pack, domain, setup, tags, art, look, relaxed, done }) {
  const world = new pack.games[domain](setup), V = pack.views[domain](world, art, tags, look), sparks = new Sparks(), map = bindings(), held = new Set(), pointer = { on: false, x: 0, y: 0, act: false };
  let bank = 0, paused = false, ended = false, stopped = false, press = false, glow = 0, clock = 0, box = [1, 1, 1], news = 0;
  const act = [...map.jump, ...map.fire], cells = {}, hud = h('dl', { class: 'hud' }), set = (name, v) => { if (!cells[name]) hud.append(h('div', {}, h('dt', {}, name), (cells[name] = h('dd', {})))); if (cells[name].textContent !== String(v)) cells[name].textContent = v; };
  const tip = h('p', { class: 'tip', role: 'status' }), menu = h('div', { class: 'paused', hidden: true }), say = (t) => { if (tip.textContent !== t) tip.textContent = t; };
  const rows = tags.map((q) => { const state = h('small', {}, q.status); return { state, li: h('li', { class: 'is-' + q.status }, h('span', {}, q.name), state) }; }), list = h('ol', { class: 'sites', 'aria-label': `${pack.list}, from your program` }, rows.map((r) => r.li));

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
    const text = e.name === 'hurt' ? pack.hurt[e.why] : pack.news[domain][e.name], c = { hurt: '#ff6a5c', good: GOOD, chip: '#ffe1a0', bounce: GOOD, block: '#8fc1ff', waste: '#ff6a5c', boom: '#ffb14d', miss: '#dfe6ee', taken: '#ff6a5c', crack: '#ffe1a0' }[e.name]; if (c) sparks.add(...V.spot(e), c, e.name === 'chip' ? 6 : 20); if (e.name === 'hurt') glow = 1; if (text) { say(text); news = 2.4; }
    const s = { drop: 'shot', fire: 'shot', launch: 'shot', crack: 'hit', tap: 'tap', link: 'tap', again: 'buy', aboard: 'buy', aid: 'buy', stock: 'buy', empty: 'warn', chip: 'hit', bounce: 'hit', block: 'tap', waste: 'miss', mail: 'buy', away: 'miss', jam: 'warn', push: 'tap', dash: 'tap', good: 'win', hurt: 'miss', taken: 'miss', boom: 'boom', warn: 'warn', radar: 'warn', land: 'hit', touch: 'hit', enough: 'buy', miss: 'tap' }[e.name]; if (s) sound.play(s);
  }
  function draw(g, W, hgt, dt) {
    const k = V.size(W, hgt); box = [W, hgt, k]; if (!paused) { advance(dt); clock += dt; }
    V.draw(g, W, hgt, k, clock); V.after(g, k, hgt, sparks, dt);
    if (glow > 0) { glow = Math.max(0, glow - dt * 2); g.strokeStyle = `rgba(255,80,70,${glow * 0.75})`; g.lineWidth = 26; g.strokeRect(0, 0, W, hgt); }
    set('Lives', world.lives); set(pack.words[domain][0], `${world.done} of ${world.goal}`); for (const [name, v] of V.cells()) set(name, v);
    world.sites.forEach((s, i) => { const t = s.done ? (s.strong && pack.fragile?.[domain]) || pack.words[domain][1] : s.taken ? 'crate lost' : s.gone ? pack.gone?.[domain] || 'got away' : tags[i].status; if (rows[i].state.textContent !== t) { rows[i].state.textContent = t; rows[i].li.classList.toggle('done', s.done); } });
    news -= dt; if (!ended && news <= 0) say(V.tip());
  }
  const view = arena(draw); view.box.tabIndex = 0; view.box.setAttribute('role', 'application'); view.box.setAttribute('aria-label', 'Campaign game. Uses the keyboard, a mouse or touch.');
  const place = (e) => { const r = view.box.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = true; }, lift = (e) => { if (e.pointerId === pointer.id) pointer.act = false; };      // the finger that steers must not stop the one that acts
  const button = h('button', { class: 'btn primary act', type: 'button', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); pointer.act = true; pointer.id = e.pointerId; press = true; } }, pack.touch[domain]);
  view.box.append(menu); view.box.addEventListener('pointermove', (e) => { if (!e.target.closest('.paused')) place(e); });
  view.box.addEventListener('pointerdown', (e) => { if (e.target.closest('.paused')) return; place(e); if (e.pointerType !== 'touch' && e.button === 0) { pointer.act = true; pointer.id = e.pointerId; press = true; } view.box.focus({ preventScroll: true }); }); view.box.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('keydown', down); addEventListener('keyup', release); addEventListener('blur', blur); setTimeout(() => view.box.focus({ preventScroll: true }), 50);
  return { world, pause, advance, el: h('div', { class: 'level phase ' + domain }, hud, h('div', { class: 'phase-top' }, view.box, button, h('aside', {}, h('h2', {}, pack.list), list)), tip), stop: () => { stopped = true; view.stop(); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); removeEventListener('keydown', down); removeEventListener('keyup', release); removeEventListener('blur', blur); } };
}
