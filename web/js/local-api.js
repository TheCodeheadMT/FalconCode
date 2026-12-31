// Stands in for the server in the GitHub Pages demo. Progress stays in this browser.
// The rules match server/app.py, except the callsign check: nobody else sees a callsign from this demo. tests/test_pages.py plays both and fails if they ever differ.
import { renumber } from './renumber.js';
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
// Python rounds halves to the nearest even number, so 62.5 becomes 62.
const round = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f; };
const BADGES = { decider: 3, toolsmith: 4, 'loop-master': 5, indexer: 6, archivist: 7, 'range-officer': 8, codebreaker: 9, 'data-analyst': 10 };

export function makeApi(X, save) {
  const { rules: R, missions: M } = X, keys = Object.keys(M), built = M[keys[0]].blocks.map((b) => b.n), tut = X.tutorial.map((c) => c.id);
  const items = Object.fromEntries(X.tutorial.map((c) => [c.id, { c }])), blocks = {};
  for (const k of keys) for (const b of M[k].blocks) {
    blocks[k + b.n] = [...b.challenges, b.game].map((c) => c.id);
    for (const c of b.challenges) items[c.id] = { k, n: b.n, c };
    items[b.game.id] = { k, n: b.n, game: true };
  }
  // Optional items: the lesson that opens each one, and what to finish first.
  const optional = {}, train = X.training.flatMap((t) => [[t.challenge.id, t.lesson], [t.game.id, t.lesson]]), levels = X.training.map((t) => t.game.id);
  train.forEach(([id, n], at) => { optional[id] = { n, first: train.slice(0, at).map(([i]) => i) }; });
  for (const t of X.training) { items[t.challenge.id] = { c: t.challenge }; items[t.game.id] = { game: true, level: true }; }
  const drafts = X.planning.challenges.map((c) => c.id), plans = X.planning.scenarios.map((s) => s.id);
  X.planning.challenges.forEach((c, at) => { items[c.id] = { c }; optional[c.id] = { n: X.planning.lesson, first: drafts.slice(0, at) }; });
  for (const id of plans) { items[id] = { game: true, plan: true }; optional[id] = { n: X.planning.lesson, first: drafts }; }
  const phaseOf = {}, phaseGames = X.phases.flatMap((p) => Object.values(p.games).map((g) => g.id)), [firsts, seconds, thirds, fourths] = X.phases.map((p) => Object.values(p.games).map((g) => g.id));
  for (const p of X.phases) {
    items[p.challenge.id] = { c: p.challenge }; optional[p.challenge.id] = { n: p.lesson, first: drafts };
    for (const [d, g] of Object.entries(p.games)) { items[g.id] = { game: true, level: true }; optional[g.id] = { n: p.lesson, first: [...drafts, p.challenge.id] }; phaseOf[g.id] = [p.n, d]; }
  }
  let u = moved(save.read());
  // Unlocked games saved before instructor mode came to the demo. Only they have finished programs with no code.
  if (u && u.teacher === undefined) u.teacher = !!u.progress[tut[0]]?.passed && u.progress[tut[0]].code === null;
  const done = (i) => !!u.progress[i]?.passed, blockDone = (k, n) => blocks[k + n].every(done);
  const tier = (k, n) => { const seen = blocks[k + n].find((i) => u.progress[i]); return seen ? u.progress[seen].tier : Math.min(3, 1 + keys.filter((q) => q !== k && blockDone(q, n)).length); };
  const lessonOpen = (n) => { const i = built.indexOf(n); return i < 1 || keys.some((k) => blockDone(k, built[i - 1])); };

  function rank(xp) {
    let level = 1, need = 100, floor = 0;
    while (xp >= floor + need) { floor += need; need += 50; level += 1; }
    return { level, title: R.titles[Math.min(Math.floor((level - 1) / 2), R.titles.length - 1)], into: xp - floor, need };
  }
  // Skin sets: earned for good by finishing all four phases of their scenario.
  const finished = (scenario) => [u.plan, ...Object.values(u.other_plans || {})].some((p) => p?.scenario === scenario && p.results?.length === X.phases.length && p.results.every(Boolean));
  const skins = () => X.skins.filter((k) => u.teacher || u.earned.includes(k.achievement) || finished(k.scenario)).map((k) => k.id);
  // Instructor mode: anything not finished counts as finished. The demo leaves out the course answers, so the games use their own.
  const unlocked = (shown) => { for (const id of Object.keys(items)) if (!shown[id]?.passed) shown[id] = { passed: true, stars: 0, hints: 0, code: null, skipped: true }; return shown; };
  const state = () => structuredClone({
    role: u.teacher ? 'instructor' : 'cadet', registered: true, callsign: u.callsign, section: u.section, opt_in: u.opt_in, xp: u.xp, credits: u.teacher ? 9999 : u.credits, rank: rank(u.xp), avatar: u.avatar, demo: true,
    progress: (u.teacher ? unlocked : (p) => p)(Object.fromEntries(Object.entries(u.progress).map(([k, p]) => [k, { passed: p.passed, stars: p.stars, hints: p.hints, code: p.code }]))),
    tiers: Object.fromEntries(keys.map((k) => [k, Object.fromEntries(built.map((n) => [n, tier(k, n)]))])),
    plan: u.plan ? { results: [], ...u.plan } : null, other_plans: Object.values(u.other_plans || {}).sort((a, b) => (a.scenario < b.scenario ? -1 : 1)), skins: skins(), hard: [...levels, ...phaseGames].filter((g) => u.progress[g]?.hard).sort(), open: built.filter((n) => u.teacher || lessonOpen(n)), owned: u.owned, earned: u.earned,
  });
  function row(id) {
    const { k, n } = items[id];
    return (u.progress[id] ??= { tier: n ? tier(k, n) : 1, passed: false, launches: 0, fails: 0, errors: 0, hints: 0, stars: 0, code: null });
  }
  function requireOpen(id) {
    if (u.teacher) return;
    const o = optional[id];
    if (o) { if (!keys.some((k) => blockDone(k, o.n)) || ![...tut, ...o.first].every(done)) fail(409, 'Finish the earlier step first.'); return; }
    const { k, n } = items[id], path = n ? [...tut, ...blocks[k + n].slice(0, blocks[k + n].indexOf(id))] : tut.slice(0, tut.indexOf(id));
    if ((n && !lessonOpen(n)) || !path.every(done)) fail(409, 'Finish the earlier step first.');
  }
  function award(id) {
    const p = u.progress[id], it = items[id], challenge = it && !it.game, games = Object.keys(items).filter((i) => items[i].game && !optional[i] && u.progress[i]);
    const all = keys.flatMap((k) => built.map((n) => [k, n]));
    const rules = {
      'first-light': tut.every(done),
      'clean-launch': challenge && it.n && p?.passed && p.fails === 0,
      debugger: challenge && p?.passed && p.errors > 0,
      persistent: challenge && it.n && p?.passed && p.fails >= 5,
      'own-wings': all.some(([k, n]) => blockDone(k, n) && blocks[k + n].every((i) => !u.progress[i].hints)),
      outfitter: Object.keys(u.owned).length > 0,
      ace: games.some((g) => u.progress[g].stars === 3),
      'joint-force': keys.every((k) => built.some((n) => blocks[k + n].some(done))),
      triad: built.some((n) => keys.every((k) => blockDone(k, n))),
      ...Object.fromEntries(Object.entries(BADGES).map(([b, n]) => [b, keys.some((k) => blockDone(k, n))])),
      'deployment-ready': levels.every(done),
      untouchable: levels.some((g) => u.progress[g]?.hard),
      'zero-defects': levels.every((g) => u.progress[g]?.hard),
      expert: levels.every((g) => u.progress[g]?.stars === 3),
      planner: plans.some(done),
      strategist: plans.some((p) => u.progress[p]?.stars === 3),
      'war-council': plans.every(done),
      'theater-set': firsts.some(done),
      'joint-theater': firsts.every(done),
      'first-move': seconds.some(done),
      'joint-initiative': seconds.every(done),
      decisive: thirds.some(done),
      'joint-decision': thirds.every(done),
      handover: fourths.some(done),
      'joint-handover': fourths.every(done),
      'operation-complete': u.plan?.results.length === X.phases.length && u.plan.results.every(Boolean),
      ...Object.fromEntries(X.skins.map((k) => [k.achievement, finished(k.scenario)])),
      constellation: games.reduce((t, g) => t + u.progress[g].stars, 0) >= 15,
      'fully-equipped': keys.some((k) => X.shop.every((i) => i.group !== k || i.id in u.owned)),
      campaign: keys.some((k) => built.every((n) => blockDone(k, n))),
    };
    const fresh = Object.keys(rules).filter((b) => rules[b] && !u.earned.includes(b));
    u.earned.push(...fresh);
    return fresh;
  }
  const pay = (g) => { u.xp += g.xp; u.credits += g.credits; };
  const isChallenge = (id) => items[id] && !items[id].game;

  // Save a result, and pay for any stars above the best so far.
  function scoreStars(item, stars) {
    const p = row(item), better = Math.max(0, stars - p.stars), gained = { xp: round(R.xp_game_star * better * R.tier_xp[p.tier]), credits: R.credits_game_star * better };
    p.launches += 1; p.stars = Math.max(p.stars, stars); p.passed ||= stars > 0; pay(gained); return gained;
  }

  // Record a phase result in the current plan. Even a failed phase counts, and the next one can start.
  function savePhase(n, domain, stars) {
    const p = u.plan, r = (p && (p.results ??= []));
    if (!p || [...p.order, X.planning.scenarios.find((s) => s.id === p.scenario).phase4][n - 1] !== domain || r.length < n - 1) return u.teacher || fail(409, 'Another part of your plan comes first.');
    r[n - 1] = Math.max(stars, r[n - 1] ?? 0);
  }

  // Make this the plan in use, and set the old one aside. Each scenario keeps one plan.
  function usePlan(p) {
    u.other_plans ??= {}; if (u.plan) u.other_plans[u.plan.scenario] = { results: [], ...u.plan };
    delete u.other_plans[p.scenario]; u.plan = p;
  }

  const calls = {
    me: state,
    content: () => X,
    sections: () => [R.section],
    'demo/start': ({ finished, teacher = !!finished }) => {
      u = { callsign: finished ? 'Vesper' : 'Viper', section: R.section, opt_in: true, xp: 0, credits: 0, avatar: {}, progress: {}, owned: {}, earned: [], teacher };
      if (finished) {
        for (const item of tut) calls.attempt({ item, kind: 'launch', passed: true, code: '' });
        for (const n of built) for (const k of keys) for (const item of blocks[k + n]) items[item].game ? calls.game({ item, stars: 3 }) : calls.attempt({ item, kind: 'launch', passed: true, code: '' });
        award();
        // An empty string would replace each challenge's starter code.
        for (const p of Object.values(u.progress)) p.code = null;
      }
      return state();
    },
    profile: ({ callsign, section, opt_in }) => {
      if (!/^[A-Za-z0-9][A-Za-z0-9 _-]*[A-Za-z0-9]$/.test(callsign) || callsign.length > 16 || section !== R.section) fail(422, 'Check what you entered, then try again.');
      Object.assign(u, { callsign, section, opt_in: !!opt_in }); return state();
    },
    attempt: ({ item, kind, passed, error, code }) => {
      if (!isChallenge(item)) fail(404, 'Unknown challenge.');
      requireOpen(item);
      const p = row(item), launch = kind === 'launch', win = launch && !!passed, gained = { xp: 0, credits: 0 };
      if (!p.passed) {
        const first = p.fails === 0;
        Object.assign(p, { launches: p.launches + launch, fails: p.fails + (launch && !win), errors: p.errors + !!error, passed: win, code });
        if (win) {
          gained.xp = round(R.xp_challenge * R.tier_xp[p.tier]);
          gained.credits = R.credits_challenge + (first ? R.credits_first_try : 0) + (p.hints === 0 ? R.credits_no_hints : 0);
          pay(gained);
        }
      }
      return { gained, achievements: win ? award(item) : [], state: state() };
    },
    hint: ({ item }) => {
      if (!isChallenge(item)) fail(404, 'Unknown challenge.');
      requireOpen(item);
      const p = row(item); if (!p.passed && p.hints < items[item].c.hints.length) p.hints += 1;
      return state();
    },
    game: ({ item, stars, hard }) => {
      if (!items[item]?.game || items[item].plan) fail(404, 'Unknown minigame.');
      requireOpen(item);
      if (phaseOf[item]) savePhase(...phaseOf[item], stars);
      const gained = scoreStars(item, stars); if (hard && items[item].level && stars > 0) u.progress[item].hard = true;
      return { gained, achievements: award(item), state: state() };
    },
    plan: ({ scenario, order, response, risks, stars }) => {
      if (!plans.includes(scenario)) fail(404, 'Unknown scenario.');
      if (new Set(order).size < 3) fail(422, 'Each domain leads one phase.');
      requireOpen(scenario);
      const gained = scoreStars(scenario, stars), had = award(); usePlan({ scenario, order, response, risks, results: [] });
      return { gained, achievements: [...had, ...award(scenario)], state: state() };
    },
    'plan/switch': ({ item }) => { if (!u.other_plans?.[item]) fail(409, 'Finish a plan for that scenario first.'); usePlan(u.other_plans[item]); return { state: state() }; },
    buy: ({ item }) => {
      const i = X.shop.find((s) => s.id === item);
      if (!i) fail(404, 'Unknown item.');
      if (!i.price) fail(409, 'You earn this one by playing.');
      if (item in u.owned) fail(409, 'You already own this.');
      if (!u.teacher && i.needs && !done(i.needs)) fail(409, 'Finish the matching challenge to unlock this.');
      if (!u.teacher && u.credits < i.price) fail(409, 'You need more credits for this.');
      if (!u.teacher) u.credits -= i.price; u.owned[item] = true;
      return { achievements: award(), state: state() };
    },
    equip: ({ item }) => { if (item in u.owned) u.owned[item] = !u.owned[item]; return { state: state() }; },
    avatar: (a) => {
      a = { body: 'male', livery: '', base: '', ...a }; if (!['male', 'female'].includes(a.body)) fail(422, 'Check what you entered, then try again.'); const sets = skins(); if (![a.livery, a.base].every((q) => !q || sets.includes(q))) fail(409, 'Finish that scenario to unlock its skins.');
      for (const [part, free] of [['visor', 'visor-smoke'], ['suit', 'suit-sage']]) if (a[part] !== free && !X.skins.some((k) => k.suit === a[part] && sets.includes(k.id)) && !X.shop.some((i) => i.id === a[part] && !i.price && (u.teacher || done(i.needs))) && !(a[part].startsWith(part + '-') && a[part] in u.owned)) fail(409, 'Unlock that item first.');
      if (a.mission && !u.teacher && !done(blocks[a.mission + built[0]][0])) fail(409, "Pass that mission's first challenge to earn its patch.");
      u.avatar = a; return { state: state() };
    },
    leaderboard: () => {
      const me = u.opt_in && !u.teacher ? [{ callsign: u.callsign, section: u.section, xp: u.xp, badges: u.earned.length, rank: rank(u.xp), me: true }] : [];
      return { section: me, all: me, all_place: me.length || null, standings: [] };
    },
    logout: () => { u = null; return { ok: true }; },
  };
  return (path, body = {}) => {
    if (!calls[path]) fail(404, 'Not part of the demo.');
    if (!u && !['content', 'demo/start'].includes(path)) fail(401, '');
    const before = structuredClone(u);
    try { const out = calls[path](structuredClone(body)); save.write(u); return out; } catch (e) { u = before; throw e; }
  };
}

const KEY = 'falconcode-demo';
// Progress saved under the old lesson numbers.
const moved = (u) => { if (u?.progress) u.progress = Object.fromEntries(Object.entries(u.progress).map(([id, p]) => [renumber(id), p])); return u; };
const browser = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  write(u) {
    try {
      if (u) return localStorage.setItem(KEY, JSON.stringify(u));
      for (const k of Object.keys(localStorage)) if (k === KEY || k.startsWith('draft:')) localStorage.removeItem(k);
    } catch { /* storage is full or blocked: the demo still works until the page closes */ }
  },
};
let ready;
export async function call(path, body) {
  ready ??= fetch(new URL('../data/content.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((X) => makeApi(X, browser));
  let run;
  try { run = await ready; } catch { ready = null; fail(0, "The demo couldn't load. Check your connection, then try again."); }
  return run(path, body);
}
