// Minigames played in rounds: Sentry (Lesson 12), Relay (Lesson 13) and Autopilot (Lesson 14).
// The rounds themselves live in server/content, next to the lessons they belong to.
import { h, sound } from './ui.js';
import { python } from './python.js';
import { Sparks, arena, calm, color } from './games.js';

export const BAD = '#ff8f86', LINE = '#2c4a75', INK = '#edf1f5', MONO = '"JetBrains Mono"';
const plural = (n, one, many = one + 's') => (n === 1 ? one : many);

// The parts every round-based game shares: the score, the feedback box and moving to the next round.
export function series({ g, perk, done, stat, tip }, { begin, control, field, launch, label }) {
  const misses = [], out = h('div', { class: 'out', 'aria-live': 'polite' }), given = h('div', { class: 'given' });
  let n = 0, missed = 0, busy = false, dead = false;
  const go = h('button', { class: 'btn primary', onclick: () => api.fire() }, label);
  const api = {
    get round() { return g.rounds[n]; }, get dead() { return dead; }, out, misses,
    say: (title, text, bad) => out.replaceChildren(h('div', { class: 'coach' }, h('strong', { class: bad && 'error' }, title), text && h('span', {}, text))),
    lose(title, text, tag, code) { missed++; sound.play('miss'); misses.push({ tag: tag || 'wrong_output', text: code.slice(0, 200) }); api.say(title, text, true); score(); busy = false; go.disabled = false; },
    // A typing mistake is reported but costs nothing.
    typo(r, code) { misses.push({ tag: r.tag || 'other_error', text: code.slice(0, 200) }); const e = r.error; api.say(`${e.type}${e.line ? ` on line ${e.line}` : ''}`, `${/[.!?]$/.test(e.msg) ? e.msg : e.msg + '.'} ${(/Error$/.test(e.type) && tip(r.tag)) || ''} This did not count as a miss.`, true); busy = false; go.disabled = false; },
    win(text) {
      sound.play('win'); const left = Math.max(0, missed - (perk ? 1 : 0));
      if (n === g.rounds.length - 1) { api.say('That was the last round.', text); setTimeout(() => !dead && done({ stars: left <= 1 ? 3 : left <= 3 ? 2 : 1, misses }), 1300); return; }
      const next = h('button', { class: 'btn primary', onclick: () => { n++; start(); } }, 'Next round');
      out.replaceChildren(h('div', { class: 'coach' }, h('strong', {}, 'Round complete.'), h('span', {}, text)), h('div', {}, next)); next.focus({ preventScroll: true });
    },
    async fire() {
      if (busy) return; busy = true; go.disabled = true; field.box.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      try { await launch(api); } catch (e) { if (!dead) api.say(e.message, '', true); busy = false; go.disabled = false; }
    },
  };
  const score = () => stat(`${n + 1} of ${g.rounds.length}`, 'rounds', `${missed}`, plural(missed, 'miss', 'misses'));
  const start = () => { busy = false; go.disabled = false; score(); begin(api, given, n); };
  const el = h('div', { class: 'burn' }, h('div', { class: 'code' }, given, control, h('div', { class: 'runbar' }, h('p', { class: 'muted', style: 'margin-right:auto' }, 'Fewer misses earn more stars.'), go), out), field.box);
  start();
  return { el, stop: () => { dead = true; field.stop(); } };
}

export const typed = (label, placeholder, onEnter) => h('input', { class: 'typed', 'aria-label': label, placeholder, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } } });

export function icon(g, theme, x, y, size, tint, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); g.fillStyle = g.strokeStyle = tint; g.lineWidth = 0.14;
  const shape = (p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); };
  if (theme === 'air') shape([[1, 0], [0.35, 0.16], [-0.1, 0.85], [-0.38, 0.85], [-0.2, 0.2], [-0.62, 0.17], [-0.85, 0.42], [-1, 0.4], [-0.88, 0], [-1, -0.4], [-0.85, -0.42], [-0.62, -0.17], [-0.2, -0.2], [-0.38, -0.85], [-0.1, -0.85], [0.35, -0.16]]);
  else if (theme === 'space') { g.fillRect(-0.3, -0.3, 0.6, 0.6); for (const k of [1, -1]) { g.strokeRect(-0.24, k * 0.72 - 0.28, 0.48, 0.56); g.beginPath(); g.moveTo(0, k * 0.3); g.lineTo(0, k * 0.44); g.stroke(); } shape([[0.3, -0.18], [0.72, 0], [0.3, 0.18]]); }
  else { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.0472; g.lineTo(0.85 * Math.cos(a), 0.85 * Math.sin(a)); } g.closePath(); g.stroke(); shape([[0.5, 0], [-0.25, 0.4], [-0.05, 0], [-0.25, -0.4]]); }
  g.restore();
}

