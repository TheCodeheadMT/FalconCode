import { h, api, toast, sound } from './ui.js';
import { Stage } from './stage.js';
import { python } from './python.js';
import * as games from './games.js';

const app = document.getElementById('app');
const stage = new Stage(document.getElementById('view'));
let S = null, X = null, leave = null;
const store = { get: (k) => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
const passed = (id) => !!S.progress[id]?.passed;
const mission = () => (X?.missions[store.get('mission')] ? store.get('mission') : 'air');
const stepsOf = (k) => [...X.missions[k].challenges, X.missions[k].game];
const nextOf = (k) => stepsOf(k).find((c) => !passed(c.id));
const linkTo = (s) => (s.kind ? '#/game/' : '#/code/') + s.id;
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
const theme = (m) => { document.body.dataset.mission = m; };
const narrow = () => innerWidth <= 760;
const dockShift = () => (narrow() ? 0 : Math.min(0.5, 480 / innerWidth));

function outfit(preview) {
  const on = new Set(Object.entries(S?.owned || {}).filter(([, v]) => v).map(([k]) => k));
  if (preview) on.add(preview);
  stage.outfit(on, S?.avatar?.helmet ? S.avatar : null);
}
function apply(res) {
  if (res.state) S = res.state;
  outfit();
  for (const id of res.achievements || []) toast('Achievement: ' + X.achievements[id].name, X.achievements[id].text);
}
const act = async (fn) => { try { return await fn(); } catch (e) { if (e.status === 401) return start(); toast('That didn\'t work', e.message); } };

function topbar(tab) {
  const r = S.rank, tabs = [['#/', 'Missions', 'home'], ['#/hangar', 'Upgrades', 'hangar'], ['#/avatar', 'Avatar', 'avatar'], ['#/board', 'Leaderboard', 'board']];
  return h('header', { class: 'top' }, h('span', { class: 'brand' }, 'FalconCode'),
    h('nav', { 'aria-label': 'Main' }, passed('tut-3') && tabs.map(([href, t, k]) => h('a', { href, 'aria-current': k === tab && 'page' }, t))),
    h('div', { class: 'credits' }, S.credits, ' ', h('small', {}, 'credits')),
    h('div', { class: 'rank' }, h('span', {}, h('b', {}, S.callsign), ' ', h('span', { class: 'muted' }, `Level ${r.level} ${r.title}`)),
      h('div', { class: 'bar', role: 'img', 'aria-label': `${r.into} of ${r.need} XP to the next level`, title: `${r.into} of ${r.need} XP to the next level` }, h('i', { style: `width:${(100 * r.into) / r.need}%` }))));
}
function show(...kids) { leave?.(); leave = null; app.replaceChildren(...kids); scrollTo(0, 0); }

// ---------- sign in ----------
function signIn(message) {
  theme('air'); stage.place(null); stage.show('air', false, narrow() ? 0 : Math.min(0.5, 460 / innerWidth));
  const err = h('p', { class: 'error', role: 'alert' }, message);
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault(); const f = new FormData(form), b = form.querySelector('button'); b.disabled = true; err.textContent = '';
    try { const r = await api('login', { email: f.get('email'), code: f.get('code') }); if (r.role === 'instructor') location.href = '/instructor'; else await start(); }
    catch (x) { err.textContent = x.message; b.disabled = false; }
  } },
    h('label', { class: 'field' }, 'Email', h('input', { name: 'email', type: 'email', autocomplete: 'username', required: true })),
    h('label', { class: 'field' }, 'Access code', h('input', { name: 'code', autocomplete: 'off', required: true, spellcheck: 'false' }), h('small', {}, 'Your instructor gave you this code.')),
    err, h('button', { class: 'btn primary' }, 'Sign in'));
  show(h('main', { class: 'dock auth' }, h('h1', {}, 'FalconCode'), h('p', {}, 'Learn Python. Build a jet, a satellite network and an AI cyber toolkit as you go.'), form));
}

