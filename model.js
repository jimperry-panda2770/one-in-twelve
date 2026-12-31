'use strict';
/* What this game saves: choices, the words that were found, best results and the game being played.
   Raise "schema" every time the saved shape changes, and add a step to "migrations". Never edit an old step. */
self.Model = (() => {
  const SCHEMA = 1, MOST = 1000; // the most words kept from one endless game
  const LEVELS = ['easy', 'medium', 'hard'], MODES = ['round', 'drop', 'cascade', 'infinite', 'relaxed'], WAITS = [0, 10, 20, 30, 45];
  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const need = (good, why) => { if (!good) throw new Error(why); };
  const whole = (n, most = 1e15) => Number.isInteger(n) && n >= 0 && n <= most;
  const isWord = w => typeof w === 'string' && /^[a-z]{5}$/.test(w); // not checked against the list, so a word taken off it later harms nothing

  const result = r => {
    need(isObject(r) && isWord(r.word) && whole(r.ms) && whole(r.letters, 5) && typeof r.meaning === 'boolean' && typeof r.shown === 'boolean', 'A word in the game is damaged.');
    return { word: r.word, ms: r.ms, letters: r.letters, meaning: r.meaning, shown: r.shown };
  };
  // The games with falling letters are planned a few words ahead. The first word in the plan is the one on the screen.
  function plan(g) {
    const p = g.plan; if (g.mode !== 'cascade' && g.mode !== 'drop') return {};
    need(isObject(p) && Array.isArray(p.cols) && p.cols.length === 5 && p.cols.every(c => typeof c === 'string' && /^[a-z]{5}[a-z.]{0,120}$/.test(c)), 'The falling letters are damaged.');
    need(Array.isArray(p.steps) && p.steps.length > 0 && p.steps.length <= 20 && p.steps.every(s => isObject(s) && isWord(s.word) && whole(s.line, 11)), 'The words to come are damaged.');
    need(p.steps[0].word === g.word && p.steps[0].line === g.line && [...g.grid].every((l, i) => p.cols[i % 5][4 - Math.floor(i / 5)] === l), 'The grid doesn’t match its plan.');
    return { plan: { cols: [...p.cols], steps: p.steps.map(s => ({ word: s.word, line: s.line })) } };
  }
  function game(g) {
    if (g === null) return null;
    need(isObject(g) && MODES.includes(g.mode) && LEVELS.includes(g.level), 'The game has no mode or level.');
    need(isWord(g.word) && typeof g.grid === 'string' && /^[a-z]{25}$/.test(g.grid) && whole(g.line, 11), 'The grid is damaged.');
    need(whole(g.count) && whole(g.streak) && whole(g.top) && Array.isArray(g.done) && g.done.length <= MOST, 'The game is damaged.');
    const now = result({ ...g, shown: false });
    return { mode: g.mode, level: g.level, ...now, grid: g.grid, line: g.line, hintAt: whole(g.hintAt) ? g.hintAt : 0, count: g.count, streak: g.streak, top: g.top, done: g.done.map(result), ...plan(g) };
  }

  return {
    id: APP.id, schema: SCHEMA, MOST, WAITS,
    fresh: () => ({ schema: SCHEMA, level: 'easy', mode: 'round', sound: true, wait: 20, words: {}, used: [], best: {}, game: null }),
    schemaOf: value => value?.schema,
    migrations: {},

    /* Checks everything, and builds a new clean object with only the parts we know.
       It throws when something is wrong. It never drops a word quietly. */
    tidy(value) {
      need(isObject(value) && value.schema === SCHEMA, 'This is not from this game.');
      need(LEVELS.includes(value.level) && MODES.includes(value.mode) && typeof value.sound === 'boolean' && WAITS.includes(value.wait), 'A choice is damaged.');
      need(isObject(value.words) && isObject(value.best) && Array.isArray(value.used) && value.used.every(isWord), 'The words are damaged.');
      const words = {}, best = {};
      for (const [w, d] of Object.entries(value.words)) {
        need(isWord(w) && isObject(d) && whole(d.times) && whole(d.last) && whole(d.miss, 9) && typeof d.learn === 'boolean', 'A found word is damaged.');
        words[w] = { times: d.times, last: d.last, learn: d.learn, miss: d.miss };
      }
      for (const [level, b] of Object.entries(value.best)) {
        need(LEVELS.includes(level) && isObject(b) && whole(b.score, 100) && whole(b.drop ?? 0, 100) && whole(b.streak) && whole(b.cascade ?? 0), 'A best result is damaged.');
        best[level] = { score: b.score, drop: b.drop ?? 0, streak: b.streak, cascade: b.cascade ?? 0 };
      }
      return { schema: SCHEMA, level: value.level, mode: value.mode, sound: value.sound, wait: value.wait, words, used: [...value.used], best, game: game(value.game) };
    }
  };
})();