// ---------- Sentry: one Boolean rule, tested against every contact ----------
export function sentry(o) {
  const { theme } = o.g, sparks = new Sparks();
  let rows = [], want = [], got = null, sweep = 0, after = null, t = 0, s;
  const rule = typed('Your rule', 'Type a rule', () => s.fire()), list = h('ul', { class: 'sr' });
  const field = arena((g, w, H, dt) => {
    t += calm ? 0 : dt;
    const cols = w > 600 ? 3 : 2, lines = Math.ceil(rows.length / cols), cw = w / cols, ch = H / lines, tight = ch < 118;
    g.strokeStyle = LINE; g.lineWidth = 1; for (let r = 80; r < Math.hypot(w, H); r += 80) { g.beginPath(); g.arc(w / 2, H, r, Math.PI, 0); g.stroke(); }
    if (got && sweep < 1) {
      sweep = Math.min(1, sweep + dt / (calm ? 0.3 : 1.5)); const x = sweep * w, k = g.createLinearGradient(x - 130, 0, x, 0);
      k.addColorStop(0, 'transparent'); k.addColorStop(1, color('--screen-accent')); g.globalAlpha = 0.35; g.fillStyle = k; g.fillRect(x - 130, 0, 130, H); g.globalAlpha = 1;
      if (sweep === 1) after?.();
    }
    rows.forEach((r, i) => {
      const inRow = Math.floor(i / cols) === lines - 1 ? rows.length - cols * (lines - 1) : cols;
      const x = ((i % cols) + 0.5) * (w / inRow) + 6 * Math.sin(t * 0.7 + i * 2), y = (Math.floor(i / cols) + (tight ? 0.27 : 0.32)) * ch + 4 * Math.sin(t + i), seen = got && sweep * w >= x;
      const flag = seen && got[i], wrong = seen && got[i] !== want[i];
      icon(g, theme, x, y, tight ? 15 : 21, flag ? color('--screen-accent') : '#b4c3d8', theme === 'air' ? 0.12 * Math.sin(t + i) : 0);
      if (flag) { g.strokeStyle = color('--screen-accent'); g.lineWidth = 2; const q = tight ? 23 : 32; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(x + a * q, y + b * (q - 10)); g.lineTo(x + a * q, y + b * q); g.lineTo(x + a * (q - 10), y + b * q); g.stroke(); } }
      g.textAlign = 'center'; g.font = `400 14px ${MONO}`; g.fillStyle = INK; let ty = y + (tight ? 35 : 52);
      for (const [k, v] of Object.entries(r)) { g.fillText(`${k} ${typeof v === 'string' ? `"${v}"` : v}`, x, ty); ty += 18; }
      if (wrong) { g.font = '600 14px Barlow'; g.fillStyle = BAD; g.fillText(want[i] ? 'Missed' : 'False alarm', x, ty); }
    });
    sparks.draw(g, dt);
  });
  const words = (r) => Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ');
  s = series(o, {
    field, label: 'Test the rule',
    control: h('div', { class: 'entry' }, h('label', {}, h('span', {}, 'Flag a contact if'), rule), list),
    begin(q, given, n) {
      rows = q.round.rows; want = q.round.want; got = null; sweep = 0; rule.value = '';
      given.replaceChildren(h('h2', {}, `Round ${n + 1}`), h('p', { class: 'goal' }, q.round.rule), h('p', { class: 'muted' }, 'Variables: ', h('code', {}, Object.keys(rows[0]).join(', '))));
      list.replaceChildren(...rows.map((r, i) => h('li', {}, `Contact ${i + 1}: ${words(r)}`)));
      q.say('Write your rule, then test it.', 'It is an expression that is True or False, so leave out if and the colon.'); setTimeout(() => rule.focus({ preventScroll: true }), 40);
    },
    async launch(q) {
      const text = rule.value.trim(); if (!text) throw new Error('Type a rule first.');
      if (/^if\b|:$/.test(text)) throw new Error('Leave out if and the colon. Type only the part that is True or False.');
      const r = await python.play(text, { game: 'sentry', rows }); if (q.dead) return;
      if (r.error) return q.typo(r, text);
      if (!r.values) return q.typo({ error: { type: r.error?.type || 'Stopped', msg: 'Your rule took too long.' } }, text);
      got = r.values; sweep = 0; q.say('Testing every contact…');
      after = () => {
        after = null; const bad = rows.findIndex((_, i) => got[i] !== want[i]);
        if (bad < 0) return q.win(`Your rule was right for all ${rows.length} contacts.`);
        // If only contacts sitting exactly on a limit are wrong, the comparison is off by the equals sign.
        const limits = (q.round.rule.match(/\d+/g) || []).map(Number), edge = rows.every((x, i) => got[i] === want[i] || Object.values(x).some((v) => limits.includes(v)));
        const both = / and |both/.test(q.round.rule), either = / or that |, or /.test(q.round.rule);
        const [tag, tip] = edge ? ['boundary', 'Look at the contacts right on the limit. Does the rule include that number?'] : both || either ? ['logical_operator', both ? 'Both parts have to be True.' : 'One part is enough.'] : ['wrong_output', 'Compare your rule with the instruction again.'];
        q.lose(want[bad] ? 'Your rule missed a contact.' : 'Your rule raised a false alarm.', `Contact with ${words(rows[bad])} ${want[bad] ? 'should be flagged' : 'should be left alone'}. ${tip}`, tag, text);
      };
    },
  });
  // series() starts before it returns, so give the Enter key its own way in.
  s.fire = () => s.el.querySelector('.runbar .btn.primary').click();
  return s;
}

