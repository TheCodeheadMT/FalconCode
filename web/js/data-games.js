// Minigames for the data lessons: Trace (Lesson 17), Logbook (18), Lights (19), Decoder (20) and Analyst (21).
import { h } from './ui.js';
import { python } from './python.js';
import { Sparks, arena, calm, color } from './games.js';
import { BAD, INK, LINE, MONO, icon, series, typed } from './rounds.js';

const DIM = '#b4c3d8', CARD = '#10294d', DARK = '#0a2040';
const text = (g, t, x, y, size, c = INK, font = MONO, weight = 500) => { g.fillStyle = c; g.font = `${weight} ${size}px ${font}`; g.fillText(t, x, y); };
const card = (g, x, y, w, hh, line, fill = CARD, r = 6) => { g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, hh, r); g.fill(); g.stroke(); };
// The largest text size, up to max, that fits in w. JetBrains Mono letters are 0.6 em wide.
const fits = (len, w, max) => Math.max(8, Math.min(max, w / (len * 0.61 || 1)));
const quote = (v) => (typeof v === 'string' ? `'${v}'` : String(v));   // the way Python shows it
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const show = (v) => (typeof v === 'string' ? `"${v}"` : String(v));
// The drawing is hidden from screen readers, so say what it shows.
const spoken = (t) => h('p', { class: 'sr' }, t);
const focusSoon = (el) => setTimeout(() => el.focus({ preventScroll: true }), 40);
// series() starts before it returns, so the Enter key presses the button.
const press = (s) => s.el.querySelector('.runbar .btn.primary').click();
const heading = (given, n, title, goal, ...rest) => given.replaceChildren(...[h('h2', {}, `Round ${n + 1}: ${title}`), h('p', { class: 'goal' }, goal), ...rest].filter(Boolean));

// ---------- Trace: predict what a short program prints, then watch the list change ----------
export function trace(o) {
  const { theme } = o.g, sparks = new Sparks(); let lines = [], steps = null, k = 0, after = null, printed = '', right = false, s;
  const reply = typed('What the program prints', 'Type what it prints', () => press(s));
  const cells = (g, list, x, y, w, hh, hot) => {
    const c = Math.min(w / Math.max(3, list.length), 150), x0 = x + (w - c * list.length) / 2;
    list.forEach((v, i) => {
      const fresh = hot && !hot.includes(JSON.stringify(v)), t = show(v);
      card(g, x0 + i * c + 4, y, c - 8, hh, fresh ? color('--screen-accent') : LINE); text(g, t, x0 + (i + 0.5) * c, y + hh / 2 + 6, fits(t.length, c - 20, 19)); text(g, i, x0 + (i + 0.5) * c, y + hh + 20, 15, color('--screen-accent'));
    });
    if (!list.length) text(g, 'empty', x + w / 2, y + hh / 2 + 6, 17, DIM);
  };
  const field = arena((g, w, H, dt) => {
    const n = lines.length, rowH = Math.min(40, H * 0.4 / n), pad = Math.max(16, (w - 640) / 2), top = 22;
    if (steps && k < n + 0.6) { k = Math.min(n + 0.6, k + dt * (calm ? 5 : 1.15)); if (k >= n + 0.6 && after) { const f = after; after = null; f(); } }
    const at = steps ? Math.min(n - 1, Math.floor(k)) : -1; g.textAlign = 'left';
    lines.forEach((t, i) => {
      const y = top + i * rowH; if (i === at) { g.fillStyle = '#2c4a75'; g.fillRect(pad - 8, y, w - 2 * pad + 16, rowH - 4); g.fillStyle = color('--screen-accent'); g.fillRect(pad - 8, y, 4, rowH - 4); }
      text(g, i + 1, pad + 4, y + rowH * 0.62, 14, '#8ba0bd'); text(g, t, pad + 30, y + rowH * 0.62, fits(t.length, w - 2 * pad - 36, 18), i <= at || at < 0 ? INK : DIM);
    });
    const y = top + n * rowH + 40, room = H - y - 80; g.textAlign = 'center';
    if (!steps) { icon(g, theme, w / 2, y + room * 0.3, 26, '#5c7aa3', 0); text(g, 'The list appears here when you run it.', w / 2, y + room * 0.3 + 56, 16, DIM, 'Barlow'); }
    else {
      const all = Object.entries(steps[at].lists), old = at ? steps[at - 1].lists : {};
      for (const [name, list] of all.slice(0, 1)) {
        const was = old[name];
        if (list.some(Array.isArray)) { const hh = Math.min(48, room / list.length - 28); list.forEach((r, i) => { g.textAlign = 'right'; text(g, `row ${i}`, w * 0.2, y + i * (hh + 28) + hh / 2 + 5, 15, DIM, 'Barlow'); g.textAlign = 'center'; cells(g, r, w * 0.22, y + i * (hh + 28), w * 0.6, hh, was?.[i]?.map((v) => JSON.stringify(v))); }); }
        else { text(g, name, w / 2, y, 18, DIM); cells(g, list, 16, y + 18, w - 32, Math.min(70, room * 0.45), was?.map((v) => JSON.stringify(v))); }
      }
      if (k >= n - 0.4) { const t = `Prints ${printed}`; text(g, t, w / 2, H - 26, fits(t.length, w - 40, 22), right ? color('--screen-accent') : BAD, MONO, 600); if (sparks.want) { sparks.want = false; if (right) sparks.add(w / 2, H - 34, color('--screen-accent'), 40); } }
    }
    sparks.draw(g, dt);
  });
  s = series(o, {
    field, label: 'Run it', control: h('div', { class: 'entry' }, h('label', {}, h('span', {}, 'It prints'), reply)),
    begin(q, given, n) {
      lines = q.round.code.split('\n'); steps = null; k = 0; after = null; reply.value = '';
      heading(given, n, q.round.title, 'What does this program print?', h('pre', { class: 'program' }, q.round.code));
      q.say('Work it out first, then run it.', 'Go line by line and keep track of what the list holds. Quotation marks are optional.'); focusSoon(reply);
    },
    async launch(q) {
      const got = reply.value.trim(); if (!got) throw new Error('Type what you think it prints.');
      const r = await python.play(got, { game: 'trace', round: q.round }); if (q.dead) return;
      ({ steps, printed, right } = r); k = 0; sparks.want = true; q.say('Running it one line at a time…');
      after = () => (right ? q.win(`It prints ${printed}.`) : q.lose(`It prints ${printed}, not ${got}.`, o.tip(r.tag), r.tag, got));
    },
  });
  return s;
}

