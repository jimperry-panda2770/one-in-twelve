'use strict';
// Cascade: however long it goes on, there is always exactly one word, and no letter on the screen ever changes by itself.
const test = require('node:test'), assert = require('node:assert/strict'), { load, plain } = require('./helpers.js');
const { Engine, Words, Known, Cascade, Model } = load('version.js', 'known.js', 'words.js', 'engine.js', 'cascade.js', 'model.js');
const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const onlyWord = grid => Engine.LINES.flatMap((_, n) => { const t = Engine.readLine(grid, n); return [t, Engine.backwards(t)]; }).filter(t => Known.has(t));

// Drops the letters in a different way from cascade.js: one row at a time, as someone would do it by hand.
function byHand(grid, line) {
  const cells = [...grid]; for (const at of Engine.LINES[line]) cells[at] = '';
  for (let pass = 0; pass < 5; pass++) for (let at = 24; at >= 5; at--) if (!cells[at] && cells[at - 5]) { cells[at] = cells[at - 5]; cells[at - 5] = ''; }
  return cells;
}

for (const level of ['easy', 'medium', 'hard']) test(`${level}: 150 words in a row, many times, with one word in every grid`, () => {
  const lines = Array(12).fill(0); let turned = 0, hard = 0, total = 0, slowest = 0;
  for (let game = 0; game < 12; game++) {
    const random = dice(game * 77 + level.length); let used = [], plan = Cascade.start(level, used, 0, random); const words = [];
    for (let n = 0; n < 150; n++) {
      const { word, line } = plan.steps[0], grid = Cascade.gridOf(plan); assert.deepEqual(plain(onlyWord(grid)), [word], grid); assert.deepEqual(plain(Engine.problems(grid, line, word)), []); assert.ok(Engine.readLine(grid, line) === word || Engine.backwards(Engine.readLine(grid, line)) === word);
      if (Engine.readLine(grid, line) !== word) turned++; if (Words.group(word) === 'hard') hard++; assert.ok(level === 'hard' || Words.group(word) !== 'hard'); assert.ok(level !== 'easy' || Words.group(word) === 'easy');
      lines[line]++; total++; words.push(word); used = [...used, word]; if (used.length >= 200) used = [word];
      assert.ok(plan.steps.length <= Cascade.AHEAD); // 16 words down the same column is the most there can be. The game must be able to save every plan.
      assert.ok(plan.cols.every(c => c.length >= 5 && c.length <= 5 * Cascade.AHEAD + 5)); const saved = { ...Model.fresh(), game: { mode: 'cascade', level, word, line, grid, ms: 0, letters: 0, meaning: false, hintAt: 0, count: n, streak: 0, top: 0, done: [], plan } }; assert.deepEqual(plain(Model.tidy(saved).game.plan), plain(plan));
      for (let k = Math.floor(random() * 9); k > 0; k--) { plan = Cascade.more(plan, level, used, n, random); assert.equal(Cascade.gridOf(plan), grid); assert.equal(plan.steps[0].word, word); } // what the game does while someone looks for the word
      const before = performance.now(); plan = Cascade.next(plan, level, used, n + 1, random); slowest = Math.max(slowest, performance.now() - before);
      const after = Cascade.gridOf(plan); byHand(grid, line).forEach((l, at) => { if (l) assert.equal(after[at], l, 'a letter on the screen changed'); });
    }
    assert.equal(new Set(words.slice(0, 100)).size, 100, 'no word comes back in the first 100');
  }
  assert.ok((lines[10] + lines[11]) / total > .1, `diagonals: ${lines}`); assert.ok(Math.min(...lines) > total / 60, `every line is used: ${lines}`); assert.ok(slowest < 1500, `the slowest took ${Math.round(slowest)} ms`);
  if (level === 'hard') { assert.ok(hard / total >= .5, `${hard} of ${total} from the hardest group`); assert.ok(turned / total > .25, `${turned} backwards`); } else assert.equal(turned, 0);
});

test('it goes on after every word has been used', () => { const random = dice(4), all = Words.groups.easy; let plan = Cascade.start('easy', all, 0, random); for (let n = 1; n < 30; n++) { assert.equal(onlyWord(Cascade.gridOf(plan)).length, 1); assert.equal(new Set(plan.steps.map(s => s.word)).size, plan.steps.length); plan = Cascade.next(plan, 'easy', all, n, random); } });
test('letters fall the right number of rows', () => {
  assert.deepEqual(plain(Cascade.falls(0)), [1, 1, 1, 1, 1, ...Array(20).fill(0)], 'the top line'); assert.deepEqual(plain(Cascade.falls(4)), Array(25).fill(1), 'the bottom line');
  assert.deepEqual(plain(Cascade.falls(5)).filter((_, i) => i % 5 === 0), [5, 5, 5, 5, 5], 'a whole column'); const diagonal = plain(Cascade.falls(10)); assert.deepEqual(diagonal.slice(0, 10), [1, 1, 1, 1, 1, 0, 1, 1, 1, 1]);
});
test('a game in the middle can be saved, and a plan that doesn’t match its grid is noticed', () => {
  const plan = Cascade.start('hard', [], 0, dice(8)), { word, line } = plan.steps[0], state = { ...Model.fresh(), mode: 'cascade', game: { mode: 'cascade', level: 'hard', word, line, grid: Cascade.gridOf(plan), ms: 0, letters: 0, meaning: false, hintAt: 0, count: 0, streak: 0, top: 0, done: [], plan } };
  assert.deepEqual(plain(Model.tidy(state).game.plan), plain(plan)); const wrong = plain(state); wrong.game.plan.cols[0] = `${wrong.game.plan.cols[0][0] === 'q' ? 'x' : 'q'}${wrong.game.plan.cols[0].slice(1)}`; assert.throws(() => Model.tidy(wrong)); const none = plain(state); delete none.game.plan; assert.throws(() => Model.tidy(none));
});
