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
  trace: { title: 'List operations', rows: [
    ['x[0]', 'First value', '["a", "b"][0]', '"a"'], ['x[1][0]', 'Row 1, column 0', '[[1, 2], [3, 4]][1][0]', '3'], ['.append(v)', 'Add v to the end'], ['.pop()', 'Take out the last value'], ['.pop(0)', 'Take out the first value'], ['.remove(v)', 'Take out the value v'],
    ['len( )', 'How many values', 'len([4, 9])', '2'], ['sum( )', 'Add them all', 'sum([4, 9])', '13'], ['min( ) max( )', 'Smallest, largest', 'max([4, 9])', '9'], ['/', 'Divide. Always gives a decimal', '13 / 2', '6.5'], ['+', 'Add numbers', '4 + 9', '13'],
  ] },
  logbook: { title: 'File operations', rows: [
    ['"r"', 'Mode: read only'], ['"w"', 'Mode: erase, then write'], ['"a"', 'Mode: keep, and add to the end'], ['.read()', 'The whole file as one string'], ['.readlines()', 'A list with one string per line'], ['.write(text)', 'Write text. No new line by itself'], ['.close()', 'Done with the file'],
    ['"\\n"', 'Ends a line', '"Rook" + "\\n"'], ['.split(",")', 'Cut text at each comma', '"a,b".split(",")', '["a", "b"]'], ['str( )', 'Number to text', 'str(7) + "!"', '"7!"'], ['+', 'Add numbers, or join text', '20 + 25', '45'],
  ] },
  lights: { title: 'Loops and range()', rows: [
    ['for n in', 'Repeat for each value', 'for n in range(3):'], ['range(4)', 'Stops before 4', 'range(4)', '0, 1, 2, 3'], ['range(2, 5)', 'Start, then stop', 'range(2, 5)', '2, 3, 4'], ['range(1, 8, 3)', 'Start, stop, step', 'range(1, 8, 3)', '1, 4, 7'], ['range(3, 0, -1)', 'Count down', 'range(3, 0, -1)', '3, 2, 1'],
    ['light(n)', 'Turn on one light'], ['light(row, col)', 'Turn on one light in a grid'], ['+', 'Add', '4 + 1', '5'], ['*', 'Multiply', '4 * 2', '8'],
  ] },
  decoder: { title: 'Pulling out a field', rows: [
    ['line', 'One line of the file'], ['.split(",")', 'Cut at each comma', '"a,b".split(",")', '["a", "b"]'], ['.split()', 'Cut at each space', '"a b".split()', '["a", "b"]'], ['[0]', 'First part. Counting starts at 0', '["a", "b"][0]', '"a"'],
    ['int( )', 'Text to whole number', 'int("6") + 1', '7'], ['float( )', 'Text to decimal', 'float("2.5") * 2', '5.0'], ['-', 'Subtract', '17 - 5', '12'], ['+', 'Add numbers, or join text', '17 + 5', '22'],
  ] },
  analyst: { title: 'Working with rows', rows: [
    ['for row in rows:', 'Visit every row'], ['row[0]', 'First value in the row'], ['+=', 'Add to a total or a count', 'count += 1'], ['==', 'Equal to. Text needs quotes', '"a" == "b"', 'False'], ['>', 'Greater than', '5 > 5', 'False'], ['>=', 'Greater than or equal to', '5 >= 5', 'True'], ['<', 'Less than', '3 < 5', 'True'],
    ['if', 'Act on some rows only', 'if row[2] > 9:'], ['and', 'True if both sides are', '3 > 1 and 3 > 9', 'False'], ['return', 'Give back the answer. Ends the function', 'return count'],
  ] },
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
