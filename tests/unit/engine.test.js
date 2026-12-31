'use strict';
// The rules of the game. Random parts use a fixed list of numbers, so a failure can be repeated.
const test = require('node:test'), assert = require('node:assert/strict'), { load, plain } = require('./helpers.js');
const { Engine, Words, Known } = load('version.js', 'known.js', 'words.js', 'engine.js');
const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('there are 12 lines of five', () => { assert.equal(Engine.LINES.length, 12); assert.equal(new Set(Engine.LINES.map(l => [...l].sort().join())).size, 12); for (const l of Engine.LINES) assert.equal(new Set(l).size, 5); });

for (const level of ['easy', 'medium', 'hard']) test(`${level}: every word can be hidden, and is always the only one`, () => {
  const random = dice(12), used = new Set(); let turned = 0, close = 0;
  for (const word of Words.all) for (let i = 0; i < 6; i++) {
    const { grid, line } = Engine.makeGrid(word, level, random); assert.match(grid, /^[a-z]{25}$/); used.add(line);
    if (Engine.readLine(grid, line) !== word) { turned++; assert.equal(Engine.backwards(Engine.readLine(grid, line)), word); }
    // Checked again here in a different way from the maker: every line, both ways, against the whole word list.
    const found = Engine.LINES.flatMap((_, n) => { const t = Engine.readLine(grid, n); return [t, Engine.backwards(t)]; }).filter(t => Known.has(t)); assert.deepEqual(plain(found), [word], grid);
    close += Engine.LINES.filter((_, n) => n !== line && Words.all.some(w => [...w].filter((c, k) => c === grid[Engine.LINES[n][k]]).length >= 4)).length;
  }
  assert.equal(used.size, 12, 'the word can be on any line'); if (level === 'hard') assert.ok(turned > 1000 && turned < 2000, `${turned} backwards`); else assert.equal(turned, 0, 'never backwards');
  assert.ok(close / 3000 > .8, `lines that look like words: ${close / 3000}`);
});

test('a rude word can’t appear by accident', () => { const grid = [...'bcdfghjklmnpqrtvwxzbcdfgh']; [...'xcrap'].forEach((c, i) => { grid[5 + i] = c; }); [...'crest'].forEach((c, i) => { grid[i] = c; }); assert.match(Engine.problems(grid.join(''), 0, 'crest').join(), /line 1 reads xcrap/);
  const slant = [...'crestbdfghjklmnpqvwxzbdfg']; [...'crap'].forEach((c, i) => { slant[5 + i * 6] = c; }); assert.match(Engine.problems(slant.join(''), 0, 'crest').join(), /a short diagonal reads crap/); });

test('the score starts at 100, and falls for time and hints', () => {
  const w = (s, letters = 0, meaning = false, shown = false) => Engine.worth({ ms: s * 1000, letters, meaning, shown });
  assert.deepEqual([w(0), w(10), w(11), w(30), w(70), w(900)], [100, 100, 99, 80, 40, 40]); assert.deepEqual([w(0, 1), w(0, 2), w(0, 0, true), w(0, 2, true)], [92, 84, 88, 72]); assert.equal(w(900, 5, true), 20); assert.equal(w(1, 0, false, true), 0);
});
test('stars', () => { assert.deepEqual([100, 90, 89, 75, 74, 60, 59, 45, 44, 0].map(Engine.starsFor), [5, 5, 4, 4, 3, 3, 2, 2, 1, 1]); assert.equal(Engine.average([{ ms: 0 }, { ms: 0, shown: true }]), 50); assert.equal(Engine.average([]), 0); });

test('words come from the right groups, and none repeats until they run out', () => {
  const random = dice(3), groups = { easy: ['easy'], medium: ['easy', 'medium'], hard: ['easy', 'medium', 'hard'] };
  for (const [level, total] of [['easy', 200], ['medium', 350]]) { let used = []; const seen = []; for (let i = 0; i < total; i++) { const n = Engine.nextWord(level, used, i % 10, random); used = n.used; seen.push(n.word); assert.ok(groups[level].includes(Words.group(n.word))); } assert.equal(new Set(seen).size, total); const again = Engine.nextWord(level, used, 0, random); assert.ok(again.word); assert.notEqual(again.word, seen.at(-1)); assert.equal(again.used.length, 1); }
});
test('at least half of every hard game is from the hardest group', () => { const random = dice(9); let used = []; for (let g = 0; g < 40; g++) { let hard = 0; for (let i = 0; i < 10; i++) { const n = Engine.nextWord('hard', used, i, random); used = n.used; if (Words.group(n.word) === 'hard') hard++; } assert.ok(hard >= 5, `${hard} of 10`); } });

test('sliding and tapping pick the right line', () => {
  assert.equal(Engine.lineBetween(0, 4), 0); assert.equal(Engine.lineBetween(4, 0), 0); assert.equal(Engine.lineBetween(0, 24), 10); assert.equal(Engine.lineBetween(20, 4), 11); assert.equal(Engine.lineBetween(0, 3), -1);
  assert.equal(Engine.lineMeant(0, 3), 0, 'one letter short still counts'); assert.equal(Engine.lineMeant(1, 3), -1); assert.equal(Engine.lineMeant(7, 2), -1); assert.equal(Engine.lineMeant(6, 24), 10);
});

test('Word Match offers five different words, one of them right, and none that mean nearly the same', () => {
  const random = dice(5); for (const word of Words.all) { const list = Engine.choices(word, ['angry', 'livid', 'irate', 'wrath'], random); assert.equal(new Set(list).size, 5); assert.ok(list.includes(word)); for (const a of list) for (const b of list) assert.ok(a === b || !Words.alike(a, b), `${a} and ${b}`); }
});
test('missed words come up more often', () => {
  const random = dice(7), words = Object.fromEntries(Words.all.slice(0, 40).map((w, i) => [w, { times: 1, last: 0, learn: false, miss: i === 0 ? 3 : 0 }])), first = Words.all[0], other = Words.all[1]; let a = 0, b = 0;
  for (let i = 0; i < 400; i++) { const list = Engine.matchWords(words, random); assert.equal(new Set(list).size, 5); a += list.includes(first); b += list.includes(other); } assert.ok(a > b * 3, `${a} and ${b}`);
});
