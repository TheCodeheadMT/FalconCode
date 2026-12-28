// The flat world map that shows which adversary networks a cadet can reach.
import { h } from './ui.js';
import { mapReady, traceLand } from './geo.js';
const WORD = { access: 'Access', located: 'Located', unknown: 'Unknown' }, INK = { access: '#ffc72c', located: '#a9cdff', unknown: '#8ba0bd' };

export function accessMap(networks, home, levelOf, tools) {
  const c = h('canvas', { width: 1120, height: 500, role: 'img' }), title = h('h2', {}), list = h('ul', {}), fold = h('details', {}, h('summary', {}, 'Network list'), list), el = h('section', { class: 'access', 'aria-label': 'Adversary access map' }, title, c, networks.filter((x) => levelOf(x) === 'access').length > 6 ? fold : list);
  const draw = () => {
    const g = c.getContext('2d'), W = c.width, H = c.height, full = (W * 180) / 360, top = full * 0.06, XY = ([lat, lon]) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * full - top];
    const lv = networks.map(levelOf), n = lv.filter((l) => l === 'access').length;
    title.textContent = `Access to ${n} of ${networks.length} adversary networks`; c.setAttribute('aria-label', networks.map((x, i) => `${lv[i] === 'unknown' ? 'Unidentified network' : x.name}: ${WORD[lv[i]]}`).join('. '));
    g.clearRect(0, 0, W, H); g.save(); g.translate(0, -top); traceLand(g, W, full); g.fillStyle = '#1c3a68'; g.fill('evenodd'); g.strokeStyle = '#4a73ad'; g.lineWidth = 1.2; g.stroke(); g.restore();
    const [hx, hy] = XY(home);
    networks.forEach((x, i) => {
      g.strokeStyle = g.fillStyle = INK[lv[i]]; g.lineWidth = 2.5; let from = [hx, hy];
      x.nodes.forEach((p) => {
        let [a, b] = XY(p); b = Math.min(H - 14, b);
        if (lv[i] === 'access') { g.globalAlpha = n > 9 ? 0.4 : 0.75; g.lineWidth = n > 9 ? 1.6 : 2.5; g.beginPath(); g.moveTo(...from); g.quadraticCurveTo((from[0] + a) / 2, Math.min(from[1], b) - Math.abs(a - from[0]) * 0.18, a, b); g.stroke(); g.globalAlpha = 1; from = [a, b]; g.beginPath(); g.arc(a, b, 8, 0, 6.3); g.fill(); }
        else if (lv[i] === 'located') { g.lineWidth = 3.5; g.beginPath(); g.arc(a, b, 8, 0, 6.3); g.stroke(); }
        else { g.font = '600 26px "Barlow Condensed"'; g.textAlign = 'center'; g.fillText('?', a, b + 9); }
      });
    });
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(hx, hy - 12); g.lineTo(hx + 12, hy); g.lineTo(hx, hy + 12); g.lineTo(hx - 12, hy); g.fill();
    const known = networks.map((x, i) => [x, lv[i]]).filter(([, l]) => l !== 'unknown'), hidden = networks.length - known.length;
    list.replaceChildren(...known.map(([x, l]) => h('li', { class: 'is-' + l, title: l === 'access' ? x.text : `Needs ${tools[x.needs]}` }, h('i', {}), h('span', {}, x.name), h('small', {}, WORD[l]))), ...(hidden ? [h('li', { class: 'is-unknown' }, h('i', {}), h('span', {}, `${hidden} not found yet`))] : []));
  };
  el.redraw = draw; draw(); mapReady.then(draw); return el;
}