// ---------- Logbook: fill in the blank so the file or the screen comes out right ----------
export function logbook(o) {
  const sparks = new Sparks(); let r = null, result = null, k = 0, after = null, s;
  const blank = typed('What goes in the blank', 'Fill in the blank', () => press(s)), code = h('pre', { class: 'program' });
  const rows = (t) => { const x = (t || '').split('\n'); while (x.length && !x.at(-1).trim()) x.pop(); return x; };
  const page = (g, x, y, w, hh, title, list, line, shown = Infinity) => {
    card(g, x, y, w, hh, line, '#e9edf1', 5); g.fillStyle = '#cfd7df'; g.beginPath(); g.roundRect(x, y, w, 34, [5, 5, 0, 0]); g.fill(); g.textAlign = 'left'; text(g, title, x + 14, y + 23, 16, '#1c2630', 'Barlow', 600);
    let left = shown; const gap = Math.min(30, (hh - 50) / Math.max(4, list.length));
    list.forEach((t, i) => { const yy = y + 58 + i * gap; g.strokeStyle = '#c6d0da'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 14, yy + 7); g.lineTo(x + w - 14, yy + 7); g.stroke(); const part = t.slice(0, Math.max(0, left)); left -= t.length + 1; text(g, part, x + 14, yy, fits(t.length, w - 28, 17), '#16202a'); });
    if (!list.length) text(g, 'Empty', x + 14, y + 60, 16, '#5a6875', 'Barlow');
  };
  const field = arena((g, w, H, dt) => {
    if (!r) return;
    const name = Object.keys(r.goal || r.files)[0], screen = !!r.screen, goal = r.screen || r.goal[name], wide = w > 560, gap = 24, pw = wide ? (w - gap * 3) / 2 : w - gap * 2, ph = Math.min(260, (H - 90) / 2 - (wide ? 0 : 20));
    const got = result ? rows(screen ? result.printed : result.files[name]) : null, total = got ? got.join('\n').length + 8 : 0;
    if (after) { k = Math.min(total, k + dt * (calm ? 400 : 26)); if (k >= total) { const f = after; after = null; f(); } }
    const done = got && k >= total, ok = done && result.right, y1 = 20, y2 = y1 + ph + 30;
    page(g, gap, y1, pw, ph, `${Object.keys(r.files)[0]} before`, rows(Object.values(r.files)[0]), LINE);
    page(g, wide ? gap * 2 + pw : gap, wide ? y1 : y2, pw, ph, screen ? 'Goal: the screen shows' : `Goal: ${name} holds`, goal, color('--screen-accent'));
    if (got || wide) { const yy = wide ? y2 : y1, x = wide ? (w - pw) / 2 : gap; page(g, x, yy, pw, ph, screen ? 'Your screen' : `${name} after`, got || [], done ? (ok ? color('--screen-accent') : BAD) : LINE, got ? k : 0); if (sparks.want && done) { sparks.want = false; if (ok) sparks.add(x + pw / 2, yy + ph / 2, color('--screen-accent'), 44); } }
    sparks.draw(g, dt);
  });
  s = series(o, {
    field, label: 'Run it', control: h('div', { class: 'entry' }, h('label', {}, h('span', {}, 'The blank is'), blank)),
    begin(q, given, n) {
      r = q.round; result = null; k = 0; after = null; blank.value = ''; const [a, b] = r.code.split('____');
      code.replaceChildren(a, h('mark', {}, '____'), b); heading(given, n, r.title, r.text, code, spoken([...Object.entries(r.files).map(([f, t]) => `${f} holds: ${rows(t).join('; ') || 'nothing'}.`), r.screen ? `The screen should show: ${r.screen.join('; ')}.` : Object.entries(r.goal).map(([f, l]) => `${f} should hold: ${l.join('; ')}.`).join(' ')].join(' ')));
      q.say('Fill in the blank, then run it.', 'If your answer is text, such as a mode or a separator, put it in quotes.'); focusSoon(blank);
    },
    async launch(q) {
      const got = blank.value.trim(); if (!got) throw new Error('Fill in the blank first.');
      const x = await python.play(got, { game: 'logbook', round: r }); if (q.dead) return;
      if (x.error && (x.slip || !x.files)) return q.typo(x, got);
      result = x; k = 0; sparks.want = true; q.say('Running it…');
      after = () => (x.right ? q.win('It came out exactly right.') : q.lose(x.error ? `${x.error.type}: ${x.error.msg}` : x.why, o.tip(x.tag), x.tag, got));
    },
  });
  return s;
}