async function profile(first) {
  const sections = await api('sections'), err = h('p', { class: 'error', role: 'alert' });
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault(); const f = new FormData(form); err.textContent = '';
    try { S = await api('profile', { callsign: f.get('callsign').trim(), section: f.get('section'), opt_in: f.has('opt') }); first ? await start() : (toast('Profile saved'), go('#/avatar')); }
    catch (x) { err.textContent = x.status === 422 ? 'Use 2 to 16 letters, numbers, spaces, hyphens or underscores.' : x.message; }
  } },
    h('label', { class: 'field' }, 'Callsign', h('input', { name: 'callsign', maxlength: 16, required: true, autocomplete: 'off', value: S.callsign || '' }), h('small', {}, 'Other players see this name. Leave out your real name.')),
    h('label', { class: 'field' }, 'Section', h('select', { name: 'section', required: true }, h('option', { value: '' }, 'Choose your section'), sections.map((s) => h('option', { value: s, selected: s === S.section }, s)))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'opt', checked: S.opt_in }), h('span', {}, 'Show me on the leaderboard', h('br'), h('small', { class: 'muted' }, 'Shows your callsign, section, level and XP. You can change this later.'))),
    err, h('div', { class: 'row-btns' }, h('button', { class: 'btn primary' }, first ? 'Report for duty' : 'Save'), !first && h('a', { class: 'btn', href: '#/avatar' }, 'Cancel')));
  show(h('main', { class: 'dock auth' }, h('h2', { style: 'font-size:44px' }, first ? 'Choose your callsign' : 'Edit your profile'),
    h('p', { class: 'muted' }, 'Your instructors can see your progress and the errors you hit, so they can plan class time. This is not graded.'), form));
}

// ---------- missions ----------
function home() {
  const k = mission(), m = X.missions[k], next = nextOf(k), steps = stepsOf(k), tier = S.tiers[k];
  theme(k); stage.place(null); stage.show(k, false, dockShift());
  const all = Object.keys(X.missions).every((q) => !nextOf(q));
  const help = { 1: 'Guided: each challenge starts with partly written code.', 2: 'Second mission: less starter code, 25% more XP.', 3: 'Third mission: a blank file, 50% more XP.' }[tier];
  const parts = X.shop.filter((i) => i.group === k), have = parts.filter((i) => S.owned[i.id] !== undefined).length;
  show(topbar('home'), h('main', { class: 'dock' },
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Mission' }, Object.entries(X.missions).map(([q, v]) => h('button', { 'aria-pressed': String(q === k), onclick: () => { store.set('mission', q); home(); app.querySelector('.seg [aria-pressed=true]').focus(); } }, v.name))),
    h('div', { class: 'group' }, h('h1', {}, m.op), h('p', {}, m.pitch)),
    h('div', { class: 'group' }, h('ol', { class: 'track', 'aria-label': 'Course lessons' }, X.lessons.map((l, i) => h('li', { class: (l.n === 11 ? 'on ' : '') + (i && X.lessons[i - 1].stage !== l.stage ? 'gap' : ''), title: `Lesson ${l.n}: ${l.title}${l.n === 11 ? '' : ' (not in this sample)'}` }, l.n))),
      h('h2', { style: 'font-size:24px' }, 'Lesson 11: Intro to Python'), h('p', { class: 'muted' }, help)),
    h('ol', { class: 'steps' }, steps.map((s, i) => {
      const ok = passed(s.id), open = ok || s === next, stars = S.progress[s.id]?.stars;
      const inner = [h('span', { class: 'n' }, i + 1), h('span', {}, s.kind ? `Minigame: ${s.title}` : s.title),
        s.kind && ok ? h('span', { class: 'stars', 'aria-label': `${stars} of 3 stars` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)) : h('small', {}, ok ? 'Done' : open ? 'Next' : 'Locked')];
      return h('li', { class: ok ? 'done' : open ? 'now' : '' }, open ? h('a', { href: linkTo(s) }, inner) : h('span', { class: 'row' }, inner));
    })),
    next ? h('a', { class: 'btn primary', href: linkTo(next) }, `Start ${next.title}`)
      : h('div', { class: 'group' }, h('p', {}, all ? 'You finished every mission in this sample.' : 'Mission lesson complete. Take what you know to another mission.'), h('a', { class: 'btn primary', href: '#/hangar' }, 'Spend your credits')),
    h('p', { class: 'muted' }, `${have} of ${parts.length} upgrades installed. Switch missions any time. Your progress is saved.`)));
}

