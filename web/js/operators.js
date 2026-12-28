// The Python reference shown beside every minigame.
import { h } from './ui.js';
const MATH = [
  ['+', 'Add', '17 + 5', '22'], ['-', 'Subtract', '17 - 5', '12'], ['*', 'Multiply', '17 * 5', '85'],
  ['/', 'Divide. Always gives a decimal', '17 / 5', '3.4'], ['//', 'Divide, whole groups only', '17 // 5', '3'],
  ['%', 'Remainder left over', '17 % 5', '2'], ['**', 'Raise to a power', '5 ** 2', '25'],
];
const ORDER = [['( )', ' first, then '], ['**', ', then '], ['* / // %', ', then '], ['+ -', '. Work left to right when they tie.']];
const EXTRA = {
  scramble: [['int( )', 'Text to whole number', 'int("6") + 1', '7']],
  sort: [['> < ==', 'Compare. Gives True or False', '17 > 5', 'True'], ['" "', 'Marks text. + joins it', '"1" + "7"', '"17"']],
  burn: [['math.sqrt( )', 'Square root. Needs import math', 'math.sqrt(49)', '7.0']],
  relay: [['f(g(n))', 'Runs g first, then f', 'abs(min(-3, 2))', '3']],
};
const OWN = {
  sentry: { title: 'Python comparisons', rows: [
    ['>', 'Greater than', '5 > 5', 'False'], ['>=', 'Greater than or equal to', '5 >= 5', 'True'], ['<', 'Less than', '3 < 5', 'True'], ['<=', 'Less than or equal to', '5 <= 5', 'True'],
    ['==', 'Equal to. Text needs quotes', '"a" == "b"', 'False'], ['!=', 'Not equal to', '3 != 5', 'True'], ['and', 'True if both sides are', '3 > 1 and 3 > 9', 'False'], ['or', 'True if either side is', '3 > 1 or 3 > 9', 'True'], ['not', 'Flips True and False', 'not 3 > 9', 'True'],
  ], order: [['( )', ' first, then '], ['> < ==', ', then '], ['not', ', then '], ['and', ', then '], ['or', '.']] },
  autopilot: { title: 'Autopilot commands', rows: [
    ['forward()', 'Move one square'], ['left()', 'Turn left, on the spot'], ['right()', 'Turn right, on the spot'], ['clear()', 'True if the next square is open'], ['at_goal()', 'True if you are on the goal'],
    ['while', 'Repeat as long as it is True', 'while clear():'], ['not', 'Flips True and False', 'while not at_goal():'], ['if / else', 'Choose between two actions', 'if clear():'],
  ] },
};

export function operators(kind, fold) {
  const { title, rows, order } = OWN[kind] || { title: 'Python operators', rows: [...MATH, ...EXTRA[kind]], order: ORDER };
  return h('details', { class: 'ops', open: !fold }, h('summary', {}, title),
    h('dl', {}, rows.map(([op, what, ex, ans]) => h('div', { class: op.length > 3 && 'long' }, h('dt', {}, op), h('dd', {}, what, ex && h('code', {}, ans ? `${ex} → ${ans}` : ex))))),
    order && h('p', {}, h('strong', {}, 'Order: '), order.map(([op, then]) => [h('code', {}, op), then])));
}