// ---------- Lights: a for loop that turns on the marked lights in order ----------
export function lights(o) {
  const { editor } = o, { theme } = o.g, sparks = new Sparks(); let r = null, lit = null, k = 0, after = null, t = 0;
  const same = (a, b) => a && b && a.every((v, i) => v === b[i]);
  const field = arena((g, w, H, dt) => {
    t += calm ? 0 : dt; if (!r) return;
    const grid = r.shape.length === 2, [rows, cols] = grid ? r.shape : w > 900 ? [1, r.shape[0]] : [2, r.shape[0] / 2], n = lit?.length || 0;
    if (after) { k = Math.min(n, k + dt * (calm ? 60 : Math.max(5, n / 3))); if (k >= n) { const f = after; after = null; f(); } }
    const left = grid ? 44 : 20, c = Math.min((w - left - 20) / cols, (H - 90) / rows / (grid ? 1 : 1.5), 92), ch = c * (grid ? 1 : 1.5), x0 = left + (w - left - 20 - c * cols) / 2, y0 = (H - ch * rows) / 2 + 8, on = Math.floor(k);
    g.textAlign = 'center';
    if (grid) { for (let i = 0; i < cols; i++) text(g, i, x0 + (i + 0.5) * c, y0 - 14, 16, DIM); for (let i = 0; i < rows; i++) text(g, i, x0 - 18, y0 + (i + 0.55) * ch, 16, DIM); }
    else { g.strokeStyle = LINE; g.lineWidth = 2; g.setLineDash([14, 12]); for (let q = 0; q < rows; q++) { g.beginPath(); g.moveTo(x0, y0 + (q + 0.42) * ch); g.lineTo(x0 + c * cols, y0 + (q + 0.42) * ch); g.stroke(); } g.setLineDash([]); }
    for (let i = 0; i < rows * cols; i++) {
      const row = Math.floor(i / cols), col = i % cols, id = grid ? [row, col] : [i], x = x0 + (col + 0.5) * c, y = y0 + (row + (grid ? 0.5 : 0.42)) * ch, rad = c * 0.27;
      const step = lit ? lit.findIndex((v, q) => q < on && same(v, id)) : -1, want = r.want.findIndex((v) => same(v, id)), hit = step >= 0, bad = hit && !same(r.want[step], id);
      g.fillStyle = DARK; g.beginPath(); g.arc(x, y, rad * 1.28, 0, 6.3); g.fill();
      if (hit) { const gl = g.createRadialGradient(x, y, 0, x, y, rad * 2.1), tint = bad ? BAD : color('--screen-accent'); gl.addColorStop(0, tint); gl.addColorStop(1, 'transparent'); g.globalAlpha = 0.5; g.fillStyle = gl; g.beginPath(); g.arc(x, y, rad * 2.1, 0, 6.3); g.fill(); g.globalAlpha = 1; g.fillStyle = tint; g.beginPath(); g.arc(x, y, rad, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, rad * 0.45, 0, 6.3); g.fill(); }
      else { g.fillStyle = '#2c4a75'; g.beginPath(); g.arc(x, y, rad, 0, 6.3); g.fill(); }
      if (want >= 0) { g.strokeStyle = hit && !bad ? '#fff' : color('--screen-accent'); g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, rad * (1.28 + (hit ? 0 : 0.06 * Math.sin(t * 3 + want * 0.5))), 0, 6.3); g.stroke(); if (!hit && c > 40) text(g, want + 1, x, y + 5, Math.min(16, c * 0.26), DIM, 'Barlow', 600); }
      if (!grid) text(g, i, x, y + rad * 1.28 + 22, Math.min(18, c * 0.34), want >= 0 ? INK : '#8ba0bd');
    }
    if (lit && on > 0 && on <= n && after) { const [a, b] = lit[on - 1], row = grid ? a : Math.floor(a / cols), col = grid ? b : a % cols; if (row >= 0 && row < rows && col >= 0 && col < cols) icon(g, theme, x0 + (col + 0.5) * c, y0 + (row + (grid ? 0.5 : 0.42)) * ch - c * 0.52, c * 0.17, '#fff', 0); }
    if (sparks.want) { sparks.want = false; for (const v of r.want) { const row = grid ? v[0] : Math.floor(v[0] / cols), col = grid ? v[1] : v[0] % cols; sparks.add(x0 + (col + 0.5) * c, y0 + (row + 0.42) * ch, color('--screen-accent'), 7); } }
    text(g, 'Rings mark the goal. Numbers show the order.', w / 2, H - 14, Math.min(15, (w - 16) / 21), DIM, 'Barlow'); sparks.draw(g, dt);
  });
  return series(o, {
    field, label: 'Run it', control: h('div', { class: 'edit' }, editor.getWrapperElement()),
    begin(q, given, n) {
      r = q.round; lit = null; k = 0; after = null; editor.setValue(r.start); heading(given, n, r.title, r.text);
      q.say('Write your loop, then run it.', r.shape.length === 2 ? 'light(row, col) turns on one light. Both numbers start at 0.' : 'light(n) turns on light number n.'); setTimeout(() => editor.refresh(), 30);
    },
    async launch(q) {
      const src = editor.getValue(), x = await python.play(src, { game: 'lights', round: r }); if (q.dead) return;
      if (x.error?.type === 'Stopped') return q.lose('The program never stops.', 'Check for a loop that has no end.', 'infinite_loop', src);
      if (x.error) return q.typo(x, src);
      lit = x.lit; k = 0; q.say('Turning on the lights…');
      after = () => {
        if (x.right) { sparks.want = true; return q.win(`${lit.length} lights, all in the right order.`); }
        const i = lit.findIndex((v, z) => !same(v, r.want[z])), name = (v) => v.join(', ');
        const what = !lit.length ? 'No lights came on.' : i < 0 ? `It stopped early, after light ${name(lit.at(-1))}.` : i >= r.want.length ? `It kept going, to light ${name(lit[i])}.` : `Light ${i + 1} in the order should be ${name(r.want[i])}, but it was ${name(lit[i])}.`;
        q.lose(what, o.tip(x.tag), x.tag, src);
      };
    },
  });
}

