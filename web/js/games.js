import { h, sound } from './ui.js';
import { python } from './python.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const color = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// A canvas that keeps its pixel size in step with the page, plus a frame loop.
export function arena(draw) {
  const c = h('canvas', { 'aria-hidden': 'true' }), box = h('div', { class: 'arena' }, c), g = c.getContext('2d');
  let last = 0, live = true;
  const frame = (now) => {
    if (!live) return;
    const k = Math.min(2, devicePixelRatio), w = box.clientWidth, hgt = box.clientHeight;
    if (c.width !== Math.round(w * k) || c.height !== Math.round(hgt * k)) { c.width = Math.round(w * k); c.height = Math.round(hgt * k); }
    g.setTransform(k, 0, 0, k, 0, 0); g.letterSpacing = '0.01px'; g.clearRect(0, 0, w, hgt);   // the spacing turns off font ligatures
    draw(g, w, hgt, Math.min(0.05, (now - (last || now)) / 1000)); last = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { box, stop: () => { live = false; } };
}

export class Sparks {
  list = [];
  add(x, y, c, n = 22) { for (let i = 0; i < (calm ? 4 : n); i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * 190; this.list.push({ x, y, c, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.7 }); } }
  draw(g, dt) {
    this.list = this.list.filter((p) => (p.t -= dt) > 0);
    for (const p of this.list) { p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = p.t / 0.7; g.fillStyle = p.c; g.fillRect(p.x - 2, p.y - 2, 4, 4); }
    g.globalAlpha = 1;
  }
}

// ---------- Scramble: evaluate expressions to intercept drones ----------
function drone() {
  const a = int(2, 9), b = int(2, 5), c = int(2, 6);
  return pick([
    () => { const x = int(11, 39); return [`${x} // ${b}`, Math.floor(x / b), 'floor_vs_true_division']; },
    () => { const x = int(11, 39); return [`${x} % ${b}`, x % b, 'modulo']; },
    () => { const p = int(2, 3), q = int(2, 5); return [`${q} ** ${p}`, q ** p, 'power_operator']; },
    () => [`${a} + ${b} * ${c}`, a + b * c, 'precedence'],
    () => [`(${a} + ${b}) * ${c}`, (a + b) * c, 'precedence'],
    () => [`int("${a}") + ${b}`, a + b, 'type_conversion'],
    () => { const x = int(10, 19); return [`${x} - ${a} // 2`, x - Math.floor(a / 2), 'precedence']; },
  ])();
}

export function scramble({ relaxed, perk, done, stat }) {
  const TOTAL = 14, full = perk ? 4 : 3, fall = relaxed ? 34 : 17, gap = relaxed ? 6.5 : 3.6;
  let shields = full, sent = 0, hits = 0, wait = 0.6, over = false;
  const live = [], shots = [], misses = [], sparks = new Sparks();
  const note = h('p', { class: 'lesson-note', 'aria-live': 'polite' }, 'Type an answer and press Enter.');
  const input = h('input', { inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Answer', placeholder: 'Answer' });
  const show = () => stat(`${hits} of ${TOTAL}`, 'intercepted', `${shields}`, shields === 1 ? 'shield' : 'shields');
  const finish = () => { if (over) return; over = true; setTimeout(() => done({ stars: shields <= 0 ? 0 : shields >= 3 ? 3 : shields, misses }), 700); };
  const field = arena((g, w, H, dt) => {
    const base = H - 34;
    g.strokeStyle = '#2c4a75'; g.lineWidth = 1;
    for (let r = 90; r < H * 1.3; r += 90) { g.beginPath(); g.arc(w / 2, base, r, Math.PI, 0); g.stroke(); }
    g.fillStyle = color('--screen-accent');
    for (let i = 0; i < full; i++) { g.globalAlpha = i < shields ? 1 : 0.18; g.fillRect(w / 2 - full * 30 + i * 60 + 4, base + 10, 52, 6); }
    g.globalAlpha = 1;
    if (!over) {
      wait -= dt;
      if ((wait <= 0 || !live.length) && sent < TOTAL && live.length < 4) {
        let d; do d = drone(); while (live.some((o) => o.v === d[1]));
        const lanes = [0.18, 0.39, 0.61, 0.82].filter((l) => !live.some((o) => o.lane === l && o.y < 0.45));
        live.push({ text: d[0], v: d[1], tag: d[2], lane: pick(lanes.length ? lanes : [0.5]), y: 0 }); sent++; wait = gap;
      }
    }
    for (const o of [...live]) {
      if (!over) o.y += dt / fall;
      const x = o.lane * w, y = 24 + o.y * (base - 50);
      if (o.y >= 1) {
        live.splice(live.indexOf(o), 1); shields--; misses.push({ tag: o.tag, text: o.text }); sound.play('miss');
        sparks.add(x, y, '#ff8f86', 34); note.textContent = `${o.text} equals ${o.v}.`; show();
        if (shields <= 0) finish();
        continue;
      }
      g.save(); g.translate(x, y); g.fillStyle = o.y > 0.72 ? '#ff8f86' : '#b4c3d8';
      g.beginPath(); g.moveTo(0, 17); g.lineTo(24, -9); g.lineTo(7, -5); g.lineTo(0, -13); g.lineTo(-7, -5); g.lineTo(-24, -9); g.fill();
      g.font = '600 20px "JetBrains Mono"'; g.textAlign = 'center'; const tw = g.measureText(o.text).width;
      g.fillStyle = '#10294d'; g.fillRect(-tw / 2 - 10, 23, tw + 20, 32); g.fillStyle = '#edf1f5'; g.fillText(o.text, 0, 46); g.restore();
    }
    for (const s of [...shots]) {
      s.k += dt * 3.4; const e = Math.min(1, s.k), x = w / 2 + (s.x * w - w / 2) * e, y = base + (24 + s.y * (base - 50) - base) * e;
      g.strokeStyle = color('--screen-accent'); g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.8, base + (y - base) * 0.8); g.lineTo(x, y); g.stroke();
      if (e === 1) { shots.splice(shots.indexOf(s), 1); sparks.add(x, y, color('--screen-accent'), 30); }
    }
    sparks.draw(g, dt);
    if (!over && sent === TOTAL && !live.length && !shots.length) finish();
  });
  const fire = (e) => {
    e.preventDefault();
    const raw = input.value.trim(); input.value = '';
    if (!raw || over) return;
    const o = live.find((d) => String(d.v) === String(Number(raw)));
    if (o) { live.splice(live.indexOf(o), 1); shots.push({ x: o.lane, y: o.y, k: 0 }); hits++; sound.play('hit'); note.textContent = `Hit. ${o.text} equals ${o.v}.`; show(); }
    else {
      const low = [...live].sort((p, q) => q.y - p.y)[0]; sound.play('miss');
      if (low) misses.push({ tag: low.tag, text: `${low.text} answered ${raw}`.slice(0, 200) });
      note.textContent = `No drone equals ${raw.slice(0, 12)}. Check the lowest one.`;
    }
  };
  show();
  const el = h('div', { class: 'game' }, field.box, h('form', { class: 'gamebar', onsubmit: fire }, input, h('button', { class: 'btn primary' }, 'Fire')), note);
  setTimeout(() => input.focus(), 50);
  return { el, stop: () => { over = true; field.stop(); } };
}

// ---------- Packet sort: name the type of each result ----------
const PACKETS = [
  ['7 / 2', 'float', '/ always gives a float.', 'floor_vs_true_division'], ['8 / 2', 'float', '/ gives a float even when it divides evenly: 4.0.', 'floor_vs_true_division'],
  ['7 // 2', 'int', '// with whole numbers gives an int: 3.', 'floor_vs_true_division'], ['9 % 4', 'int', '% with whole numbers gives an int: 1.', 'modulo'],
  ['2 ** 5', 'int', '2 ** 5 is 32, an int.', 'power_operator'], ['"7"', 'str', 'Quotation marks make it a str.', 'data_types'],
  ['"4" + "2"', 'str', 'Adding two strings joins them: "42".', 'type_conversion'], ['"4" + 2', 'error', "Python won't add a str and an int.", 'type_conversion'],
  ['int("12")', 'int', 'int() turns the text into the number 12.', 'type_conversion'], ['int("3.5")', 'error', "int() can't read text with a decimal point.", 'int_of_decimal'],
  ['int(3.9)', 'int', 'int() drops the decimal part: 3.', 'type_conversion'], ['float("2")', 'float', 'float() gives 2.0.', 'type_conversion'],
  ['str(80)', 'str', 'str() turns the number into text.', 'type_conversion'], ['input()', 'str', 'input() always gives a str.', 'type_conversion'],
  ['5 > 3', 'bool', 'A comparison gives True or False.', 'data_types'], ['True', 'bool', 'True is a bool.', 'data_types'],
  ['"True"', 'str', 'The quotation marks make it a str.', 'data_types'], ['4 == 4.0', 'bool', '== compares, so the result is a bool.', 'data_types'],
  ['3 + 1.0', 'float', 'An int plus a float gives a float.', 'data_types'], ['"ha" * 3', 'str', 'A str times an int repeats it: "hahaha".', 'data_types'],
  ['math.sqrt(16)', 'float', 'math.sqrt() always gives a float: 4.0.', 'data_types'], ['random.randint(1, 6)', 'int', 'randint() gives a whole number.', 'data_types'],
  ['round(3.7)', 'int', 'round() with one value gives an int: 4.', 'data_types'], ['float("ten")', 'error', "float() can't read a word.", 'bad_conversion'],
];

export function sort({ relaxed, perk, done, stat }) {
  const TOTAL = 16, time = relaxed ? 16 : 7, GATES = ['int', 'float', 'str', 'bool', 'error'];
  const deck = [...PACKETS].sort(() => Math.random() - 0.5).slice(0, TOTAL), misses = [], sparks = new Sparks();
  let i = 0, wrong = 0, right = 0, grace = perk ? 1 : 0, t = 0, fly = null, over = false, hold = 0;
  const note = h('p', { class: 'lesson-note', 'aria-live': 'polite' }, 'Choose a gate, or press 1 to 5.');
  const show = () => stat(`${right} of ${TOTAL}`, 'sorted', `${wrong}`, wrong === 1 ? 'mistake' : 'mistakes');
  const send = (gate) => {
    if (over || fly || hold > 0) return;
    const [text, type, why, tag] = deck[i], ok = gate === type;
    fly = { lane: GATES.indexOf(gate ?? type), k: 0, ok, text };
    if (ok) { right++; sound.play('hit'); note.textContent = 'Correct. ' + why; }
    else {
      misses.push({ tag, text: `${text} sent to ${gate ?? 'nothing (time ran out)'}` }); sound.play('miss');
      const free = grace-- > 0; if (!free) wrong++;
      note.textContent = `${text} is ${type === 'error' ? 'an error' : (type === 'int' ? 'an ' : 'a ') + type}. ${why}${free ? ' Your AI analyst caught this one.' : ''}`;
      hold = relaxed ? 3 : 1.8;
    }
    show();
  };
  const field = arena((g, w, H, dt) => {
    const cw = Math.min(w, 860), left = (w - cw) / 2, gx = (n) => left + cw * (n + 0.5) / 5, y0 = H * 0.36;
    g.strokeStyle = '#2c4a75'; g.lineWidth = 2;
    GATES.forEach((_, n) => { g.beginPath(); g.moveTo(w / 2, y0 + 40); g.bezierCurveTo(w / 2, H * 0.7, gx(n), H * 0.6, gx(n), H); g.stroke(); });
    if (hold > 0 && !fly) { hold -= dt; if (hold > 0) { sparks.draw(g, dt); return; } }
    if (i < TOTAL) {
      let x = w / 2, y = y0, text = deck[i][0], tint = '#edf1f5';
      if (fly) {
        fly.k = Math.min(1, fly.k + dt * 2.6); const e = fly.k ** 2;
        x += (gx(fly.lane) - x) * Math.min(1, fly.k * 1.3); y += (H - 20 - y0) * e; text = fly.text; tint = fly.ok ? color('--screen-accent') : '#ff8f86';
        if (fly.k === 1) { sparks.add(x, H - 20, tint); fly = null; i++; t = 0; if (i === TOTAL) { over = true; setTimeout(() => done({ stars: wrong <= 1 ? 3 : wrong <= 4 ? 2 : wrong <= 7 ? 1 : 0, misses }), 900); } }
      } else if (!over) {
        t += dt; const left2 = Math.max(0, 1 - t / time);
        g.fillStyle = '#2c4a75'; g.fillRect(w / 2 - 150, y0 - 66, 300, 6); g.fillStyle = left2 < 0.3 ? '#ff8f86' : color('--screen-accent'); g.fillRect(w / 2 - 150, y0 - 66, 300 * left2, 6);
        if (t >= time) send(null);
      }
      g.font = `600 ${w < 500 ? 22 : 30}px "JetBrains Mono"`; g.textAlign = 'center'; const tw = g.measureText(text).width + 44;
      g.fillStyle = '#10294d'; g.strokeStyle = tint; g.lineWidth = 2; g.beginPath(); g.roundRect(x - tw / 2, y - 34, tw, 64, 6); g.fill(); g.stroke();
      g.fillStyle = '#edf1f5'; g.fillText(text, x, y + 8);
    }
    sparks.draw(g, dt);
  });
  const key = (e) => { const n = Number(e.key); if (n >= 1 && n <= 5 && !e.repeat) send(GATES[n - 1]); };
  addEventListener('keydown', key);
  show();
  const el = h('div', { class: 'game' }, field.box, h('div', { class: 'gamebar' }, h('div', { class: 'gates' }, GATES.map((n, k) => h('button', { class: 'btn', onclick: () => send(n) }, n, h('small', {}, k + 1))))), note);
  return { el, stop: () => { over = true; field.stop(); removeEventListener('keydown', key); } };
}

// ---------- Burn window: compute the launch speed ----------
export function burn({ perk, done, stat, editor }) {
  const planet = int(38, 46), pull = int(18, 30) * 100;
  const alt = () => int(34, 95), r2 = alt(), r3 = alt();
  const rounds = [
    { title: 'Reach a circular orbit', text: 'Set speed to the square root of (pull divided by radius).', given: { pull, radius: planet + alt() }, want: (g) => Math.sqrt(g.pull / g.radius), r: (g) => g.radius, name: 'speed' },
    { title: 'Now you only know the altitude', text: 'The radius is the planet plus the altitude. Set speed using the same formula.', given: { pull, planet, altitude: r2 }, want: (g) => Math.sqrt(g.pull / (g.planet + g.altitude)), r: (g) => g.planet + g.altitude, name: 'speed' },
    { title: 'Already moving', text: 'The satellite already has some speed, stored in current. Set boost to the extra speed it needs.', given: { pull, planet, altitude: r3, current: 1.5 }, want: (g) => Math.sqrt(g.pull / (g.planet + g.altitude)) - g.current, r: (g) => g.planet + g.altitude, name: 'boost' },
  ];
  let n = 0, launches = 0, busy = false, sim = null, ghost = null, dead = false;
  const misses = [], sparks = new Sparks(), sky = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
  const out = h('div', { class: 'out', 'aria-live': 'polite' }), given = h('div', { class: 'given' });
  const show = () => stat(`${n + 1} of 3`, 'rounds', `${launches}`, launches === 1 ? 'launch' : 'launches');
  const path = (speed, R, steps = 2600) => {
    let x = R, y = 0, vx = 0, vy = speed; const p = [], dt = 0.03 * (R ** 1.5 / Math.sqrt(pull)) / 6; let end = 'far', worst = 0;
    for (let i = 0; i < steps; i++) {
      const d = Math.hypot(x, y), a = -pull / d ** 3; vx += a * x * dt; vy += a * y * dt; x += vx * dt; y += vy * dt;
      p.push([x, y]); worst = Math.max(worst, Math.abs(d - R) / R);
      if (d < planet) { end = 'crash'; break; }
      if (d > R * 3) break;
    }
    if (end !== 'crash' && worst < 0.03) end = 'orbit';
    return { p, end };
  };
  const field = arena((g, w, H, dt) => {
    const R = rounds[n].r(rounds[n].given), k = Math.min(w, H) / 2 / 185, cx = w / 2, cy = H / 2;
    for (const [a, b, c] of sky) { g.fillStyle = `rgba(255,255,255,${0.15 + c * 0.5})`; g.fillRect(a * w, b * H, 1 + c, 1 + c); }
    g.setLineDash([7, 8]); g.strokeStyle = color('--screen-accent'); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R * k, 0, 6.283); g.stroke(); g.setLineDash([]);
    const s = g.createRadialGradient(cx - planet * k * 0.4, cy - planet * k * 0.4, 4, cx, cy, planet * k); s.addColorStop(0, '#7fb0e8'); s.addColorStop(1, '#173a68');
    g.fillStyle = s; g.beginPath(); g.arc(cx, cy, planet * k, 0, 6.283); g.fill();
    if (ghost) { g.strokeStyle = 'rgba(237,241,245,.5)'; g.lineWidth = 1.5; g.setLineDash([2, 6]); g.beginPath(); ghost.p.forEach(([x, y], i) => (i ? g.lineTo(cx + x * k, cy - y * k) : g.moveTo(cx + x * k, cy - y * k))); g.stroke(); g.setLineDash([]); }
    let pos = [R, 0];
    if (sim) {
      sim.i = Math.min(sim.p.length - 1, sim.i + dt * (calm ? 4000 : 620)); const i = Math.floor(sim.i); pos = sim.p[i] || pos;
      g.strokeStyle = '#edf1f5'; g.lineWidth = 2; g.beginPath(); for (let j = Math.max(0, i - 900); j <= i; j += 4) { const [x, y] = sim.p[j]; g.lineTo(cx + x * k, cy - y * k); } g.stroke();
      if (i >= sim.p.length - 1 && !sim.told) { sim.told = true; if (sim.end === 'crash') sparks.add(cx + pos[0] * k, cy - pos[1] * k, '#ff8f86', 40); sim.after(); }
    }
    if (!sim?.told || sim.end !== 'crash') { const x = cx + pos[0] * k, y = cy - pos[1] * k; g.fillStyle = '#16327a'; g.fillRect(x - 15, y - 3, 30, 6); g.fillStyle = '#f0c36a'; g.fillRect(x - 5, y - 6, 10, 12); }
    sparks.draw(g, dt);
  });
  const say = (title, text, bad) => out.replaceChildren(h('div', { class: 'coach' }, h('strong', { class: bad && 'error' }, title), text && h('span', {}, text)));
  const begin = () => {
    const r = rounds[n]; sim = ghost = null;
    given.replaceChildren(h('h2', {}, `Round ${n + 1}: ${r.title}`), h('p', {}, r.text), h('p', { class: 'muted' }, 'Ready to use: ', h('code', {}, Object.entries(r.given).map(([k, v]) => `${k} = ${v}`).join(',  '))));
    say('Write your code, then launch.', `Your program must set ${r.name}. Match the dashed ring.`); show();
  };
  const fly = async (preview) => {
    if (busy) return; busy = true;
    const r = rounds[n], g = r.given;
    try {
      const res = await python.run(editor.getValue(), [], g);
      if (dead) return;
      if (res.error) { misses.push({ tag: res.tag, text: editor.getValue().slice(0, 200) }); say(`${res.error.type}${res.error.line ? ` on line ${res.error.line}` : ''}`, res.error.msg + ' This did not use a launch.', true); busy = false; return; }
      const m = res.memory.find((v) => v.name === r.name && (v.type === 'int' || v.type === 'float'));
      if (!m) { say(`${r.name} isn't set to a number yet.`, `Store your answer in a variable named ${r.name}.`, true); busy = false; return; }
      const val = parseFloat(m.value), speed = val + (g.current || 0), result = path(speed, r.r(g));
      if (preview) { ghost = result; say(`${r.name} = ${val.toFixed(3)}`, 'The dotted line is the predicted path.'); busy = false; return; }
      launches++; ghost = null; show(); say(`Launching at ${speed.toFixed(3)}…`);
      sim = { ...result, i: 0, after: () => {
        busy = false;
        if (result.end === 'orbit') {
          sound.play('win');
          if (n === 2) { say('All three orbits reached.'); setTimeout(() => !dead && done({ stars: launches <= 3 ? 3 : launches <= 5 ? 2 : 1, misses }), 1100); return; }
          out.replaceChildren(h('div', { class: 'coach' }, h('strong', {}, 'Stable orbit.'), h('span', {}, 'Your formula works. The next round changes the numbers.')), h('button', { class: 'btn primary', onclick: () => { n++; begin(); } }, 'Next round'));
          busy = false;
        } else {
          sound.play('miss');
          const near = (x) => Math.abs(speed - x) < 0.02, R = r.r(g);
          const [tag, tip] = near(pull / R) ? ['missing_function', 'You are missing the square root.'] : g.planet && near(Math.sqrt(pull / g.planet + g.altitude)) ? ['precedence', 'Add planet and altitude in parentheses before dividing.']
            : g.current && near(Math.sqrt(pull / R) + g.current) ? ['wrong_output', 'Subtract current. The satellite already has that speed.'] : ['wrong_output', result.end === 'crash' ? 'Too slow, so it fell. Check your formula.' : 'Too fast, so it drifted off the ring. Check your formula.'];
          misses.push({ tag, text: editor.getValue().slice(0, 200) }); say(result.end === 'crash' ? 'The satellite fell back.' : 'The satellite missed the ring.', tip, true);
        }
      } };
    } catch (e) { say(e.message, '', true); busy = false; }
  };
  const el = h('div', { class: 'burn' },
    h('div', { class: 'code' }, given, h('div', { class: 'edit' }, editor.getWrapperElement()),
      h('div', { class: 'runbar' }, perk && h('button', { class: 'btn', onclick: () => fly(true) }, 'Preview path'), h('button', { class: 'btn primary', onclick: () => fly(false) }, 'Launch')), out), field.box);
  begin(); setTimeout(() => editor.refresh(), 30);
  return { el, stop: () => { dead = true; field.stop(); } };
}