// ---------- Relay: put function calls inside each other to reach the goal ----------
export function relay(o) {
  const sparks = new Sparks(); let steps = [], k = 0, after = null, start = 0, goal = 0, limit = 1, end = null, s;
  const expr = typed('Your expression', 'Type a function call', () => s.fire()), tiles = h('div', { class: 'tiles' });
  const box = (g, x, y, w, hh, line, fill = '#10294d') => { g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y - hh / 2, w, hh, 6); g.fill(); g.stroke(); };
  const field = arena((g, w, H, dt) => {
    if (after && k < steps.length + 1) { k = Math.min(steps.length + 1, k + dt * (calm ? 6 : 1.5)); if (k === steps.length + 1) { const f = after; after = null; f(); } }
    const n = limit + 2, gap = H / (n + 0.4), y = (i) => gap * (i + 0.7), bw = Math.min(330, w - 60), bh = Math.min(62, gap * 0.62), cx = w / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = LINE; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, y(0)); g.lineTo(cx, y(n - 1)); g.stroke();
    if (k > 0) { g.strokeStyle = color('--screen-accent'); g.beginPath(); g.moveTo(cx, y(0)); g.lineTo(cx, y(0) + (y(n - 1) - y(0)) * Math.min(1, end ? k / (steps.length + 1) : (Math.min(k, steps.length)) / (n - 1))); g.stroke(); }
    const word = (t, x, yy, size, c = INK) => { g.fillStyle = c; g.font = `600 ${size}px ${MONO}`; g.fillText(t, x, yy); };
    const tag = (t, x, yy) => { g.fillStyle = '#b4c3d8'; g.font = '500 14px Barlow'; g.fillText(t, x, yy); };
    box(g, cx, y(0), 130, bh, color('--screen-accent')); tag('Start', cx, y(0) - bh * 0.24); word(start, cx, y(0) + bh * 0.16, 21);
    for (let i = 0; i < limit; i++) {
      const st = steps[i], on = st && k >= i + 0.6, bad = on && st.value === 'None';
      box(g, cx, y(i + 1), bw, bh, on ? (bad ? BAD : color('--screen-accent')) : LINE, on ? '#10294d' : '#0a2040');
      if (on) word(`${st.name}(${st.args}) → ${st.value}`, cx, y(i + 1), w < 420 ? 16 : 19, bad ? BAD : INK); else tag(`Call ${i + 1}`, cx, y(i + 1));
    }
    const hit = end === 'win' && k >= steps.length + 1; box(g, cx, y(n - 1), 130, bh, hit ? color('--screen-accent') : '#6f8cb3'); tag('Goal', cx, y(n - 1) - bh * 0.24); word(goal, cx, y(n - 1) + bh * 0.16, 21);
    g.textBaseline = 'alphabetic'; sparks.draw(g, dt);
    if (hit && !sparks.done) { sparks.done = true; sparks.add(cx, y(n - 1), color('--screen-accent'), 40); }
  });
  s = series(o, {
    field, label: 'Send it through',
    control: h('div', { class: 'entry' }, h('label', {}, h('span', {}, 'result ='), expr), h('p', { class: 'muted' }, 'Select a function to wrap it around what you have.'), tiles),
    begin(q, given, n) {
      const r = q.round; ({ start, goal, limit } = r); steps = []; k = 0; end = null; after = null; sparks.done = false; expr.value = '';
      given.replaceChildren(h('h2', {}, `Round ${n + 1}: turn ${start} into ${goal}`), h('p', { class: 'goal' }, `Use at most ${limit} ${plural(limit, 'call')}. The only number you may type is ${start}.`), h('div', { class: 'defs' }, r.functions.map((f) => h('pre', {}, f.code))));
      tiles.replaceChildren(...r.functions.map((f) => h('button', { class: 'btn small', onclick: () => { const two = f.code.includes('a, b'), now = expr.value.trim() || String(start); expr.value = `${f.name}(${now}${two ? ', ' : ''})`; expr.focus(); const at = expr.value.length - 1; expr.setSelectionRange(at, at); } }, `${f.name}( )`)), h('button', { class: 'btn small', onclick: () => { expr.value = ''; expr.focus(); } }, 'Clear'));
      q.say('Build the call, then send it through.', 'Python runs the inside call first. Its result goes into the call around it.'); setTimeout(() => expr.focus({ preventScroll: true }), 40);
    },
    async launch(q) {
      const text = expr.value.trim(); if (!text) throw new Error('Type a function call first.');
      const r = await python.play(text, { game: 'relay', round: q.round }); if (q.dead) return;
      steps = r.steps || []; k = 0; end = r.error || r.value !== goal ? 'miss' : 'win'; sparks.done = false;
      const tell = () => {
        if (r.error && r.tag !== 'print_vs_return' && r.tag !== 'missing_return') return q.typo(r, text);
        if (r.error) return q.lose(r.tag === 'print_vs_return' ? 'The result is None.' : 'A function got None.', 'A function that prints but has no return gives back None. Choose functions that return a value.', r.tag, text);
        if (r.value === goal) return q.win(`${text} gives ${goal}.`);
        q.lose(`That gives ${r.value}, not ${goal}.`, 'Follow the steps from top to bottom. Try another order or another function.', r.tag, text);
      };
      if (steps.length) { q.say('Running the calls…'); after = tell; } else tell();
    },
  });
  s.fire = () => s.el.querySelector('.runbar .btn.primary').click();
  return s;
}