// ---------- Decoder: one expression that pulls the right value out of every line ----------
export function decoder(o) {
  const { theme } = o.g, sparks = new Sparks(); let r = null, values = null, k = 0, after = null, t = 0, s;
  const expr = typed('Your expression', 'Type an expression that uses line', () => press(s));
  const field = arena((g, w, H, dt) => {
    t += calm ? 0 : dt; if (!r) return;
    const n = r.lines.length, narrow = w < 520, gap = Math.min(110, (H - 40) / n), hh = Math.min(narrow ? 40 : 58, gap * 0.62), y0 = (H - gap * n) / 2 + (gap - hh) / 2, lw = narrow ? w * 0.52 : w * 0.46, rw = narrow ? w * 0.28 : w * 0.26, xr = w - rw - 16;
    if (after) { k = Math.min(n, k + dt * (calm ? 8 : 2)); if (k >= n) { const f = after; after = null; f(); } }
    r.lines.forEach((line, i) => {
      const y = y0 + i * gap, v = values?.[i], on = v && k > i + 0.55, p = v ? Math.min(1, Math.max(0, k - i)) : 0, tint = on ? (v.ok ? color('--screen-accent') : BAD) : LINE, mid = y + hh / 2;
      card(g, 16, y, lw, hh, p > 0 && !on ? color('--screen-accent') : LINE); g.textAlign = 'left'; text(g, line, 30, mid + 6, fits(line.length, lw - 28, 19));
      g.strokeStyle = LINE; g.lineWidth = 3; g.beginPath(); g.moveTo(16 + lw, mid); g.lineTo(xr, mid); g.stroke();
      if (p > 0) { const x = 16 + lw + (xr - 16 - lw) * p; g.strokeStyle = tint === LINE ? color('--screen-accent') : tint; g.beginPath(); g.moveTo(16 + lw, mid); g.lineTo(x, mid); g.stroke(); if (p < 1) icon(g, theme, x, mid, 13, '#fff', 0); }
      card(g, xr, y, rw, hh, tint, on ? CARD : DARK); g.textAlign = 'center'; const goal = quote(r.want[i]), label = on ? cut(v.show, 22) : goal;
      text(g, label, xr + rw / 2, mid + 6, fits(label.length, rw - 16, 19), on ? (v.ok ? INK : BAD) : '#8ba0bd'); if (!on && !narrow) text(g, 'Goal', xr + rw / 2, y - 6, 14, DIM, 'Barlow');
      if (on && !v.ok && !narrow) text(g, `Goal: ${goal}`, xr + rw / 2, y + hh + 18, 14, DIM, 'Barlow');
    });
    if (sparks.want) { sparks.want = false; r.lines.forEach((_, i) => sparks.add(xr + rw / 2, y0 + i * gap + hh / 2, color('--screen-accent'), 14)); }
    sparks.draw(g, dt);
  });
  s = series(o, {
    field, label: 'Test it', control: h('div', { class: 'entry' }, h('label', {}, h('span', {}, 'value ='), expr)),
    begin(q, given, n) {
      r = q.round; values = null; k = 0; after = null; expr.value = '';
      heading(given, n, r.title, r.text, h('p', { class: 'muted' }, 'The variable ', h('code', {}, 'line'), ' holds one line at a time. The first one is ', h('code', {}, `"${r.lines[0]}"`), '.'), spoken(r.lines.map((l, i) => `Line ${i + 1} is ${l}. Goal: ${r.want[i]}.`).join(' ')));
      q.say('Write the expression, then test it.', 'Split the line first. Then pick a part by its index.'); focusSoon(expr);
    },
    async launch(q) {
      const src = expr.value.trim(); if (!src) throw new Error('Type an expression first.');
      const x = await python.play(src, { game: 'decoder', round: r }); if (q.dead) return;
      if (x.error || !x.values) return q.typo(x.error ? x : { error: { type: 'Stopped', msg: 'That took too long.' } }, src);
      values = x.values; k = 0; q.say('Reading every line…');
      after = () => { const bad = values.findIndex((v) => !v.ok); if (bad < 0) { sparks.want = true; return q.win(`Right for all ${values.length} lines.`); } q.lose(`Line ${bad + 1} came out wrong.`, `${values[bad].why} ${o.tip(x.tag) || ''}`, x.tag, src); };
    },
  });
  return s;
}

