import { h, api, DEMO, modeButton, toast, sound } from './ui.js';
import { Stage } from './stage.js';
import { paintOf } from './aircraft.js';
import { drawEmblem } from './skins.js';
import { moveDrafts } from './renumber.js';
import { python } from './python.js';
import * as arcade from './games.js';
import * as rounds from './rounds.js';
import * as dataGames from './data-games.js';
import { operators } from './operators.js';
import { trainingPage, trainingLevel } from './training.js';
import { planningPage, planningTable } from './planning.js';
import { leads } from './planner.js';
import { phaseLevel } from './phase.js';
import { accessMap } from './accessmap.js';
import { MISSION_PATCHES, UNITS, drawMission, drawUnit, fontReady } from './patches.js';

const games = { ...arcade, ...rounds, ...dataGames };
const app = document.getElementById('app');
const stage = new Stage(document.getElementById('view'));
stage.daylight(window.falconTheme.mode === 'light'); addEventListener('themechange', (e) => stage.daylight(e.detail === 'light'));
let S = null, X = null, leave = null;
moveDrafts(localStorage);
const store = { get: (k) => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
const passed = (id) => !!S.progress[id]?.passed;
// Instructors have everything open. Skipped marks what they haven't finished themselves.
const teacher = () => S?.role === 'instructor';
const skipped = (id) => !!S.progress[id]?.skipped;
const mission = () => (X?.missions[store.get('mission')] ? store.get('mission') : 'air');
const blocksOf = (k) => X.missions[k].blocks;
const stepsOf = (b) => [...b.challenges, b.game].filter(Boolean);       // Lesson 1 has no minigame
const nextIn = (b) => stepsOf(b).find((c) => !passed(c.id));
const isOpen = (b) => S.open.includes(b.n);
// The first unfinished step in a mission's open lessons.
const nextOf = (k) => blocksOf(k).filter(isOpen).map(nextIn).find(Boolean);
// Find the mission and lesson that hold a challenge or minigame.
const locate = (id) => { for (const k of Object.keys(X.missions)) for (const b of blocksOf(k)) if (stepsOf(b).some((s) => s.id === id)) return { k, b }; return {}; };
const viewing = {};                                    // the lesson picked on the Missions screen, per mission
const blockFor = (k) => (viewing[k] === X.first.n ? X.first : null) || blocksOf(k).find((b) => b.n === viewing[k] && isOpen(b)) || blocksOf(k).find((b) => isOpen(b) && nextIn(b)) || blocksOf(k).at(teacher() ? 0 : -1);
const linkTo = (s) => (s.kind ? '#/game/' : '#/code/') + s.id;
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
const theme = (m) => { document.body.dataset.mission = m; };
const narrow = () => innerWidth <= 760;
const missionDone = (k) => blocksOf(k).every((b) => !nextIn(b));
// The next thing to play: this mission first, then any mission with work left.
const nextUp = (k) => { const q = [k, ...Object.keys(X.missions).filter((m) => m !== k)].find((m) => nextOf(m)); return q && { k: q, step: nextOf(q) }; };
const nextButton = (k) => { const n = nextUp(k); return n && h('a', { class: 'btn primary', href: linkTo(n.step) }, `${n.k === k ? 'Start next' : `Start ${X.missions[n.k].name}`}: ${n.step.title}`); };
// Everything the avatar endpoint stores, with defaults for a cadet who has not saved a look yet.
const look = () => ({ body: 'male', helmet: '#e7ebef', stripe: '#ffc72c', skin: '#b98262', visor: 'visor-smoke', suit: 'suit-sage', unit: 'bolt', mission: '', aircraft: 'fighter', satellite: 'recon', primary: '', secondary: '', accent: '', livery: '', base: '', ...S.avatar });
const craftOf = (k) => { const c = X.crafts[k]; return c && c.options.find((o) => o.id === look()[c.part]); };
function craftPicker(k, after) {
  const c = X.crafts[k]; if (!c) return null;
  const on = craftOf(k);
  return h('div', { class: 'group', 'data-part': c.part }, h('h2', {}, c.title), h('div', { class: 'seg', role: 'group', 'aria-label': c.title }, c.options.map((o) => h('button', { 'aria-pressed': String(o === on), title: o.name,
    onclick: () => act(async () => { apply(await api('avatar', { ...look(), [c.part]: o.id })); stage.show(k, true); again(after, `[data-part="${c.part}"]`); }) }, o.short))),
    h('p', { class: 'muted' }, h('b', {}, on.name + '. '), on.text));
}
// Three color selectors. The aircraft repaints while a cadet drags, and saves when they finish.
function paintPicker() {
  const now = () => paintOf(look(), stage.gear.has('air-paint')), boxes = {};
  const save = (colors) => act(async () => { apply(await api('avatar', { ...look(), ...colors })); sync(); });
  const row = (part, name, where) => {
    const pick = h('input', { type: 'color', 'aria-describedby': 'paint-' + part, oninput: () => { code.textContent = pick.value; stage.paint({ [part]: pick.value }); }, onchange: () => save({ [part]: pick.value }) }), code = h('code', {});
    boxes[part] = [pick, code];
    return h('label', {}, pick, h('span', {}, h('b', {}, name), h('small', { id: 'paint-' + part }, where)), code);
  };
  const reset = h('button', { class: 'btn small', onclick: () => { save({ primary: '', secondary: '', accent: '' }); boxes.primary[0].focus({ preventScroll: true }); } }, 'Use factory colors');
  const sync = () => { for (const [part, c] of Object.entries(now())) { boxes[part][0].value = c; boxes[part][1].textContent = c; } reset.hidden = !['primary', 'secondary', 'accent'].some((q) => look()[q]); };
  const el = h('div', { class: 'group paint' }, h('h2', {}, 'Paint'), row('primary', 'Primary', 'Top and wings'), row('secondary', 'Secondary', 'Underside, tail and camouflage'), row('accent', 'Accent', 'Tips and markings'), h('div', {}, reset));
  sync(); return el;
}
// The campaign skins. Finishing a scenario unlocks its set.
const scenarioOf = (k) => X.planning.scenarios.find((s) => s.id === k.scenario).title;
function skinPicker(part, title, standard) {
  const now = X.skins.find((k) => k.id === look()[part]), locked = X.skins.filter((k) => !S.skins.includes(k.id));
  const choose = (id) => act(async () => { apply(await api('avatar', { ...look(), [part]: id, ...(part === 'livery' && { primary: '', secondary: '', accent: '' }) })); again(hangar, `[data-part="${part}"]`); });
  return h('div', { class: 'group', 'data-part': part }, h('h2', {}, title), h('div', { class: 'badges four' }, [{ id: '', name: 'Standard' }, ...X.skins].map((k) => { const c = h('canvas', { width: 128, height: 128, 'aria-hidden': 'true' }), shut = locked.includes(k); drawEmblem(c.getContext('2d'), 128, k.id);
    return h('button', { class: 'badge', 'aria-pressed': String(look()[part] === k.id), disabled: shut, onclick: () => choose(k.id) }, c, h('span', {}, k.name), shut && h('small', {}, 'Locked')); })),
    h('p', { class: 'muted' }, now ? now[part === 'livery' ? 'aircraft' : 'base'] : standard, part === 'livery' && S.skins.length > 0 && ' Choosing a design resets your paint to its colors. You can repaint it below.'),
    part === 'livery' && locked.length > 0 && h('p', { class: 'muted' }, 'Finish all four phases of a scenario to unlock its skins: ', locked.map((k) => `${scenarioOf(k)} for ${k.name}`).join(', '), '.'));
}
let map = null;
const mapFor = (k) => (map = k === 'cyber' ? accessMap(X.networks, X.home, (n) => stage.levelOf(n), Object.fromEntries(X.shop.map((i) => [i.id, i.name]))) : null);
const dockShift = () => (narrow() ? 0 : Math.min(0.5, 480 / innerWidth));

function outfit(preview) {
  const on = new Set(Object.entries(S?.owned || {}).filter(([, v]) => v).map(([k]) => k));
  const opened = new Set(Object.keys(S?.owned || {}));
  if (preview) { on.add(preview); opened.add(preview); }
  const done = X && S ? Object.fromEntries(Object.keys(X.missions).map((k) => [k, missionDone(k)])) : {};
  if (X) { stage.networks = X.networks; stage.home = X.home; }
  stage.outfit(on, S ? look() : null, S?.callsign ? { callsign: S.callsign, section: S.section, done } : {}, opened);
  map?.redraw();
}
function apply(res) {
  if (res.state) S = res.state;
  outfit();
  for (const id of res.achievements || []) toast('Achievement: ' + X.achievements[id].name, X.achievements[id].text);
}
const act = async (fn) => { try { return await fn(); } catch (e) { if (e.status === 401) return start(); toast('That didn\'t work', e.message); } };

function topbar(tab) {
  const r = S.rank, tabs = [['#/', 'Missions', 'home'], ['#/training', 'Training', 'training'], ['#/campaign', 'Campaign', 'campaign'], ['#/hangar', 'Upgrades', 'hangar'], ['#/avatar', 'Avatar', 'avatar'], ['#/board', 'Leaderboard', 'board']];
  return h('header', { class: 'top' }, h('span', { class: 'brand' }, 'FalconCode'),
    h('nav', { 'aria-label': 'Main' }, passed('tut-3') && tabs.map(([href, t, k]) => h('a', { href, 'aria-current': k === tab && 'page' }, t))),
    teacher() ? DEMO ? h('div', { class: 'credits' }, h('small', {}, 'Instructor mode')) : h('a', { class: 'btn small', href: '/instructor' }, 'Instructor page') : h('div', { class: 'credits' }, S.credits, ' ', h('small', {}, 'credits')),
    h('div', { class: 'rank' }, h('span', {}, h('b', {}, S.callsign), ' ', h('span', { class: 'muted' }, `Level ${r.level} ${r.title}`)),
      h('div', { class: 'bar', role: 'img', 'aria-label': `${r.into} of ${r.need} XP to the next level`, title: `${r.into} of ${r.need} XP to the next level` }, h('i', { style: `width:${(100 * r.into) / r.need}%` }))), modeButton());
}
function show(...kids) { leave?.(); leave = null; if (map && !kids.includes(map)) map = null; app.replaceChildren(...kids.filter(Boolean)); scrollTo(0, 0); }
// Draw the same page again after a change. The part that was used stays where it is on screen, and its button keeps the focus.
function again(draw, part, button = '[aria-pressed=true]') {
  const top = () => app.querySelector(part)?.getBoundingClientRect().top ?? 0, was = top();
  draw(); app.querySelector(`${part} ${button}`)?.focus({ preventScroll: true });
  scrollTo({ top: scrollY + top() - was, behavior: 'instant' });
}

// ---------- sign in ----------
// The Pages demo has no accounts, so visitors choose how to begin instead.
function welcome(message) {
  theme('air'); stage.place(null); stage.show('air', false, narrow() ? 0 : Math.min(0.5, 460 / innerWidth));
  const err = h('p', { class: 'error', role: 'alert' }, message);
  const begin = (finished) => async (e) => { const b = e.currentTarget; b.disabled = true; try { await api('demo/start', { finished }); location.hash = ''; await start(); } catch (x) { err.textContent = x.message; b.disabled = false; } };
  show(h('div', { class: 'corner' }, modeButton()), h('main', { class: 'dock auth' }, h('h1', {}, 'FalconCode'), h('p', {}, 'Learn Python. Build a jet, a satellite network and an AI cyber toolkit as you go.'),
    err, h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin(false) }, 'Start a new game'), h('button', { class: 'btn', onclick: begin(true) }, 'Explore with everything unlocked')),
    h('p', { class: 'muted' }, 'This is a demo. Your progress is saved only in this browser. The unlocked version opens in instructor mode, so you can play any lesson, program or game in any order.')));
}
function signIn(message) {
  if (DEMO) return welcome(message);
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
  show(h('div', { class: 'corner' }, modeButton()), h('main', { class: 'dock auth' }, h('h1', {}, 'FalconCode'), h('p', {}, 'Learn Python. Build a jet, a satellite network and an AI cyber toolkit as you go.'), form));
}

