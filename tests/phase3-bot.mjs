// Simple players that prove every version of the Phase 3 games can be won. Run by test_pages.py.
import { STEP, turn } from '../web/js/phase1.js';
import { AREA, BASE, FALL, GAMES, RELAY } from '../web/js/phase3.js';

const copy = (g) => { const { rand, ...rest } = g; return Object.assign(Object.create(Object.getPrototypeOf(g)), structuredClone(rest)); };
const MOVES = [{}, { up: true }, { down: true }, { left: true }, { right: true }, { up: true, left: true }, { down: true, left: true }, { up: true, right: true }, { down: true, right: true }];
/** Keep the first move that avoids a hit for the next second. */
function safest(g, first, moves = MOVES) {
  let best = first, most = -1;
  for (const m of [first, ...moves]) { const c = copy(g); let i = 0; for (; i < 60 && c.lost === g.lost && !c.over; i++) c.step(i < 22 ? { ...m, act: false } : {}); if (i >= 60 || c.lost === g.lost) return m; if (i > most) { most = i; best = m; } } return best;
}
export function strike(g) {
  const a = g.aim(), s = g.sites.find((q) => !q.done && q.x > a.x - 8 && !g.falling.some((b) => Math.abs(b.x - q.x) < 30)), k = {}; if (!s) return g.shots.length && !g.safe ? safest(g, k) : k;
  k.up = g.y > s.y + 6; k.down = g.y < s.y - 6; const eta = (s.x - a.x) / 165, clear = (t) => !s.bus || [-0.1, 0, 0.1].every((e) => Math.abs(g.busAt(s, g.time + t + e).y - s.y) > 70);
  if (s.bus && eta < 2.5 && !clear(eta + FALL)) { k.left = clear(eta * 1.4 + FALL); k.right = !k.left; }
  const act = Math.abs(a.x - s.x) < 14 && Math.abs(a.y - s.y) < 26 && clear(FALL); return { ...(g.shots.length && !g.safe ? safest(g, k) : k), act };
}
const BEAT = 8, HEADINGS = Array.from({ length: 17 }, (_, i) => (i - 8) * 0.17);
/** A path to any target from one of these headings, planned through both space and time. */
function route(g, headings) {
  const had = new Set(), line = headings.map((a) => ({ x: BASE.x, y: BASE.y, a, t: 0, start: a }));
  for (const q of line) for (const dir of [0, -1, 1]) {
    const n = { x: q.x, y: q.y, a: q.a, t: q.t, dir, up: q }; let end = null; for (let i = 0; i < BEAT && !end; i++) end = g.fly(n, dir, false, g.time + STEP * 2 + n.t);
    if (end?.i !== undefined) { const path = []; let e = n; for (; e.up; e = e.up) path.unshift(e.dir); return { a: e.start, path }; }
    const id = Math.round(n.x / 11) + 100 * Math.round(n.y / 11) + 10000 * (Math.round(n.a * 4) + 20); if (end || had.has(id)) continue; had.add(id); line.push(n);
  }
  return null;
}
/** Pick a heading, turn to it, then plan again from there so the timing is right. */
function guide(g) {
  const m = (g.mind ??= { wait: 0 }), stick = (d) => ({ right: d > 0, left: d < 0 }); if (g.shot) return stick(m.path?.[Math.floor(m.n++ / BEAT)] ?? 0);
  if (g.rest > 0 || m.wait-- > 0) return {}; m.go ??= route(g, HEADINGS); if (!m.go) { m.go = undefined; m.wait = 40; return {}; }
  const d = m.go.a - g.a; if (Math.abs(d) > 0.03) return stick(d); m.go = undefined; const r = route(g, [g.a]); if (!r) { m.wait = 30; return {}; } m.path = r.path; m.n = 0; return { act: true };
}
export function relay(g) {
  const b = g.ball; if (!b) return { act: !g.was, ...dodge(g, g.x) };
  let t = 0, x = b.x, vx = b.vx; if (b.vy > 0) { t = (RELAY.y - 16 - b.y) / b.vy; x = b.x + vx * t; while (x < 9 || x > AREA.w - 9) x = x < 9 ? 18 - x : 2 * (AREA.w - 9) - x; }
  if (b.vy > 0 && b.y > 330 && g.aimed !== b.vx) { g.aimed = b.vx; g.turns = (g.turns || 0) + 1; const offs = [0, -20, 20, -38, 38, -52, 52, 8, -8]; g.off = offs.map((_, i) => offs[(i + g.turns) % 9]).map((off) => { const c = copy(g); c.x = Math.max(RELAY.w, Math.min(AREA.w - RELAY.w, x - off)); for (let i = 0; i < 200 && !c.over && !(i > 60 && c.ball?.vy > 0 && c.ball.y > 420); i++) c.step({ point: { x: c.x, y: 0 } }); return { off, v: (c.sites.reduce((n, s) => n - s.hp, 0)) * 10 - c.blocks.length - (c.waste * 25) }; }).sort((p, q) => q.v - p.v)[0].off; }
  return { ...dodge(g, b.vy > 0 ? x - (g.off ?? 0) : g.x, b.vy > 0 ? t : 9), act: b.vy > 0 && t < 0.1 && !g.was };
}
/** Step out from under a trace, unless the ball needs the relay first. */
function dodge(g, want, t = 9) {
  const q = g.traces.filter((r) => r.y < RELAY.y + 16 && Math.abs(r.x - want) < RELAY.w + 12).sort((a, b) => b.y - a.y)[0], due = q ? (RELAY.y - q.y) / 330 : 9;
  if (q && (due < t || due - t < 0.3) && due < 0.75) { const l = q.x - RELAY.w - 14, r = q.x + RELAY.w + 14; want = (Math.abs(l - want) < Math.abs(r - want) && l >= RELAY.w) || r > AREA.w - RELAY.w ? l : r; } return { point: { x: want, y: 0 } };
}
export const BOTS = { air: strike, space: guide, cyber: relay };
export function play(domain, o) {
  const g = new GAMES[domain](o); let n = 0; while (!g.over && n++ < 60 * 200) g.step(BOTS[domain](g));
  return { domain, at: o.at, response: o.response, risk: o.risk, wide: !!o.wide, over: g.over, done: g.done, lost: g.lost, waste: g.waste, stars: g.stars(), time: Math.round(g.time), why: g.events.filter((e) => e.why).map((e) => e.why).join() };
}
/** Every scenario, enemy response and risk. alert: the target numbers for each scenario and response. only: a domain, or a domain and one scenario such as space-1. */
export const all = (alert, only) => (only ? [only] : ['air', 'space', 'cyber']).flatMap((o) => { const [d, one] = o.split('-'); return alert.flatMap((g, at) => (one && at !== Number(one) ? [] : [0, 1]).flatMap((response) => [0, 3, 5].map((risk) => play(d, { at, response, risk, guarded: g[response], wide: risk === 3, gift: risk === 3 && d !== 'air' })))); });
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('phase3-bot.mjs')) {
  const runs = all(JSON.parse(process.argv[2]), process.argv[3]); console.log(JSON.stringify(runs)); if (runs.some((r) => r.over !== 'won')) process.exit(1);
}
