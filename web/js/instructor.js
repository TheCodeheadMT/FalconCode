import { h, api, modeButton, toast } from './ui.js';
const app = document.getElementById('app');
const f = { section: '', lesson: '', mission: '', days: '0' };
let tab = 'teach';
const NAMES = { air: 'Air', space: 'Space', cyber: 'Cyber', tutorial: 'Tutorial', training: 'Training', planning: 'Planning table', campaign: 'Campaign phases' };
const n = (v, one, many = one + 's') => `${v} ${v === 1 ? one : many}`;
const td = (v, num) => h('td', { class: num && 'num' }, v), th = (v, num) => h('th', { scope: 'col', class: num && 'num' }, v);
const table = (heads, rows) => h('div', { class: 'scroll' }, h('table', { class: 'table' }, h('tr', {}, heads), rows));
const meter = (part, whole, label) => h('div', { class: 'meter', title: label }, h('span', {}, h('i', { style: `width:${whole ? (100 * part) / whole : 0}%` })), h('span', {}, label));

function login(msg = '') {
  const err = h('p', { class: 'error', role: 'alert' }, msg);
  const form = h('form', { onsubmit: async (e) => { e.preventDefault(); const d = new FormData(form); try { const r = await api('login', { email: d.get('email'), code: d.get('code') }); r.role === 'instructor' ? draw() : (location.href = '/'); } catch (x) { err.textContent = x.message; } } },
    h('label', { class: 'field' }, 'Email', h('input', { name: 'email', type: 'email', required: true, autocomplete: 'username' })), h('label', { class: 'field' }, 'Access code', h('input', { name: 'code', required: true, autocomplete: 'off' })), err, h('button', { class: 'btn primary' }, 'Sign in'));
  app.replaceChildren(h('div', { class: 'corner' }, modeButton()), h('main', { class: 'login' }, h('h1', {}, 'Instructor sign in'), form));
}

const select = (label, key, options) => h('label', { class: 'field' }, label, h('select', { onchange: (e) => { f[key] = e.target.value; draw(); } }, options.map(([v, t]) => h('option', { value: v, selected: f[key] === v }, t))));