const BODIES = [['male', 'Male'], ['female', 'Female']];
const bodyPicker = (on, pick) => h('div', { class: 'seg', role: 'group', 'aria-label': 'Avatar' }, BODIES.map(([id, name]) => h('button', { type: 'button', 'aria-pressed': String(on === id), onclick: (e) => pick(id, e.currentTarget) }, name)));

async function profile(first) {
  let body = look().body;
  const person = first && bodyPicker(body, (id, b) => { body = id; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); stage.outfit(new Set(), { ...look(), body }); });
  const sections = await api('sections'), err = h('p', { class: 'error', role: 'alert' });
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault(); const f = new FormData(form); err.textContent = '';
    try { S = await api('profile', { callsign: f.get('callsign').trim(), section: f.get('section'), opt_in: f.has('opt') }); if (first && body !== look().body) S = (await api('avatar', { ...look(), body })).state; first ? await start() : (toast('Profile saved'), go('#/avatar')); }
    catch (x) { err.textContent = x.status === 422 ? 'Use 2 to 16 letters, numbers, spaces, hyphens or underscores.' : x.message; }
  } },
    h('label', { class: 'field' }, 'Callsign', h('input', { name: 'callsign', maxlength: 16, required: true, autocomplete: 'off', value: S.callsign || '' }), h('small', {}, 'Other players see this name. Leave out your real name.')),
    person && h('div', { class: 'field' }, 'Avatar', person),
    h('label', { class: 'field' }, 'Section', h('select', { name: 'section', required: true }, h('option', { value: '' }, 'Choose your section'), sections.map((s) => h('option', { value: s, selected: s === S.section }, s))), !sections.length && h('small', {}, teacher() ? 'No sections yet. Add one on the Roster tab of the instructor page.' : 'No sections yet. Ask your instructor to add one.')),
    !teacher() && h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'opt', checked: S.opt_in }), h('span', {}, 'Show me on the leaderboard', h('br'), h('small', { class: 'muted' }, 'Shows your callsign, section, level and XP. You can change this later.'))),
    err, h('div', { class: 'row-btns' }, h('button', { class: 'btn primary' }, first ? 'Report for duty' : 'Save'), !first && h('a', { class: 'btn', href: '#/avatar' }, 'Cancel')));
  show(h('div', { class: 'corner' }, modeButton()), h('main', { class: 'dock auth' }, h('h2', { style: 'font-size:44px' }, first ? 'Choose your callsign' : 'Edit your profile'),
    h('p', { class: 'muted' }, DEMO ? 'This is a demo. Your progress is saved only in this browser.' : teacher() ? 'Instructor mode opens every lesson, program and game. Your play stays out of class results and the leaderboard.' : 'Your instructors can see your progress and the errors you hit, so they can plan class time. This is not graded.'), form));
}