// ---------- Autopilot: a loop that steers to the goal on two maps ----------
export function autopilot(o) {
  const { theme } = o.g, { editor } = o, sparks = new Sparks(); let boards = [], runs = null, at = 0, i = 0, after = null, wait = 0, t = 0;
  const field = arena((g, w, H, dt) => {
    t += dt; if (!boards.length) return;
    const wide = w > H * 1.15, pw = wide ? w / 2 : w, ph = wide ? H : H / 2;
    if (after) {
      const p = runs[at].path;
      if (i < p.length - 1) i = Math.min(p.length - 1, i + dt * (calm ? 60 : Math.max(9, p.length / 4))); else if ((wait += dt) > 0.5) { if (at === 0 && runs[0].end === 'goal') { at = 1; i = wait = 0; } else { const f = after; after = null; f(); } }
    }
    boards.forEach((b, n) => {
      const cols = b.map[0].length, rows = b.map.length, c = Math.min((pw - 40) / cols, (ph - 64) / rows, 62), x0 = (wide ? n * pw : 0) + (pw - c * cols) / 2, y0 = (wide ? 0 : n * ph) + 34 + (ph - 44 - c * rows) / 2, X = (v) => x0 + (v + 0.5) * c, Y = (v) => y0 + (v + 0.5) * c;
      g.font = '600 15px Barlow'; g.textAlign = 'center'; g.fillStyle = '#b4c3d8'; g.fillText(`Map ${n + 1}${runs && (n < at || (n === at && !after)) ? (runs[n].end === 'goal' ? ': reached' : ': not reached') : ''}`, x0 + (c * cols) / 2, y0 - 14);
      b.map.forEach((row, y) => [...row].forEach((q, x) => {
        g.fillStyle = q === '#' ? '#0a2040' : '#16315a'; g.beginPath(); g.roundRect(x0 + x * c + 1.5, y0 + y * c + 1.5, c - 3, c - 3, 4); g.fill();
        if (q === '#') { g.strokeStyle = '#1c3a68'; g.lineWidth = 1; g.beginPath(); for (let d = 0.25; d < 1; d += 0.25) { g.moveTo(x0 + (x + d) * c, y0 + y * c + 4); g.lineTo(x0 + x * c + 4, y0 + (y + d) * c); } g.stroke(); }
        if (q === 'G') { g.strokeStyle = color('--screen-accent'); g.lineWidth = 3; g.beginPath(); g.arc(X(x), Y(y), c * (0.3 + (calm ? 0 : 0.05 * Math.sin(t * 4))), 0, 6.3); g.stroke(); g.fillStyle = color('--screen-accent'); g.beginPath(); g.arc(X(x), Y(y), c * 0.09, 0, 6.3); g.fill(); }
      }));
      const p = runs && n <= at ? runs[n].path : null, f = p ? (n < at ? p.length - 1 : i) : 0, a = p ? p[Math.floor(f)] : [b.map.find((r) => r.includes('S')).indexOf('S'), b.map.findIndex((r) => r.includes('S')), b.face], z = p?.[Math.min(p.length - 1, Math.floor(f) + 1)] || a, e = f % 1;
      if (p) { g.strokeStyle = color('--screen-accent'); g.globalAlpha = 0.55; g.lineWidth = 3; g.beginPath(); p.slice(0, Math.floor(f) + 1).forEach(([x, y]) => g.lineTo(X(x), Y(y))); g.lineTo(X(a[0] + (z[0] - a[0]) * e), Y(a[1] + (z[1] - a[1]) * e)); g.stroke(); g.globalAlpha = 1; }
      let turn = z[2] - a[2]; if (turn === 3) turn = -1; if (turn === -3) turn = 1;
      const px = X(a[0] + (z[0] - a[0]) * e), py = Y(a[1] + (z[1] - a[1]) * e); icon(g, theme, px, py, c * 0.36, runs && n === at && !after && runs[n].end !== 'goal' ? BAD : '#fff', (a[2] + turn * e) * Math.PI / 2);
      if (sparks.want === n) { sparks.want = null; sparks.add(px, py, runs[n].end === 'goal' ? color('--screen-accent') : BAD, 34); }
    });
    sparks.draw(g, dt);
  });
  const tips = {
    wall: ['Blocked.', 'The program moved forward when the way was not clear.'], short: ['The program ended early.', 'It stopped before the goal. Check when the loop ends.'],
    moves: ['Still going after 400 moves.', 'The loop never reaches the goal. Check what changes each time around.'], stuck: ['The loop never ends.', 'Nothing inside the loop changes its condition. Move or turn inside it.'],
  };
  const s = series(o, {
    field, label: 'Run on both maps', control: h('div', { class: 'edit' }, editor.getWrapperElement()),
    begin(q, given, n) {
      boards = q.round.boards; runs = null; at = 0; i = 0; after = null; editor.setValue(q.round.start);
      given.replaceChildren(h('h2', {}, `Round ${n + 1}: ${q.round.title}`), h('p', { class: 'goal' }, q.round.text));
      q.say('Write your program, then run it.', 'One program has to work on both maps.'); setTimeout(() => editor.refresh(), 30);
    },
    async launch(q) {
      const src = editor.getValue(), r = await python.play(src, { game: 'autopilot', boards }); if (q.dead) return;
      if (!Array.isArray(r)) return q.lose(...tips.stuck, 'infinite_loop', src);
      if (r[0].error) { runs = null; return q.typo(r[0], src); }
      runs = r; at = 0; i = 0; wait = 0; q.say('Running map 1, then map 2…');
      after = () => {
        sparks.want = at; const x = runs[at]; if (x.end === 'goal') return q.win('One program, two maps.');
        if (x.error) return q.typo(x, src);
        const once = x.end === 'short' && !/^\s*while\b/m.test(src), [title, text] = once ? [tips.short[0], 'Without a loop, each line runs only once. An if runs once too. Use while to repeat.'] : tips[x.end]; q.lose(`Map ${at + 1}: ${title}`, text + (at ? ' It worked on map 1, so look for a number that only fits that map.' : ''), x.tag, src);
      };
    },
  });
  return s;
}