// ---------- Analyst: one function that answers a question about two tables ----------
export function analyst(o) {
  const { editor } = o, sparks = new Sparks(); let r = null, values = null, k = 0, after = null;
  const field = arena((g, w, H, dt) => {
    if (!r) return;
    const wide = w > H * 0.95 && w > 560, pw = wide ? w / 2 : w, ph = wide ? H : H / 2, span = 1.6;
    if (after) { k = Math.min(2 * span, k + dt * (calm ? 6 : 1)); if (k >= 2 * span) { const f = after; after = null; f(); } }
    r.sets.forEach((rows, n) => {
      const x0 = (wide ? n * pw : 0) + 18, y0 = (wide ? 0 : n * ph) + 20, tw = pw - 36, rh = Math.min(42, (ph - 110) / (rows.length + 1)), col = tw / 3, p = values ? Math.min(1, Math.max(0, (k - n * span) / 1.2)) : 0, v = p >= 1 ? values[n] : null;
      g.textAlign = 'left'; text(g, `Table ${n + 1}`, x0, y0 + 10, 17, INK, 'Barlow', 600);
      const top = y0 + 24; card(g, x0, top, tw, rh * (rows.length + 1), v ? (v.ok ? color('--screen-accent') : BAD) : LINE, '#0d2344'); g.fillStyle = '#2c4a75'; g.fillRect(x0 + 1, top + 1, tw - 2, rh - 1);
      r.fields.forEach((f, i) => { g.textAlign = i === 2 ? 'right' : 'left'; text(g, f, x0 + (i === 2 ? tw - 14 : i * col + 14), top + rh * 0.66, Math.min(16, rh * 0.5), DIM, 'Barlow', 600); });
      const scan = Math.floor(p * rows.length);
      rows.forEach((row, i) => {
        const y = top + rh * (i + 1); if (values && p > 0 && p < 1 && i === scan) { g.globalAlpha = 0.22; g.fillStyle = color('--screen-accent'); g.fillRect(x0 + 1, y, tw - 2, rh); g.globalAlpha = 1; }
        g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + tw, y); g.stroke();
        row.forEach((c, z) => { g.textAlign = z === 2 ? 'right' : 'left'; text(g, String(c), x0 + (z === 2 ? tw - 14 : z * col + 14), y + rh * 0.66, Math.min(17, rh * 0.5)); });
      });
      g.textAlign = 'left'; const y = top + rh * (rows.length + 1) + 28; text(g, v ? `Returned ${cut(v.show, 26)}` : 'Waiting for your function', x0, y, v ? 18 : 16, v ? (v.ok ? color('--screen-accent') : BAD) : DIM, v ? MONO : 'Barlow', 600);
      if (sparks.want) sparks.add(x0 + tw / 2, y, color('--screen-accent'), 26);
    });
    sparks.want = false; sparks.draw(g, dt);
  });
  return series(o, {
    field, label: 'Run on both tables', control: h('div', { class: 'edit' }, editor.getWrapperElement()),
    begin(q, given, n) {
      r = q.round; values = null; k = 0; after = null; editor.setValue(r.start);
      heading(given, n, r.title, r.text, h('p', { class: 'muted' }, 'Each row is a list: ', h('code', {}, `[${r.sets[0][0].map(show).join(', ')}]`), '. ', r.fields.map((f, i) => [h('code', {}, `row[${i}]`), ` is the ${f}${i < 2 ? ', ' : '.'}`])), spoken(r.sets.map((t, i) => `Table ${i + 1}: ${t.map((x) => x.join(', ')).join('; ')}.`).join(' ')));
      q.say('Finish the function, then run it.', 'It has to give the right answer for both tables.'); setTimeout(() => editor.refresh(), 30);
    },
    async launch(q) {
      const src = editor.getValue(), x = await python.play(src, { game: 'analyst', round: r }); if (q.dead) return;
      if (x.error?.type === 'Stopped') return q.lose('The function never finishes.', 'Check for a loop that has no end.', 'infinite_loop', src);
      if (x.error) return q.typo(x, src);
      values = x.values; k = 0; q.say('Running on table 1, then table 2…');
      after = () => { const bad = values.findIndex((v) => !v.ok); if (bad < 0) { sparks.want = true; return q.win('One function, two right answers.'); } q.lose(`Table ${bad + 1}: not yet.`, `${values[bad].why} ${o.tip(x.tag) || ''}`, x.tag, src); };
    },
  });
}