// ---------- missions ----------
function home() {
  const k = mission(), m = X.missions[k], b = blockFor(k), next = nextIn(b), steps = stepsOf(b), tier = S.tiers[k][b.n], shut = blocksOf(k).find((x) => !isOpen(x)), first = b === X.first;
  theme(k); stage.place(null); stage.show(k, false, dockShift());
  const help = { 1: 'Guided: each challenge starts with partly written code.', 2: 'Second time through this lesson: less starter code, 25% more XP.', 3: 'Third time through this lesson: a blank file, 50% more XP.' }[tier] || 'The tutorial. You do it once, and it counts for every mission.';
  const parts = X.shop.filter((i) => i.group === k), have = parts.filter((i) => S.owned[i.id] !== undefined).length;
  show(topbar('home'), h('main', { class: 'dock' },
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Mission' }, Object.entries(X.missions).map(([q, v]) => h('button', { 'aria-pressed': String(q === k), onclick: () => { store.set('mission', q); again(home, '.dock > .seg'); } }, v.name))),
    h('div', { class: 'group' }, h('h1', {}, m.op), h('p', {}, m.pitch)),
    h('div', { class: 'group' }, h('div', { class: 'track', role: 'group', 'aria-label': 'Lesson' }, [X.first, ...blocksOf(k)].map((x) => { const got = stepsOf(x).filter((s) => passed(s.id) && !skipped(s.id)).length, of = stepsOf(x).length;
        return h('button', { 'data-n': x.n, 'aria-pressed': String(x === b), disabled: x !== X.first && !isOpen(x), 'aria-label': `Lesson ${x.n}, ${x.title}, ${got} of ${of} done`, onclick: () => { viewing[k] = x.n; again(home, '.track'); } }, h('b', {}, x.n), h('i', {}, h('u', { style: `width:${(100 * got) / of}%` }))); })),
      h('h2', { style: 'font-size:24px' }, `Lesson ${b.n}: ${b.title}`), h('p', { class: 'muted' }, help), shut && !next && !first && h('p', { class: 'muted' }, `Lesson ${shut.n} is locked.`)),
    h('ol', { class: 'steps' }, steps.map((s, i) => {
      const ok = passed(s.id), open = ok || s === next, stars = S.progress[s.id]?.stars;
      const inner = [h('span', { class: 'n' }, i + 1), h('span', {}, s.kind ? `Minigame: ${s.title}` : s.title),
        s.kind && ok && !skipped(s.id) ? h('span', { class: 'stars', 'aria-label': `${stars} of 3 stars` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)) : h('small', {}, skipped(s.id) ? 'Open' : ok ? 'Done' : open ? 'Next' : 'Locked')];
      return h('li', { class: skipped(s.id) ? '' : ok ? 'done' : open ? 'now' : '' }, open ? h('a', { href: linkTo(s) }, inner) : h('span', { class: 'row' }, inner));
    })),
    !next && h('p', {}, teacher() ? 'Instructor mode: every lesson, program and game is open. ' + (DEMO ? 'You can play any game without writing its program.' : 'Skipped programs use the built-in answer.') : missionDone(k) && !first ? 'You finished every lesson in this mission.' : 'Lesson complete.'),
    (next ? h('a', { class: 'btn primary', href: linkTo(next) }, `Start next: ${next.title}`) : nextButton(k)) || (teacher() ? h('a', { class: 'btn primary', href: '#/campaign' }, 'Open the campaign') : h('a', { class: 'btn primary', href: '#/hangar' }, 'Spend your credits')),
    craftOf(k) && h('p', {}, `${X.crafts[k].title}: ${craftOf(k).name}. `, h('a', { href: '#/hangar', style: 'color:inherit' }, 'Change')),
    h('p', { class: 'muted' }, `${have} of ${parts.length} upgrades installed. Switch missions any time. `, shut ? `Lesson ${shut.n} opens when you finish Lesson ${blocksOf(k)[blocksOf(k).indexOf(shut) - 1].n} in any mission.` : 'Every lesson is open.')), mapFor(k));
}

