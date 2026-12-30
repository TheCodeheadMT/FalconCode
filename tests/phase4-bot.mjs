// Simple players that prove every version of the Phase 4 games can be won. Run by test_pages.py.
import { BODY, CITY, DEPOT, GAMES, HOME, HOLD, REACH, SEATS, SLOW } from '../web/js/phase4.js';

const copy = (g) => { const { rand, ...rest } = g; return Object.assign(Object.create(Object.getPrototypeOf(g)), structuredClone(rest)); };
const MOVES = [{ up: true }, { down: true }, { left: true }, { right: true }, { up: true, left: true }, { down: true, left: true }, { up: true, right: true }, { down: true, right: true }];
/** Keep the first move that avoids a hit for the next moments. */
function safest(g, first, look, hold, moves) {
  let best = first, most = -1;
  for (const m of [first, ...moves]) { const c = copy(g); let i = 0; for (; i < look && c.lost === g.lost && !c.over; i++) c.step(i < hold ? m : {}); if (i >= look || c.lost === g.lost) return m; if (i > most) { most = i; best = m; } } return best;
}
/** Which place to visit next: the urgent one with the least time, then the nearest. */
const pick = (g, list) => list.sort((a, b) => (a.strong ? a.left : 1e4 + Math.abs(a.x - g.x)) - (b.strong ? b.left : 1e4 + Math.abs(b.x - g.x)))[0];
const dodge = (g, k) => {
  if (!g.shots.length || g.safe) return k; const same = (m) => ['up', 'down', 'left', 'right'].reduce((n, q, i) => n + (!!m[q] === !!k[q] ? (i > 1 ? 3 : 1) : 0), 0);
  return safest(g, k, 45, 18, [{}, ...MOVES].sort((a, b) => same(b) - same(a)));
};
export function rescue(g) {
  const list = g.sites.filter((s) => !s.done && !s.gone && !s.on), full = g.aboard.length >= SEATS || !list.length, s = full ? null : pick(g, list), x = s ? s.x : HOME, d = x - g.x, near = Math.abs(d) < 45;
  if (g.down && near) return {}; const k = {}, floor = g.y - g.land(g.x) - 16; k.right = d - g.vx * 0.42 > 12; k.left = d - g.vx * 0.42 < -12;
  if (!near && g.y < 235) { k.left = k.right = false; k.up = true; return dodge(g, k); }
  if (near && Math.abs(g.vx) < 90) k.down = g.vy > (floor > 90 ? -170 : -75); else { k.up = g.y < 400; k.down = g.y > 440; }
  return dodge(g, k);
}
export function repair(g) {
  const list = g.sites.filter((s) => !s.done && !s.gone), go = !g.parts || (g.parts < HOLD && Math.hypot(g.x - DEPOT.x, g.y - DEPOT.y) < 90) || !list.length ? { ...DEPOT, stop: 0 } : { ...pick(g, list), stop: REACH - 4 }, dx = go.x - g.x, dy = go.y - g.y, d = Math.hypot(dx, dy) || 1;
  const v = d < go.stop + 2 ? 0 : Math.min(150, (d - go.stop) * 1.3 + 12), ex = (dx / d) * v - g.vx, ey = (dy / d) * v - g.vy, k = { right: ex > 9, left: ex < -9, down: ey > 9, up: ey < -9, act: v === 0 };
  return g.safe > 0.6 ? k : safest(g, k, 55, 26, [{ act: true }, ...MOVES]);
}
export function defend(g) {
  const at = (q, t) => ({ x: q.x + q.vx * t, y: q.y + q.vy * t }), due = (q) => (CITY.y - 16 - q.y) / q.vy, held = (q) => g.bursts.some((b) => { const t = Math.max(0, 0.5 - b.t), p = at(q, t); return Math.hypot(p.x - b.x, p.y - b.y) < 44 && b.t < 0.75; });
  const q = g.falls.filter((f) => !f.friend && f.y > 40 && g.sites[f.to].done && !held(f)).sort((a, b) => due(a) - due(b))[0]; if (!q) return { point: { x: 480, y: 300 } };
  const p = at(q, 0.45), clear = !g.falls.some((f) => f.friend && [0.2, 0.6, 1.1].some((t) => { const z = at(f, t); return Math.hypot(z.x - p.x, z.y - p.y) < 66; })), on = Math.hypot(p.x - g.x, p.y - g.y) < 14; return { point: p, act: on && clear && g.charge >= 1 && !g.was };
}
export const BOTS = { air: rescue, space: repair, cyber: defend };
export function play(domain, o) {
  const g = new GAMES[domain](o); let n = 0; while (!g.over && n++ < 60 * 220) g.step(BOTS[domain](g));
  return { domain, at: o.at, response: o.response, risk: o.risk, wide: !!o.wide, over: g.over, done: g.done, lost: g.lost, waste: g.waste, stars: g.stars(), time: Math.round(g.time), why: g.events.filter((e) => e.why).map((e) => e.why).join() };
}
/** Every scenario, enemy response and risk. urgent: the place numbers for each scenario and response. */
export const all = (urgent, only) => (only ? [only] : ['air', 'space', 'cyber']).flatMap((d) => urgent.flatMap((g, at) => [0, 1].flatMap((response) => [1, 3, 5].map((risk) => play(d, { at, response, risk, guarded: g[response], wide: risk === 3 })))));
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('phase4-bot.mjs')) {
  const runs = all(JSON.parse(process.argv[2]), process.argv[3]); console.log(JSON.stringify(runs)); if (runs.some((r) => r.over !== 'won')) process.exit(1);
}