// ---------- coding ----------
function makeEditor(value, onRun) {
  const ed = window.CodeMirror(document.createElement('div'), { value, mode: 'python', lineNumbers: true, indentUnit: 4, matchBrackets: true, autoCloseBrackets: true, lineWrapping: true, viewportMargin: Infinity,
    extraKeys: { 'Ctrl-Enter': onRun, 'Cmd-Enter': onRun, Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    ')), 'Shift-Tab': (c) => c.indentSelection('subtract'), Esc: (c) => c.getInputField().blur() } });
  ed.getInputField().setAttribute('aria-label', 'Python code. Press Escape, then Tab, to leave the editor.');
  return ed;
}

function code(id) {
  const tut = X.tutorial.find((c) => c.id === id), k = tut ? 'air' : Object.keys(X.missions).find((q) => X.missions[q].challenges.some((c) => c.id === id));
  if (!k) return go('#/');
  const list = tut ? X.tutorial : X.missions[k].challenges, ch = list.find((c) => c.id === id), at = list.indexOf(ch);
  if (!passed(id) && at && !passed(list[at - 1].id)) return go('#/');
  if (!tut) store.set('mission', k);
  theme(k);
  const tier = tut ? 1 : S.tiers[k], starter = tier === 1 ? ch.starter.guided : tier === 2 ? ch.starter.light : '# Your code\n';
  const key = `draft:${S.callsign}:${id}`, ed = makeEditor(store.get(key) ?? S.progress[id]?.code ?? starter, () => go2('run'));
  ed.on('change', () => { store.set(key, ed.getValue()); ed.eachLine((l) => ed.removeLineClass(l, 'background', 'bad-line')); });
  const sample = ch.tests[0].inputs, inputs = h('input', { value: sample.join(', '), 'aria-label': 'Values typed into input(), separated by commas', autocomplete: 'off' });
  const out = h('div', { class: 'out', 'aria-live': 'polite' }), mem = h('div', { class: 'mem' }), slot = h('div', { class: 'slot' });
  const run = h('button', { class: 'btn', onclick: () => go2('run'), title: 'Ctrl+Enter' }, 'Run'), launch = h('button', { class: 'btn primary', onclick: () => go2('launch') }, 'Launch');
  const say = (...kids) => out.replaceChildren(...kids.filter(Boolean));
  const memory = (rows) => mem.replaceChildren(h('h2', {}, 'Memory'), rows?.length
    ? h('table', {}, h('tr', {}, ['Name', 'Type', 'Value'].map((t) => h('th', { scope: 'col' }, t))), rows.map((r) => h('tr', {}, h('td', {}, r.name), h('td', {}, r.type), h('td', {}, r.value))))
    : h('p', { class: 'muted' }, 'Run your code to see what each variable holds when it finishes.'));
  const idle = () => say(h('h2', {}, 'Output'), h('p', { class: 'muted' }, 'Run tries your code. Launch checks it against the mission.'));
  let busy = false;
  async function go2(kind) {
    if (busy) return; busy = true; run.disabled = launch.disabled = true;
    say(h('p', { class: 'muted' }, kind === 'run' ? 'Running…' : 'Checking…'));
    try {
      const src = ed.getValue();
      const r = kind === 'run' ? await python.run(src, inputs.value.trim() ? inputs.value.split(',').map((v) => v.trim()) : []) : await python.grade(src, ch);
      memory(r.memory);
      const e = r.error;
      if (e?.line) { const n = e.line - 1; if (ed.getLineHandle(n)) ed.addLineClass(n, 'background', 'bad-line'); }
      const coach = r.tag && (kind === 'launch' || e) && X.coach[r.tag];
      say(h('h2', {}, 'Output'), h('pre', {}, r.screen || (e ? '' : 'Nothing was printed.')),
        e && h('pre', { class: 'error' }, `${e.type}${e.line ? ` on line ${e.line}` : ''}: ${e.msg}`),
        coach && h('div', { class: 'coach' }, h('strong', {}, coach.title), h('span', {}, r.coach || coach.coach)),
        kind === 'launch' && h('ul', { class: 'checks' }, r.checks.map((c) => h('li', { class: c.ok ? '' : 'no' }, h('b', {}, c.ok ? 'Pass' : 'Not yet'), h('span', {}, c.label, !c.ok && c.why && !e && h('small', {}, c.why))))));
      const was = passed(id);
      const res = await api('attempt', { item: id, kind, passed: !!r.passed, tag: r.tag, error: e && `${e.type}: ${e.msg}`.slice(0, 300), line: e?.line, code: src.slice(0, 8000) });
      if (kind === 'launch' && r.passed) { S = res.state; debrief(ch, res, was); } else S = res.state;
    } catch (x) { if (x.status === 401) return start(); say(h('p', { class: 'error' }, x.message)); }
    busy = false; run.disabled = launch.disabled = false;
  }
  const hints = h('div', { class: 'group' });
  const drawHints = () => {
    const used = S.progress[id]?.hints || 0;
    hints.replaceChildren(...ch.hints.slice(0, used).map((t) => h('pre', { class: 'hint' }, t)),
      ...(used < ch.hints.length ? [h('button', { class: 'link', style: 'justify-self:start', onclick: () => act(async () => { S = await api('hint', { item: id }); drawHints(); }) }, used ? 'Show another hint' : passed(id) ? 'Show a hint' : 'Show a hint (skips the 10-credit bonus)')] : []));
    if (passed(id) && !used) hints.replaceChildren();
  };
  drawHints(); memory(); idle();
  show(topbar(tut ? '' : 'home'), h('main', { class: 'work' },
    h('section', { class: 'brief' }, h('p', { class: 'muted' }, tut ? `Tutorial, step ${at + 1} of ${list.length}` : `${X.missions[k].op}, challenge ${at + 1} of ${list.length}`), h('h1', {}, ch.title), h('p', {}, ch.story), h('p', {}, ch.teach),
      h('pre', { class: 'example' }, ch.example), h('div', { class: 'task' }, h('h2', {}, 'Your task'), h('p', {}, ch.task)), hints),
    h('section', { class: 'code' }, h('div', { class: 'edit' }, ed.getWrapperElement()),
      h('div', { class: 'runbar' }, h('label', { class: 'inputs' }, sample.length > 0 && ['Inputs', inputs]), h('button', { class: 'btn', onclick: () => { ed.setValue(starter); idle(); } }, 'Reset code'), run, launch), out),
    h('aside', { class: 'side' }, slot, mem)));
  const fit = () => stage.place(slot);
  fit(); stage.show(k, false, 0); addEventListener('resize', fit); setTimeout(() => { ed.refresh(); fit(); if (!narrow()) ed.focus(); }, 60);
  const unwatch = python.watch((s) => { if (s === 'failed') say(h('p', { class: 'error' }, "Python couldn't start. Reload the page to try again.")); });
  leave = () => { removeEventListener('resize', fit); unwatch(); };
}

function debrief(ch, res, again) {
  const tut = ch.id.startsWith('tut'), k = tut ? 'air' : mission(), list = tut ? X.tutorial : stepsOf(k), next = list[list.indexOf(list.find((c) => c.id === ch.id)) + 1];
  leave?.(); leave = null; stage.place(null); stage.show(k, false, 0); stage.celebrate(); sound.play('win');
  const unlocked = !again && X.shop.find((i) => i.needs === ch.id), last = tut && !next;
  app.replaceChildren(h('div', { class: 'debrief', role: 'dialog', 'aria-label': 'Challenge complete' }, h('div', {},
    h('h1', {}, last ? 'Base online' : ch.kind ? `${ch.title} complete` : ch.title),
    ch.kind && h('p', { class: 'stars', style: 'font-size:34px;line-height:1', 'aria-label': `${res.stars} of 3 stars` }, '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars)),
    res.gained.xp || res.gained.credits ? h('p', { class: 'gains' }, h('span', {}, `+${res.gained.xp} XP`), h('span', {}, `+${res.gained.credits} credits`)) : h('p', { class: 'muted' }, 'You already earned the rewards for this one.'),
    unlocked && h('p', {}, `Upgrade available: ${unlocked.name}, ${unlocked.price} credits.`),
    last && h('p', {}, 'Every mission is open. Start with the one you like, and switch whenever you want.'),
    h('div', { class: 'row-btns' }, h('a', { class: 'btn primary', href: next ? linkTo(next) : '#/' }, last ? 'Choose a mission' : next ? `Next: ${next.title}` : 'Back to missions'),
      unlocked && S.credits >= unlocked.price && h('a', { class: 'btn', href: '#/hangar' }, 'Install it now'), ch.kind && h('button', { class: 'btn', onclick: () => play(ch.id) }, 'Play again')))));
  app.querySelector('.btn.primary').focus(); apply(res);
}

// ---------- minigames ----------
function play(id) {
  const k = Object.keys(X.missions).find((q) => X.missions[q].game.id === id);
  if (!k) return go('#/');
  const g = X.missions[k].game;
  if (!passed(id) && nextOf(k)?.id !== id) return go('#/');
  store.set('mission', k); theme(k); stage.place(null); stage.show(k, false, 0);
  const perkItem = X.shop.find((i) => i.group === k && i.perk), perk = !!S.owned[perkItem.id];
  const relaxed = h('input', { type: 'checkbox', checked: store.get('relaxed') === '1', onchange: (e) => store.set('relaxed', e.target.checked ? '1' : '0') });
  const begin = () => {
    const stat = h('div', { class: 'stat' }), stat2 = h('div', { class: 'stat' });
    const editor = g.kind === 'burn' && makeEditor('# Write your formula here\nspeed = 1.0\n', () => {});
    const box = games[g.kind]({ relaxed: relaxed.checked, perk, editor, stat: (a, b, c, d) => { stat.replaceChildren(a + ' ', h('small', {}, b)); stat2.replaceChildren(c + ' ', h('small', {}, d)); },
      done: async (r) => {
        const save = async () => {
          try { const res = await api('game', { item: id, stars: r.stars, misses: r.misses.slice(0, 60) }); r.stars ? debrief(g, { ...res, stars: r.stars }) : (apply(res), lost()); }
          catch (e) { show(topbar('home'), h('div', { class: 'game' }, h('div', { class: 'intro' }, h('h1', {}, 'Result not saved'), h('p', {}, e.message), h('button', { class: 'btn primary', onclick: save }, 'Save again')))); }
        };
        await save();
      } });
    show(h('div', { class: 'game' }, h('header', {}, h('h1', {}, g.title), stat, stat2, h('a', { class: 'btn small', href: '#/' }, 'Leave game')), box.el));
    editor && editor.refresh();
    leave = box.stop;
  };
  const lost = () => show(topbar('home'), h('div', { class: 'game' }, h('div', { class: 'intro' }, h('h1', {}, 'Not this time'), h('p', {}, 'Try again when you are ready. Relaxed pace gives you about twice as long, for the same rewards.'), g.kind !== 'burn' && h('label', { class: 'check' }, relaxed, 'Relaxed pace'), h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Try again'), h('a', { class: 'btn', href: '#/' }, 'Back to missions')))));
  show(topbar('home'), h('div', { class: 'game' }, h('main', { class: 'intro' }, h('p', { class: 'muted' }, 'Lesson 11 minigame'), h('h1', {}, g.title), h('p', {}, g.blurb),
    h('p', { class: 'muted' }, perk ? `${perkItem.name} installed: ${perkItem.perk.toLowerCase()}` : `Install the ${perkItem.name.toLowerCase()} for an edge here: ${perkItem.perk.toLowerCase()}`),
    g.kind !== 'burn' && h('label', { class: 'check' }, relaxed, h('span', {}, 'Relaxed pace', h('br'), h('small', { class: 'muted' }, 'About twice the time, same rewards.'))),
    h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Start'), h('a', { class: 'btn', href: '#/' }, 'Back')))));
}

// ---------- upgrades and avatar ----------
function hangar() {
  const k = mission(), all = [...X.tutorial, ...Object.values(X.missions).flatMap((m) => [...m.challenges, m.game])];
  theme(k); stage.place(null); stage.show(k, false, dockShift());
  const redraw = (id) => { hangar(); app.querySelector(`[data-id="${id}"] button`)?.focus(); };
  show(topbar('hangar'), h('main', { class: 'dock' },
    h('div', { class: 'seg', role: 'group', 'aria-label': 'System' }, Object.entries(X.missions).map(([q, v]) => h('button', { 'aria-pressed': String(q === k), onclick: () => { store.set('mission', q); outfit(); hangar(); app.querySelector('.seg [aria-pressed=true]').focus(); } }, v.name))),
    h('div', { class: 'group' }, h('h1', {}, X.missions[k].system.split(',')[0].replace('The ', '')), h('p', { class: 'muted' }, 'Point at an upgrade to preview it.')),
    h('ul', { class: 'items', onmouseleave: () => outfit() }, X.shop.filter((i) => i.group === k).map((i) => {
      const own = S.owned[i.id], open = passed(i.needs), short = i.price - S.credits;
      const btn = own !== undefined ? h('button', { class: 'btn small', 'aria-pressed': String(own), onclick: () => act(async () => { apply(await api('equip', { item: i.id })); redraw(i.id); }) }, own ? 'Remove' : 'Refit')
        : h('button', { class: 'btn small' + (open && short <= 0 ? ' primary' : ''), disabled: !open || short > 0, onclick: () => act(async () => { apply(await api('buy', { item: i.id })); sound.play('buy'); stage.celebrate(); redraw(i.id); }) }, `Install, ${i.price}`);
      return h('li', { 'data-id': i.id, onmouseenter: () => outfit(i.id), onfocusin: () => outfit(i.id) }, h('div', {}, h('h3', {}, i.name), h('p', {}, i.text), i.perk && h('p', { class: 'perk' }, i.perk),
        own === undefined && (!open ? h('p', {}, `Finish ${all.find((c) => c.id === i.needs).title} to unlock.`) : short > 0 && h('p', {}, `You need ${short} more credits.`))), btn);
    }))));
}

function avatar() {
  theme(mission()); stage.place(null); stage.show('avatar', false, dockShift());
  const L = { helmet: '#e7ebef', stripe: '#ff8a3d', skin: '#b98262', visor: 'visor-smoke', suit: 'suit-sage', ...S.avatar };
  const save = (part, value) => act(async () => { apply(await api('avatar', { ...L, [part]: value })); avatar(); app.querySelector(`[data-part="${part}"] [aria-pressed=true]`)?.focus(); });
  const swatch = (title, part, colors) => h('div', { class: 'group', 'data-part': part }, h('h2', {}, title), h('div', { class: 'swatches' }, colors.map(([c, n]) => h('button', { style: `background:${c}`, 'aria-label': n, title: n, 'aria-pressed': String(L[part] === c), onclick: () => save(part, c) }))));
  const gear = (title, part, free) => h('div', { class: 'group', 'data-part': part }, h('h2', {}, title), h('div', { class: 'row-btns' }, [free, ...X.shop.filter((i) => i.id.startsWith(part + '-'))].map((i) => {
    const own = !i.price || S.owned[i.id] !== undefined;
    return h('button', { class: 'btn small', 'aria-pressed': String(L[part] === i.id), style: L[part] === i.id ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)' : '', disabled: !own && S.credits < i.price,
      onclick: () => act(async () => { if (!own) { apply(await api('buy', { item: i.id })); sound.play('buy'); } await save(part, i.id); }) }, own ? i.name : `${i.name}, ${i.price}`);
  })));
  const toggle = (label, note, on, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => set(e.target.checked) }), h('span', {}, label, note && [h('br'), h('small', { class: 'muted' }, note)]));
  show(topbar('avatar'), h('main', { class: 'dock' }, h('div', { class: 'group' }, h('h1', {}, S.callsign), h('p', { class: 'muted' }, `Section ${S.section}. ${S.opt_in ? 'On' : 'Not on'} the leaderboard.`)),
    swatch('Helmet', 'helmet', [['#e7ebef', 'White'], ['#2b3036', 'Black'], ['#5f6b4f', 'Olive'], ['#24406e', 'Navy'], ['#a33b2e', 'Red'], ['#c79a2f', 'Gold']]),
    swatch('Stripe', 'stripe', [['#ff8a3d', 'Orange'], ['#4be3a0', 'Green'], ['#6f9bff', 'Blue'], ['#f4f6f8', 'White'], ['#e0405a', 'Crimson'], ['#a06bff', 'Violet']]),
    swatch('Skin tone', 'skin', [['#f1cfb4', 'Tone 1'], ['#dba67f', 'Tone 2'], ['#b98262', 'Tone 3'], ['#8f5d40', 'Tone 4'], ['#643f2b', 'Tone 5'], ['#3f281d', 'Tone 6']]),
    gear('Visor', 'visor', { id: 'visor-smoke', name: 'Smoke visor' }), gear('Flight suit', 'suit', { id: 'suit-sage', name: 'Sage suit' }),
    h('div', { class: 'group' }, h('h2', {}, 'Settings'), toggle('Sound effects', '', sound.on, (v) => { store.set('sound', v ? 'on' : 'off'); sound.play('tap'); }),
      toggle('Simpler graphics', 'Use this if the game feels slow. The page reloads.', store.get('quality') === 'low', (v) => { store.set('quality', v ? 'low' : 'high'); location.reload(); }),
      h('div', { class: 'row-btns' }, h('a', { class: 'btn small', href: '#/profile' }, 'Edit profile'), h('button', { class: 'btn small', onclick: () => act(async () => { await api('logout', {}); S = null; location.hash = ''; signIn(); }) }, 'Sign out')))));
}

async function board() {
  theme(mission());
  const b = await api('leaderboard'); stage.place(null); stage.show(mission(), false, 0);
  let scope = 'section';
  const list = h('div', {}), draw = () => {
    const rows = b[scope];
    list.replaceChildren(rows.length ? h('table', { class: 'table' }, h('tr', {}, h('th', { scope: 'col' }, 'Place'), h('th', { scope: 'col' }, 'Callsign'), scope === 'all' && h('th', { scope: 'col' }, 'Section'), h('th', { scope: 'col' }, 'Level'), h('th', { scope: 'col', class: 'num' }, 'XP')),
      rows.map((p, i) => h('tr', { class: p.me ? 'me' : '' }, h('td', {}, scope === 'all' && p.me ? b.all_place : i + 1), h('td', {}, p.callsign), scope === 'all' && h('td', {}, p.section), h('td', {}, `${p.rank.level} ${p.rank.title}`), h('td', { class: 'num' }, p.xp.toLocaleString())))) : h('p', { class: 'muted' }, 'Nobody in your section has joined the leaderboard yet.'));
  };
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Leaderboard scope' }, [['section', `Section ${S.section}`], ['all', 'All sections']].map(([k, t]) => h('button', { 'aria-pressed': String(k === scope), onclick: (e) => { scope = k; [...seg.children].forEach((c) => c.setAttribute('aria-pressed', String(c === e.target))); draw(); } }, t)));
  draw();
  show(topbar('board'), h('div', { class: 'page' }, h('main', { class: 'board' }, h('h1', {}, 'Leaderboard'), !S.opt_in && h('p', {}, 'You are not on the leaderboard. ', h('a', { href: '#/profile', style: 'color:inherit' }, 'Edit your profile'), ' to join.'),
    h('div', { class: 'cols' }, h('div', { class: 'group' }, seg, list),
      h('div', { class: 'group', style: 'gap:30px' }, b.standings.length > 0 && h('div', { class: 'group' }, h('h2', {}, 'Section average XP'), h('table', { class: 'table' }, b.standings.map((s) => h('tr', { class: s.section === S.section ? 'me' : '' }, h('td', {}, s.section), h('td', { class: 'num' }, s.avg_xp.toLocaleString()))))),
        h('div', { class: 'group' }, h('h2', {}, `Achievements: ${S.earned.length} of ${Object.keys(X.achievements).length}`), h('ul', { class: 'ach' }, Object.entries(X.achievements).map(([k, a]) => h('li', { class: S.earned.includes(k) ? 'got' : '' }, h('strong', {}, a.name, S.earned.includes(k) && ' (earned)'), a.text)))))))));
}

// ---------- routing ----------
function route() {
  if (!S?.registered) return;
  const [, page, id] = location.hash.split('/'), tut = X.tutorial.find((c) => !passed(c.id));
  outfit();
  if (tut && page !== 'code' && page !== 'profile') return go('#/code/' + tut.id);
  ({ code: () => code(id), game: () => play(id), hangar, avatar, board: () => act(board), profile: () => act(() => { stage.place(null); stage.show('avatar', false, dockShift()); return profile(false); }) }[page] || home)();
}
async function start() {
  try { S = await api('me'); } catch (e) { S = null; return signIn(e.status === 401 ? '' : e.message); }
  if (S.role === 'instructor') { location.href = '/instructor'; return; }
  X ??= await api('content');
  if (!S.registered) { theme('air'); stage.place(null); stage.show('avatar', false, narrow() ? 0 : Math.min(0.5, 460 / innerWidth)); return profile(true); }
  python.start(); route();
}
addEventListener('hashchange', route);
window.falcon = { stage };
start();