// ---------- coding ----------
// A runaway loop can print thousands of lines. Show the first few, so the message below stays in view.
function clip(text) {
  const rows = (text || '').split('\n'), short = rows.length > 60 ? [...rows.slice(0, 12), `… ${(rows.length - 12).toLocaleString('en-US')} more lines`].join('\n') : text || '';
  return short.length > 6000 ? short.slice(0, 6000) + ' …' : short;
}
function makeEditor(value, onRun) {
  const ed = window.CodeMirror(document.createElement('div'), { value, mode: 'python', lineNumbers: true, indentUnit: 4, matchBrackets: true, autoCloseBrackets: true, lineWrapping: true, viewportMargin: Infinity,
    extraKeys: { 'Ctrl-Enter': onRun, 'Cmd-Enter': onRun, Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('    ')), 'Shift-Tab': (c) => c.indentSelection('subtract'), Esc: (c) => c.getInputField().blur() } });
  ed.getInputField().setAttribute('aria-label', 'Python code. Press Escape, then Tab, to leave the editor.');
  return ed;
}

// A text file, shown with its name.
const paper = (name, body, says) => h('div', { class: 'paper' }, h('p', {}, h('code', {}, name), ` ${says}:`), h('pre', {}, clip(body.replace(/\n$/, '')) || '(empty)'));