function teach(d) {
  const top = d.focus[0], filters = h('div', { class: 'filters' }, select('Section', 'section', [['', 'All sections'], ...d.sections.map((s) => [s, s])]), select('Lesson', 'lesson', [['', 'All lessons'], ...d.lessons.map((l) => [String(l.n), `${l.n}: ${l.title}`])]), select('Mission', 'mission', [['', 'All missions'], ['air', 'Air'], ['space', 'Space'], ['cyber', 'Cyber']]), select('Time', 'days', [['0', 'All time'], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']]));
  if (!top) return [filters, h('section', {}, h('h2', {}, 'No errors recorded for this view'), h('p', {}, d.active ? 'Cadets are active and nobody has hit an error here.' : 'No cadet activity matches these filters. Try a longer time or all sections.'))];
  const ex = top.example;
  return [filters,
    h('div', { class: 'lead' }, h('div', {}, h('p', { class: 'muted' }, 'Focus on this in your next class'), h('h1', {}, top.title), h('p', { class: 'big' }, `${top.cadets} of ${n(d.active, 'active cadet')} hit this, ${n(top.count, 'time')} in total. Most often in ${top.where.join(', ')}.`), h('p', { class: 'big' }, h('strong', {}, 'Try this: '), top.teach)),
      ex && h('div', {}, h('p', { class: 'muted' }, ex.game ? 'From a minigame' : 'Recent cadet code, no name attached'), h('div', { class: 'sample' }, h('pre', {}, ex.code), ex.error && h('pre', { class: 'err' }, '\n' + ex.error)))),
    h('section', {}, h('h2', {}, 'What cadets are getting wrong'), table([th('Misunderstanding'), th('Cadets affected'), th('Times', true), th('Class activity')], d.focus.slice(0, 10).map((t) => h('tr', {}, h('td', {}, h('strong', {}, t.title), h('br'), h('span', { class: 'muted' }, t.objective_text)), td(meter(t.cadets, d.active, `${t.cadets} of ${d.active}`)), td(t.count, true), td(t.teach))))),
    h('div', { class: 'two' },
      h('section', {}, h('h2', {}, 'Passed on the first launch, by objective'), d.objectives.length ? table([th('Objective'), th('First-launch passes')], d.objectives.map((o) => h('tr', {}, td(`Lesson ${o.id.split('.')[0]}: ${o.text}`), td(meter(o.first_try, o.started, `${Math.round((100 * o.first_try) / o.started)}% of ${o.started}`))))) : h('p', { class: 'muted' }, 'No mission challenges started yet.')),
      h('section', {}, h('h2', {}, 'Cadets who may need help'), h('p', { class: 'muted' }, 'Four or more failed launches on a challenge they have not passed.'), d.stuck.length ? table([th('Cadet'), th('Challenge'), th('Latest issue'), th('Fails', true)], d.stuck.slice(0, 15).map((s) => h('tr', {}, h('td', {}, s.callsign, h('br'), h('span', { class: 'muted' }, `${s.email}, ${s.section}`)), td(s.challenge), td(s.tag || 'Not classified'), td(s.fails, true)))) : h('p', {}, 'Nobody is stuck right now.'), d.stuck.length > 15 && h('p', { class: 'muted' }, `Showing 15 of ${d.stuck.length}.`))),
    h('section', {}, h('h2', {}, 'Every challenge'), table([th('Challenge'), th('Lesson'), th('Mission'), th('Started', true), th('Passed', true), th('Passed first launch', true), th('Used a hint', true), th('Median launches to pass', true)], d.table.map((t) => h('tr', {}, td(t.title), td(t.lesson ?? 'Optional'), td(NAMES[t.mission]), td(t.started, true), td(t.passed, true), td(t.first_try, true), td(t.hints, true), td(t.median ?? 'None yet', true)))))];
}

function roster(d) {
  const box = h('textarea', { 'aria-label': 'Cadet emails', placeholder: 'one@school.edu\ntwo@school.edu' }), result = h('div', { class: 'group' });
  const codes = (list) => {
    const text = ['email,code', ...list.map((a) => `${a.email},${a.code}`)].join('\n');
    return [h('p', {}, h('strong', {}, `${n(list.length, 'code')} created. `), 'Save them now. They can\'t be shown again.'), h('div', { class: 'filters' }, h('a', { class: 'btn', download: 'falconcode-codes.csv', href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })) }, 'Save as CSV')), table([th('Email'), th('Code')], list.map((a) => h('tr', {}, td(a.email), h('td', {}, h('code', {}, a.code)))))];
  };
  const add = h('button', { class: 'btn primary', onclick: async () => {
    add.disabled = true; add.textContent = 'Creating codes…';
    try { const r = await api('instructor/roster', { emails: box.value }); result.replaceChildren(...(r.added.length ? codes(r.added) : [h('p', {}, 'No new cadets to add.')]), ...(r.existing.length ? [h('p', { class: 'muted' }, `Already enrolled, codes unchanged: ${r.existing.join(', ')}`)] : []), ...(r.invalid.length ? [h('p', { class: 'error' }, `Not valid emails: ${r.invalid.join(', ')}`)] : [])); if (r.added.length) box.value = ''; }
    catch (e) { toast('Codes not created', e.message); }
    add.disabled = false; add.textContent = 'Create codes';
  } }, 'Create codes');
  const sec = h('input', { maxlength: 20, 'aria-label': 'New section name', placeholder: 'M1A' }), em = h('input', { type: 'email', 'aria-label': 'Cadet email', placeholder: 'cadet@school.edu' }), reset = h('div', { class: 'group' });
  return [h('div', { class: 'two' },
    h('section', {}, h('h2', {}, 'Enroll cadets'), h('p', {}, `${n(d.enrolled, 'cadet')} enrolled. Paste emails, one per line. Each new email gets its own code.`), box, h('div', {}, add), result),
    h('div', { style: 'display:grid;gap:36px;align-content:start' },
      h('section', {}, h('h2', {}, 'Sections'), h('p', {}, d.sections.join(', ') || 'No sections yet. Cadets need at least one to register.'), h('form', { class: 'filters', onsubmit: async (e) => { e.preventDefault(); try { await api('instructor/section', { name: sec.value }); draw(); } catch (x) { toast('Section not added', x.message); } } }, sec, h('button', { class: 'btn' }, 'Add section'))),
      h('section', {}, h('h2', {}, 'Replace a lost code'), h('p', {}, 'The old code stops working and the cadet is signed out. Their progress stays.'), h('form', { class: 'filters', onsubmit: async (e) => { e.preventDefault(); try { reset.replaceChildren(...codes([await api('instructor/reset-code', { email: em.value })])); } catch (x) { toast('Code not replaced', x.message); } } }, em, h('button', { class: 'btn' }, 'Replace code')), reset),
      h('section', {}, h('h2', {}, 'Raw data'), h('p', {}, 'Every run, launch and minigame mistake. This file includes cadet emails.'), h('div', {}, h('a', { class: 'btn', href: '/api/instructor/export.csv' }, 'Export CSV')))))];
}

async function draw() {
  let d;
  try { d = await api('instructor/overview?' + new URLSearchParams({ ...f, lesson: f.lesson || 0 })); }
  catch (e) { return e.status === 401 || e.status === 403 ? login(e.status === 403 ? e.message : '') : app.replaceChildren(h('main', {}, h('p', { class: 'error' }, e.message), h('div', {}, h('button', { class: 'btn', onclick: draw }, 'Try again')))); }
  const t = (k, label) => h('button', { 'aria-pressed': String(tab === k), onclick: () => { tab = k; draw(); } }, label);
  app.replaceChildren(h('header', { class: 'top' }, h('span', { class: 'brand' }, 'FalconCode'), h('div', { class: 'tabs' }, t('teach', 'What to teach'), t('roster', 'Roster')), h('a', { class: 'btn small', href: '/' }, 'Play the game'), modeButton(), h('button', { class: 'btn small', onclick: async () => { await api('logout', {}); login(); } }, 'Sign out')),
    d.demo && h('p', { class: 'demo' }, 'Demo data. These cadets and their mistakes are made up.') || '', h('main', {}, tab === 'teach' ? teach(d) : roster(d)));
}
draw();
