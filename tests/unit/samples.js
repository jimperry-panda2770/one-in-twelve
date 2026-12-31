'use strict';
// Realistic saved information. 1 to 3 belong to the pretend app in example-model.js. "game" is this game's own.
// When you change a saved shape, add a sample of the OLD shape here first. Never edit an old sample.
const TRICKY = ['Milk', 'Call Grandma 📞', 'Buy 2" screws & <b>bolts</b>', 'Crème brûlée for José', 'שלום / 你好', "Don't forget the kids' forms"];

const WORDS = ['crest', 'lemon', 'piano', 'rapid', 'sieve', 'tiger'];
const GAME = {
  schema: 1, level: 'medium', mode: 'round', sound: false, wait: 30,
  words: Object.fromEntries(WORDS.map((w, i) => [w, { times: i, last: 1766000000000 + i, learn: i === 0, miss: i === 1 ? 2 : 0 }])),
  used: WORDS, best: { easy: { score: 82, drop: 60, streak: 0, cascade: 4 }, medium: { score: 0, drop: 0, streak: 7, cascade: 0 } },
  game: { mode: 'round', level: 'medium', word: 'crest', ms: 4200, letters: 1, meaning: true, shown: false, grid: 'wonlcscanecoichnsashcrest', line: 4, hintAt: 3000, count: 2, streak: 0, top: 1,
    done: [{ word: 'lemon', ms: 9000, letters: 0, meaning: false, shown: false }, { word: 'tiger', ms: 30000, letters: 2, meaning: false, shown: true }] }
};

module.exports = {
  WORDS, GAME, game: JSON.stringify(GAME),
  TRICKY,
  1: JSON.stringify(TRICKY),
  2: JSON.stringify({ schema: 2, items: TRICKY.map((text, i) => ({ text, done: i % 2 === 1 })) }),
  3: JSON.stringify({ schema: 3, items: TRICKY.map((text, i) => ({ id: `item-${i}`, text, done: i % 2 === 1, made: 1766000000000 + i })) })
};