function code(id) {
  const drill = X.training.find((t) => t.challenge.id === id), phase = X.phases.find((p) => p.challenge.id === id), draft = phase || X.planning.challenges.some((c) => c.id === id), tut = X.tutorial.find((c) => c.id === id), { k, b } = tut || drill || draft ? { k: 'air' } : locate(id), back = drill ? '#/training' : draft ? '#/campaign' : '#/';
  if ((drill && !drillOpen(drill)) || (draft && !(phase ? phaseOpen(phase) : planOpen()))) return go(back);
  if (!k || (b && !isOpen(b))) return go('#/');
  const list = tut ? X.tutorial : drill ? [drill.challenge] : phase ? [phase.challenge] : draft ? X.planning.challenges : b.challenges, ch = list.find((c) => c.id === id), at = list.indexOf(ch);
  if (at > 0 && !passed(id) && !passed(list[at - 1].id)) return go(back);
  if (!ch) return go('#/');
  if (b) { store.set('mission', k); viewing[k] = b.n; }
  theme(k);
  const tier = !b ? 1 : S.tiers[k][b.n], starter = tier === 1 ? ch.starter.guided : tier === 2 ? ch.starter.light : '# Your code\n';
  const key = `draft:${S.callsign}:${id}`, ed = makeEditor(store.get(key) ?? (skipped(id) ? null : S.progress[id]?.code) ?? starter, () => go2('run'));
  ed.on('change', () => { store.set(key, ed.getValue()); ed.eachLine((l) => ed.removeLineClass(l, 'background', 'bad-line')); });
  const sample = ch.tests[0].inputs, files = ch.tests[0].files, inputs = h('input', { value: sample.join(', '), 'aria-label': 'Values typed into input(), separated by commas', autocomplete: 'off' });
  const out = h('div', { class: 'out', 'aria-live': 'polite' }), mem = h('div', { class: 'mem' }), slot = h('div', { class: 'slot' });
  const run = h('button', { class: 'btn', onclick: () => go2('run'), title: 'Ctrl+Enter' }, 'Run'), launch = h('button', { class: 'btn primary', onclick: () => go2('launch') }, 'Launch');
  const say = (...kids) => out.replaceChildren(...kids.filter(Boolean));
  const memory = (rows) => mem.replaceChildren(h('h2', {}, 'Memory'), rows?.length
    ? h('table', {}, h('tr', {}, ['Name', 'Type', 'Value'].map((t) => h('th', { scope: 'col' }, t))), rows.map((r) => h('tr', {}, h('td', {}, r.name), h('td', {}, r.type), h('td', {}, r.value, r.past?.length > 0 && h('small', {}, `was ${r.past.join(', ')}`)))))
    : h('p', { class: 'muted' }, 'Run your code to see what each variable holds when it finishes.'));
  const idle = () => say(h('h2', {}, 'Output'), h('p', { class: 'muted' }, 'Run tries your code. Launch checks it against the mission.'));
  let busy = false;
  async function go2(kind) {
    if (busy) return; busy = true; run.disabled = launch.disabled = true;
    say(h('p', { class: 'muted' }, kind === 'run' ? 'Running…' : 'Checking…'));
    try {
      const src = ed.getValue();
      const r = kind === 'run' ? await python.run(src, inputs.value.trim() ? inputs.value.split(',').map((v) => v.trim()) : [], {}, files) : await python.grade(src, ch);
      memory(r.memory);
      const e = r.error;
      if (e?.line) { const n = e.line - 1; if (ed.getLineHandle(n)) ed.addLineClass(n, 'background', 'bad-line'); }
      const coach = r.tag && (kind === 'launch' || e) && X.coach[r.tag];
      say(h('h2', {}, 'Output'), h('pre', {}, clip(r.screen) || (e ? '' : 'Nothing was printed.')),
        ...Object.entries(r.wrote || {}).map(([name, body]) => paper(name, body, 'now holds')),
        e && h('pre', { class: 'error' }, `${e.type}${e.line ? ` on line ${e.line}` : ''}: ${e.msg}`),
        coach && h('div', { class: 'coach' }, h('strong', {}, coach.title), h('span', {}, r.coach || coach.coach)),
        kind === 'launch' && h('ul', { class: 'checks' }, r.checks.map((c) => h('li', { class: c.ok ? '' : 'no' }, h('b', {}, c.ok ? 'Pass' : 'Not yet'), h('span', {}, c.label, !c.ok && c.why && !e && h('small', {}, c.why))))));
      const was = passed(id);
      const res = await api('attempt', { item: id, kind, passed: !!r.passed, tag: r.tag, error: e && `${e.type}: ${e.msg}`.slice(0, 300), line: e?.line, code: src.slice(0, 8000) });
      if (kind === 'launch' && r.passed) debrief(ch, res, was); else S = res.state;
    } catch (x) { if (x.status === 401) return start(); say(h('p', { class: 'error' }, x.message)); }
    busy = false; run.disabled = launch.disabled = false;
  }
  // Each press shows one more hint, from a nudge to the key lines of code.
  const total = ch.hints.length, tips = h('ol', { class: 'hints', 'aria-live': 'polite' });
  let seen = passed(id) ? 0 : Math.min(total, S.progress[id]?.hints || 0);
  const tipBtn = h('button', { class: 'btn', onclick: () => act(async () => {
    if (seen >= total) return;
    if (!passed(id)) S = await api('hint', { item: id });
    seen++; drawHints(); tips.lastChild.scrollIntoView({ block: 'nearest' });
  }) });
  const tipNote = h('p', { class: 'muted' }), hints = h('section', { class: 'help' }, tips, tipBtn, tipNote);
  const drawHints = () => {
    tips.replaceChildren(...ch.hints.slice(0, seen).map((t, i) => h('li', {}, h('b', {}, `Hint ${i + 1} of ${total}`),
      t.code ? [h('span', {}, 'These lines do the job. Match the names to your own variables.'), h('pre', {}, t.code)] : h('span', {}, t))));
    tipBtn.textContent = seen ? 'Get another hint' : 'Get a hint'; tipBtn.hidden = seen >= total;
    tipNote.textContent = seen >= total ? 'That was the last hint.' : seen || passed(id) ? `${total - seen} left. Each one tells you a little more.` : `${total} hints. The first one uses up the 10-credit no-hint bonus. The rest are free.`;
  };
  const list2 = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : `${a[0]}`);
  const first = ch.tests[0], want = first.seq ? [...first.seq, ...first.text] : [...first.text, ...first.nums], inputs1 = first.inputs.length > 0, given1 = [files && 'the file holds what you see above', inputs1 && `the ${first.inputs.length > 1 ? 'inputs are' : 'input is'} ${list2(first.inputs)}`].filter(Boolean).join(' and ');
  const py = (v) => (Array.isArray(v) ? `[${v.map(py).join(', ')}]` : v === true ? 'True' : v === false ? 'False' : typeof v === 'string' ? `"${v}"` : v), sampleCall = ch.tests.flatMap((t) => t.calls || [])[0];
  const given = tier === 1 ? 'The editor already holds some code. It is unfinished or has a mistake in it, so fix it and complete it.' : tier === 2 ? 'The editor holds a short start. You write the rest.' : 'The editor is empty. You write the whole program.';
  drawHints(); memory(); idle();
  show(topbar(tut ? '' : drill ? 'training' : draft ? 'campaign' : 'home'), h('main', { class: 'work' },
    h('section', { class: 'brief' }, h('p', { class: 'muted' }, tut ? `Lesson ${X.first.n}, step ${at + 1} of ${list.length}` : drill ? `Pre-deployment training, level ${drill.n}` : phase ? `Campaign, program for phase ${phase.n}` : draft ? `Planning table, program ${at + 1} of ${list.length}` : `${X.missions[k].op}, Lesson ${b.n}, challenge ${at + 1} of ${list.length}`), h('h1', {}, ch.title),
      h('section', { class: 'task' }, h('h2', {}, 'Your task'), h('ol', {}, ch.task.map((t) => h('li', {}, t))),
        ch.formula && h('p', {}, h('b', {}, 'Formula: '), ch.formula),
        files && Object.entries(files).map(([name, body]) => paper(name, body, 'holds')),
        given1 && !first.lines && want.length > 0 && h('p', {}, h('b', {}, 'Check: '), `if ${given1}, your program should print ${list2(want)}.`),
        first.lines && h('div', { class: 'paper' }, h('p', {}, h('b', {}, 'Check: '), `if ${given1}, your program should print:`), h('pre', {}, first.lines.join('\n'))),
        first.wrote && Object.entries(first.wrote).map(([name, rows]) => paper(name, rows.join('\n'), inputs1 ? `should hold this at the end, if ${given1}` : 'should hold this at the end')),
        sampleCall && h('p', {}, h('b', {}, first.inputs.length ? 'Also: ' : 'Check: '), h('code', {}, `${sampleCall.fn}(${sampleCall.args.map(py).join(', ')})`), ' should return ', h('code', {}, py(sampleCall.want)), '.')),
      hints,
      h('section', { class: 'context' }, h('h2', {}, 'What you start with'), h('p', {}, given)),
      h('section', { class: 'context' }, h('h2', {}, 'The story'), h('p', {}, ch.story)),
      h('section', { class: 'context' }, h('h2', {}, 'How it works'), h('p', {}, ch.teach),
        h('p', { class: 'tag' }, 'Example only. This is not part of your task.'), h('pre', { class: 'example' }, ch.example))),
    h('section', { class: 'code' }, h('div', { class: 'edit' }, ed.getWrapperElement()),
      h('div', { class: 'runbar' }, h('label', { class: 'inputs' }, sample.length > 0 && ['Inputs', inputs]), h('button', { class: 'btn', onclick: () => { ed.setValue(starter); idle(); } }, 'Reset code'), ch.solution && h('button', { class: 'btn', onclick: () => { ed.setValue(ch.solution); idle(); } }, 'Show answer'), run, launch), out),
    h('aside', { class: 'side' }, slot, mem)));
  const fit = () => stage.place(slot);
  fit(); stage.show(k, false, 0); addEventListener('resize', fit); setTimeout(() => { ed.refresh(); fit(); if (!narrow()) ed.focus(); }, 60);
  const unwatch = python.watch((s) => { if (s === 'failed') say(h('p', { class: 'error' }, "Python couldn't start. Reload the page to try again.")); });
  leave = () => { removeEventListener('resize', fit); unwatch(); };
}

