// The operator reference shown beside every minigame.
import { h } from './ui.js';
const MATH = [
  ['+', 'Add', '17 + 5', '22'], ['-', 'Subtract', '17 - 5', '12'], ['*', 'Multiply', '17 * 5', '85'],
  ['/', 'Divide. Always gives a decimal', '17 / 5', '3.4'], ['//', 'Divide, whole groups only', '17 // 5', '3'],
  ['%', 'Remainder left over', '17 % 5', '2'], ['**', 'Raise to a power', '5 ** 2', '25'],
];
const EXTRA = {
  scramble: [['int( )', 'Text to whole number', 'int("6") + 1', '7']],
  sort: [['> < ==', 'Compare. Gives True or False', '17 > 5', 'True'], ['" "', 'Marks text. + joins it', '"1" + "7"', '"17"']],
  burn: [['math.sqrt( )', 'Square root. Needs import math', 'math.sqrt(49)', '7.0']],
};

export function operators(kind, fold) {
  const rows = [...MATH, ...EXTRA[kind]];
  return h('details', { class: 'ops', open: !fold }, h('summary', {}, 'Python operators'),
    h('dl', {}, rows.map(([op, what, ex, ans]) => h('div', { class: op.length > 2 && 'long' }, h('dt', {}, op), h('dd', {}, what, h('code', {}, `${ex} → ${ans}`))))),
    h('p', {}, h('strong', {}, 'Order: '), h('code', {}, '( )'), ' first, then ', h('code', {}, '**'), ', then ', h('code', {}, '* / // %'), ', then ', h('code', {}, '+ -'), '. Work left to right when they tie.'));
}
