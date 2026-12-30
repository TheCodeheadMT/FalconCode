// Small helpers. Text always goes in as text nodes, never as HTML.
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((c) => c != null && c !== false).map((c) => (c instanceof Node ? c : document.createTextNode(c))));
  return el;
}

// True only in the GitHub Pages demo, which has no server. See server/pages.py.
export const DEMO = document.querySelector('meta[name=falcon-mode]')?.content === 'demo';

export async function api(path, body) {
  if (DEMO) return (await import('./local-api.js')).call(path, body);
  let res;
  try {
    res = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error("Can't reach the server. Check your connection, then try again."), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data.detail === 'string' ? data.detail : res.status === 422 ? 'Check what you entered, then try again.' : 'Something went wrong. Try again.';
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return data;
}

export function toast(title, text, kind = '') {
  const box = document.getElementById('toasts');
  const el = h('div', { class: 'toast ' + kind }, h('strong', {}, title), text && h('span', {}, text));
  box.append(el);
  setTimeout(() => el.remove(), 5200);
}

const SUN = 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.700 17.700l2.100 2.100M4.200 19.800l2.100-2.100M17.700 6.300l2.100-2.100', MOON = 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z';
/** A button that switches between light and dark mode. Its label names the mode it switches to. */
export function modeButton() {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'), label = h('span', {});
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  svg.append(path);
  const draw = () => { const dark = window.falconTheme.mode === 'dark'; path.setAttribute('d', dark ? SUN : MOON); label.textContent = dark ? 'Light mode' : 'Dark mode'; };
  const el = h('button', { class: 'btn small mode', type: 'button', onclick: () => window.falconTheme.set(window.falconTheme.mode === 'dark' ? 'light' : 'dark') }, svg, label);
  const listen = () => { if (el.isConnected) draw(); else removeEventListener('themechange', listen); };
  draw(); addEventListener('themechange', listen); return el;
}

let audio;
export const sound = {
  get on() { return localStorage.getItem('sound') === 'on'; },
  play(name) {
    if (!this.on) return;
    audio ??= new AudioContext();
    const notes = { win: [523, 659, 784, 1047], buy: [392, 587], hit: [880, 1320], miss: [196, 147], tap: [440], shot: [300, 170], boom: [110, 70], clang: [1200, 900], warn: [330, 330] }[name] || [440];
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.08;
      o.type = ['miss', 'boom'].includes(name) ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.24);
    });
  },
};