function debrief(ch, res, again) {
  const won = !again && Object.keys(X.missions).find((q) => blocksOf(q)[0].challenges[0].id === ch.id), opened = res.state.open.find((n) => !S.open.includes(n));
  S = res.state;
  const tut = ch.id.startsWith('tut'), drill = X.training.find((t) => t.challenge.id === ch.id || t.game.id === ch.id), phase = X.phases.find((p) => p.challenge.id === ch.id), draft = phase || X.planning.challenges.some((c) => c.id === ch.id), { k, b } = tut || drill || draft ? { k: 'air' } : locate(ch.id), list = tut ? X.tutorial : phase ? [ch] : draft ? X.planning.challenges : drill ? X.training.flatMap((t) => [t.challenge, t.game]) : stepsOf(b);
  if (b && !nextIn(b)) delete viewing[k];
  const after = list[list.findIndex((c) => c.id === ch.id) + 1], next = drill ? (after && (drill.game === after || drillOpen(X.training.find((t) => t.challenge === after))) ? after : null) : after || (tut || draft ? null : nextOf(k));
  leave?.(); leave = null; stage.place(null); stage.show(k, false, 0); stage.celebrate(); sound.play('win');
  const reward = ch.kind && X.shop.find((i) => i.needs === ch.id && !i.price), unlocked = !again && X.shop.find((i) => i.needs === ch.id && i.price && S.owned[i.id] === undefined), last = tut && !next;
  app.replaceChildren(h('div', { class: 'debrief', role: 'dialog', 'aria-label': 'Challenge complete' }, h('div', {},
    h('h1', {}, last ? 'Base online' : ch.kind ? `${ch.title} complete` : ch.title),
    ch.kind && h('p', { class: 'stars', style: 'font-size:34px;line-height:1', 'aria-label': `${res.stars} of 3 stars` }, '★'.repeat(res.stars) + '☆'.repeat(3 - res.stars)),
    res.gained.xp || res.gained.credits ? h('p', { class: 'gains' }, h('span', {}, `+${res.gained.xp} XP`), h('span', {}, `+${res.gained.credits} credits`)) : h('p', { class: 'muted' }, 'You already earned the rewards for this one.'),
    reward && h('p', {}, `You earned the ${reward.name.toLowerCase()}. Wear it from the Avatar screen.`),
    unlocked && h('p', {}, `Upgrade available: ${unlocked.name}, ${unlocked.price} credits.`),
    won && h('p', {}, `You earned the ${X.missions[won].name} mission patch. Wear it from the Avatar screen.`),
    opened && h('p', {}, `Lesson ${opened} is now open in all three missions.`),
    last && h('p', {}, 'Every mission is open. Start with the one you like, and switch whenever you want.'),
    h('div', { class: 'row-btns' }, h('a', { class: 'btn primary', href: next ? linkTo(next) : drill ? '#/training' : draft ? '#/campaign' : '#/' }, last ? 'Choose a mission' : next ? `Next: ${drill && next.kind ? 'play ' : ''}${next.title}` : drill ? 'Back to training' : phase ? 'Back to campaign' : draft ? 'Choose a scenario' : 'Back to missions'),
      unlocked && S.credits >= unlocked.price && h('a', { class: 'btn', href: '#/hangar' }, 'Install it now'), ch.kind && h('button', { class: 'btn', onclick: () => play(ch.id) }, 'Play again')))));
  app.querySelector('.btn.primary').focus(); apply(res);
}

// ---------- pre-deployment training ----------
// A training level opens after its lesson is finished in any mission, and after the level before it.
const lessonDone = (n) => Object.keys(X.missions).some((k) => !nextIn(blocksOf(k).find((b) => b.n === n)));
const planOpen = () => lessonDone(X.planning.lesson);
const phaseOpen = (p) => lessonDone(p.lesson) && X.planning.challenges.every((c) => passed(c.id));
const drillOpen = (t) => lessonDone(t.lesson) && X.training.slice(0, t.n - 1).every((q) => passed(q.game.id));
// Instructors can play a phase game that isn't next in their plan. It runs on a stand-in plan.
const samplePlan = (n, d) => { const last = n > 3, order = ['air', 'space', 'cyber'].filter((q) => last || q !== d); if (!last) order.splice(n - 1, 0, d); return { scenario: last ? X.planning.scenarios.find((s) => s.phase4 === d).id : S.plan?.scenario ?? X.planning.scenarios[0].id, order, response: 0, risks: [2, 2, 2], results: [2, 2, 2].slice(0, n - 1) }; };
const kit = () => ({ S, X, api, show, topbar, theme, stage, store, passed, drillOpen, planOpen, phaseOpen, act, look, outfit, dockShift, debrief, apply, go, finish: (f) => { leave = f; } });

// ---------- minigames ----------
function play(id) {
  const drill = X.training.find((t) => t.game.id === id); if (drill) return drillOpen(drill) && passed(drill.challenge.id) ? trainingLevel(kit(), drill) : go('#/training');
  const table = X.planning.scenarios.find((s) => s.id === id); if (table) return planOpen() && X.planning.challenges.every((c) => passed(c.id)) ? planningTable(kit(), table) : go('#/campaign');
  // A phase game opens when its domain leads that phase in the cadet's current plan.
  const part = X.phases.find((p) => Object.values(p.games).some((q) => q.id === id)); if (part) { const d = Object.keys(part.games).find((q) => part.games[q].id === id); return phaseOpen(part) && passed(part.challenge.id) && S.plan && leads(X, S.plan)[part.n - 1] === d && S.plan.results.length >= part.n - 1 ? phaseLevel(kit(), part, d) : teacher() ? phaseLevel({ ...kit(), S: { ...S, plan: samplePlan(part.n, d) }, sample: true }, part, d) : go('#/campaign'); }
  const { k, b } = locate(id), g = b?.game;
  if (!k || !isOpen(b) || (!passed(id) && nextIn(b).id !== id)) return go('#/');
  const coding = ['burn', 'autopilot', 'lights', 'analyst'].includes(g.kind), timed = g.kind === 'scramble' || g.kind === 'sort';
  store.set('mission', k); viewing[k] = b.n; theme(k); stage.place(null); stage.show(k, false, 0);
  const perkItem = X.shop.find((i) => i.group === k && i.game === g.kind), perk = !!S.owned[perkItem.id];
  const relaxed = h('input', { type: 'checkbox', checked: store.get('relaxed') === '1', onchange: (e) => store.set('relaxed', e.target.checked ? '1' : '0') });
  const begin = () => {
    const stat = h('div', { class: 'stat' }), stat2 = h('div', { class: 'stat' });
    const editor = coding && makeEditor('# Write your formula here\nspeed = 1.0\n', () => {});
    const box = games[g.kind]({ g, tip: (tag) => X.coach[tag]?.coach, relaxed: relaxed.checked, perk, editor, stat: (a, b, c, d) => { stat.replaceChildren(a + ' ', h('small', {}, b)); stat2.replaceChildren(c + ' ', h('small', {}, d)); },
      done: async (r) => {
        const save = async () => {
          try { const res = await api('game', { item: id, stars: r.stars, misses: r.misses.slice(0, 60) }); r.stars ? debrief(g, { ...res, stars: r.stars }) : (apply(res), lost()); }
          catch (e) { show(topbar('home'), h('div', { class: 'game' }, h('div', { class: 'intro' }, h('h1', {}, 'Result not saved'), h('p', {}, e.message), h('button', { class: 'btn primary', onclick: save }, 'Save again')))); }
        };
        await save();
      } });
    show(h('div', { class: 'game' }, h('header', {}, h('h1', {}, g.title), stat, stat2, h('a', { class: 'btn small', href: '#/' }, 'Leave game')), h('div', { class: 'field ' + g.kind }, operators(g.kind, narrow() && !timed), box.el)));
    editor && editor.refresh();
    leave = box.stop;
  };
  const lost = () => show(topbar('home'), h('div', { class: 'game' }, h('div', { class: 'intro' }, h('h1', {}, 'Not this time'), h('p', {}, 'Try again when you are ready. Relaxed pace gives you about twice as long, for the same rewards.'), timed && h('label', { class: 'check' }, relaxed, 'Relaxed pace'), h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Try again'), h('a', { class: 'btn', href: '#/' }, 'Back to missions')))));
  show(topbar('home'), h('div', { class: 'game' }, h('main', { class: 'intro' }, h('p', { class: 'muted' }, `Lesson ${b.n} minigame`), h('h1', {}, g.title), h('p', {}, g.blurb),
    h('p', { class: 'muted' }, perk ? `${perkItem.name} installed: ${soft(perkItem.perk)}` : `Install the ${perkItem.name.toLowerCase()} for an edge here: ${soft(perkItem.perk)}`),
    timed && h('label', { class: 'check' }, relaxed, h('span', {}, 'Relaxed pace', h('br'), h('small', { class: 'muted' }, 'About twice the time, same rewards.'))),
    h('div', { class: 'row-btns' }, h('button', { class: 'btn primary', onclick: begin }, 'Start'), h('a', { class: 'btn', href: '#/' }, 'Back')), operators(g.kind), h('p', { class: 'muted' }, 'This list stays on screen while you play.'))));
}

// ---------- upgrades and avatar ----------
const lessonOf = (item) => Number(item.needs.split('-')[1]);
const soft = (t) => t[0].toLowerCase() + t.slice(1);
function hangar() {
  const k = mission(), all = [...X.tutorial, ...Object.values(X.missions).flatMap((m) => m.blocks.flatMap(stepsOf))];
  theme(k); stage.place(null); stage.show(k, false, dockShift());
  const redraw = (id) => again(hangar, `[data-id="${id}"]`, 'button');
  show(topbar('hangar'), h('main', { class: 'dock' },
    h('div', { class: 'seg', role: 'group', 'aria-label': 'System' }, Object.entries(X.missions).map(([q, v]) => h('button', { 'aria-pressed': String(q === k), onclick: () => { store.set('mission', q); outfit(); again(hangar, '.dock > .seg'); } }, v.name))),
    h('div', { class: 'group' }, h('h1', {}, X.missions[k].system.split(',')[0].replace('The ', '')), !X.crafts[k] && h('p', { class: 'muted' }, 'Point at an upgrade to preview it.')), craftPicker(k, hangar), k === 'air' && [skinPicker('livery', 'Aircraft design', 'The standard finish.'), paintPicker(), skinPicker('base', look().aircraft === 'airlifter' ? 'Airfield' : 'Hangar', 'The standard look.')],
    X.crafts[k] && h('div', {}, h('h2', { style: 'font-size:20px' }, 'Upgrades'), h('p', { class: 'muted' }, `Point at one to preview it. Upgrades fit every ${X.crafts[k].part}.`)),
    h('ul', { class: 'items', onmouseleave: () => outfit() }, X.shop.filter((i) => i.group === k).map((i, at, all2) => {
      const n = lessonOf(i), head = at === 0 || lessonOf(all2[at - 1]) !== n;
      const own = S.owned[i.id], open = passed(i.needs), short = i.price - S.credits;
      const btn = own !== undefined ? h('button', { class: 'btn small', 'aria-pressed': String(own), onclick: () => act(async () => { apply(await api('equip', { item: i.id })); redraw(i.id); }) }, own ? 'Remove' : 'Refit')
        : h('button', { class: 'btn small' + (open && short <= 0 ? ' ready' : ''), disabled: !open || short > 0, onclick: () => act(async () => { apply(await api('buy', { item: i.id })); sound.play('buy'); stage.celebrate(); redraw(i.id); }) }, `Install, ${i.price}`);
      return [head && h('li', { class: 'head' }, h('h2', {}, `Lesson ${n}`)), h('li', { 'data-id': i.id, onmouseenter: () => outfit(i.id), onfocusin: () => outfit(i.id) }, h('div', {}, h('h3', {}, i.name), h('p', {}, i.text), i.perk && h('p', { class: 'perk' }, i.perk),
        i.group === 'cyber' && h('p', { class: 'perk' }, `Opens access to ${X.networks.find((n) => n.needs === i.id).name}.`),
        own === undefined && (!open ? h('p', {}, `Finish ${all.find((c) => c.id === i.needs).title} to unlock.`) : short > 0 && h('p', {}, `You need ${short} more credits.`))), btn)];
    })), h('div', { class: 'next' }, nextButton(k) || h('p', {}, teacher() ? 'Upgrades are free in instructor mode.' : 'You finished every lesson in every mission.'))), mapFor(k));
}

function avatar() {
  theme(mission()); stage.place(null); stage.show('avatar', false, dockShift());
  const L = look();
  const art = (draw) => { const c = h('canvas', { width: 192, height: 192, 'aria-hidden': 'true' }); draw(c.getContext('2d'), 192); return c; };
  const badge = (part, value, name, draw, locked) => h('button', { class: 'badge', 'aria-pressed': String(L[part] === value), disabled: !!locked, onclick: () => save(part, value) }, art(draw), h('span', {}, name), locked && h('small', {}, locked));
  const save = (part, value) => act(async () => { apply(await api('avatar', { ...L, [part]: value })); again(avatar, `[data-part="${part}"]`); });
  const swatch = (title, part, colors) => h('div', { class: 'group', 'data-part': part }, h('h2', {}, title), h('div', { class: 'swatches' }, colors.map(([c, n]) => h('button', { style: `background:${c}`, 'aria-label': n, title: n, 'aria-pressed': String(L[part] === c), onclick: () => save(part, c) }))));
  const suits = X.skins.map((k) => ({ id: k.suit, name: `${k.name} suit`, price: 0, set: k }));
  const gear = (title, part, free) => h('div', { class: 'group', 'data-part': part }, h('h2', {}, title), h('div', { class: 'row-btns' }, [free, ...X.shop.filter((i) => i.id.startsWith(part + '-')), ...(part === 'suit' ? suits : [])].map((i) => {
    const own = i.set ? S.skins.includes(i.set.id) : i.needs && !i.price ? passed(i.needs) : !i.price || S.owned[i.id] !== undefined, earn = !own && !i.price, from = i.set ? `earned in ${scenarioOf(i.set)}` : 'earned in training';
    return h('button', { class: 'btn small', 'aria-pressed': String(L[part] === i.id), style: L[part] === i.id ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)' : '', disabled: earn || (!own && S.credits < i.price),
      onclick: () => act(async () => { if (!own) { apply(await api('buy', { item: i.id })); sound.play('buy'); } await save(part, i.id); }) }, own ? i.name : earn ? `${i.name}, ${from}` : `${i.name}, ${i.price}`);
  })));
  const toggle = (label, note, on, set) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => set(e.target.checked) }), h('span', {}, label, note && [h('br'), h('small', { class: 'muted' }, note)]));
  show(topbar('avatar'), h('main', { class: 'dock' }, h('div', { class: 'group' }, h('h1', {}, S.callsign), h('p', { class: 'muted' }, teacher() ? 'Instructor' : `Section ${S.section}. ${S.opt_in ? 'On' : 'Not on'} the leaderboard.`)),
    h('div', { class: 'group', 'data-part': 'body' }, h('h2', {}, 'Avatar'), bodyPicker(L.body, (id) => save('body', id))),
    swatch('Helmet', 'helmet', [['#e7ebef', 'White'], ['#2b3036', 'Black'], ['#5f6b4f', 'Olive'], ['#24406e', 'Navy'], ['#a33b2e', 'Red'], ['#c79a2f', 'Gold']]),
    swatch('Stripe', 'stripe', [['#ffc72c', 'Class yellow'], ['#003594', 'Academy blue'], ['#ff8a3d', 'Orange'], ['#4be3a0', 'Green'], ['#6f9bff', 'Light blue'], ['#f4f6f8', 'White'], ['#e0405a', 'Crimson'], ['#a06bff', 'Violet']]),
    swatch('Skin tone', 'skin', [['#f1cfb4', 'Tone 1'], ['#dba67f', 'Tone 2'], ['#b98262', 'Tone 3'], ['#8f5d40', 'Tone 4'], ['#643f2b', 'Tone 5'], ['#3f281d', 'Tone 6']]),
    h('div', { class: 'group', 'data-part': 'mission' }, h('h2', {}, 'Mission patch'), h('p', { class: 'muted' }, 'Pass a mission\'s first challenge to earn its patch. Finish all its lessons for the gold edition.'), h('div', { class: 'badges' },
      Object.keys(MISSION_PATCHES).map((q) => badge('mission', q, X.missions[q].name, (g, z) => drawMission(g, z, q, missionDone(q)), !passed(blocksOf(q)[0].challenges[0].id) && 'Locked'))), L.mission && h('button', { class: 'link', style: 'justify-self:start', onclick: () => save('mission', '') }, 'Take off the mission patch')),
    h('div', { class: 'group', 'data-part': 'unit' }, h('h2', {}, `Unit patch, section ${S.section}`), h('p', { class: 'muted' }, 'Worn on both shoulders. It uses your stripe color.'), h('div', { class: 'badges' }, UNITS.map(([id, name]) => badge('unit', id, name, (g, z) => drawUnit(g, z, id, L.stripe, S.section))))),
    gear('Visor', 'visor', { id: 'visor-smoke', name: 'Smoke visor' }), gear('Flight suit', 'suit', { id: 'suit-sage', name: 'Sage suit' }),
    h('div', { class: 'group' }, h('h2', {}, 'Settings'), modePicker(), toggle('Sound effects', '', sound.on, (v) => { store.set('sound', v ? 'on' : 'off'); sound.play('tap'); }),
      toggle('Simpler graphics', 'Use this if the game feels slow. The page reloads.', store.get('quality') === 'low', (v) => { store.set('quality', v ? 'low' : 'high'); location.reload(); }),
      h('div', { class: 'row-btns' }, h('a', { class: 'btn small', href: '#/profile' }, 'Edit profile'), h('button', { class: 'btn small', onclick: () => act(async () => { if (DEMO && !confirm('Start over? This erases your progress in this browser.')) return; await api('logout', {}); S = null; location.hash = ''; signIn(); }) }, DEMO ? 'Start over' : 'Sign out')), h('a', { class: 'link', style: 'justify-self:start', href: 'models/LICENSE.txt', target: '_blank', rel: 'noopener' }, 'Who made the 3D models'))));
}

function modePicker() {
  const list = [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']], el = h('div', { class: 'seg', role: 'group', 'aria-label': 'Color mode' });
  const draw = () => el.replaceChildren(...list.map(([id, name]) => h('button', { 'aria-pressed': String(window.falconTheme.choice === id), onclick: () => { window.falconTheme.set(id); draw(); el.querySelector('[aria-pressed=true]').focus(); } }, name)));
  const sync = () => { if (el.isConnected) draw(); else removeEventListener('themechange', sync); };
  draw(); addEventListener('themechange', sync); return el;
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
  show(topbar('board'), h('div', { class: 'page' }, h('main', { class: 'board' }, h('h1', {}, 'Leaderboard'), teacher() ? h('p', {}, 'Instructors are not listed here.') : !S.opt_in && h('p', {}, 'You are not on the leaderboard. ', h('a', { href: '#/profile', style: 'color:inherit' }, 'Edit your profile'), ' to join.'),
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
  ({ code: () => code(id), game: () => play(id), hangar, avatar, training: () => trainingPage(kit()), campaign: () => planningPage(kit()), board: () => act(board), profile: () => act(() => { stage.place(null); stage.show('avatar', false, dockShift()); return profile(false); }) }[page] || home)();
}
async function start() {
  try { S = await api('me'); } catch (e) { S = null; return signIn(e.status === 401 ? '' : e.message); }
  X ??= await api('content'); await fontReady;
  if (!S.registered) { theme('air'); stage.place(null); stage.show('avatar', false, narrow() ? 0 : Math.min(0.5, 460 / innerWidth)); return profile(true); }
  python.start(); route();
}
addEventListener('hashchange', route);
window.falcon = { stage };
start();
