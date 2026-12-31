'use strict';
/* The rules of the game: the 12 lines, the grid maker, the score and which words come next.
   Nothing here touches the screen or what is saved, so tests/unit/engine.test.js can check all of it. */
self.Engine = (() => {
  const SIZE = 5, ROUND = 10;
  const FREE = 10, TIME_FLOOR = 40, FLOOR = 20, LETTER = 8, MEANING = 12; // seconds without a cost, and percents
  const LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  const NEAR = { easy: 2, medium: 4, hard: 6 }; // how many lines are made to look almost like a word

  // Five across, five down and two diagonals. Each is a list of five places in the grid, counted from 0 at the top left.
  const five = make => Array.from({ length: SIZE }, (_, i) => make(i));
  const LINES = [...five(r => five(c => r * SIZE + c)), ...five(c => five(r => r * SIZE + c)), five(i => i * 6), five(i => 4 + i * 4)];

  // The short diagonals, of three and four letters. A word is never hidden there, but a rude one mustn't turn up there either.
  const SHORT = [];
  for (const step of [1, -1]) for (let start = 0; start < 25; start++) {
    const r = Math.floor(start / 5), c = start % 5; if (r && c !== (step > 0 ? 0 : 4)) continue;
    const line = []; for (let y = r, x = c; y < 5 && x >= 0 && x < 5; y++, x += step) line.push(y * 5 + x);
    if (line.length === 3 || line.length === 4) SHORT.push(line);
  }

  const backwards = text => [...text].reverse().join('');
  const pick = (list, random) => list[Math.floor(random() * list.length)];
  function shuffle(list, random = Math.random) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  const readLine = (grid, line) => LINES[line].map(at => grid[at]).join('');

  // The line that starts at one place and ends at another, in either direction, or -1.
  const lineBetween = (from, to) => LINES.findIndex(l => (l[0] === from && l[4] === to) || (l[4] === from && l[0] === to));

  // Which line someone meant by sliding from one place to another. A slide that stops one letter short still counts.
  function lineMeant(from, to) {
    const exact = lineBetween(from, to); if (exact >= 0) return exact;
    return LINES.findIndex(l => { const a = l.indexOf(from), b = l.indexOf(to); return a >= 0 && b >= 0 && Math.abs(a - b) === 3; });
  }

  /* ---------- Making a grid ---------- */
  const VOWELS = 'aaaeeeeiiioouu', OTHERS = 'bccddffgghhkllllmmnnnnpprrrrrssssstttttvwwy';
  const isVowel = letter => 'aeiou'.includes(letter);

  // True when these letters could be mistaken for a word, or hold a short rude one, read either way. A dot is a letter not chosen yet.
  function taken(text) {
    for (const t of [text, backwards(text)]) {
      for (let n = 3; n <= t.length; n++) for (let i = 0; i + n <= t.length; i++) { const part = t.slice(i, i + n); if (!part.includes('.') && Known.has(part)) return true; }
    }
    return false;
  }

  // Every problem with a grid, so a test can explain one. An empty list means that only the hidden word can be found.
  function problems(grid, line, word) {
    const out = [], found = readLine(grid, line);
    if (found !== word && backwards(found) !== word) out.push(`${word} is not on its line`);
    if (Known.has(backwards(word))) out.push(`${word} is another word backwards`);
    LINES.forEach((_, i) => { if (i !== line && taken(readLine(grid, i))) out.push(`line ${i} reads ${readLine(grid, i)}`); });
    for (const l of SHORT) { const t = l.map(at => grid[at]).join(''); if (taken(t)) out.push(`a short diagonal reads ${t}`); }
    return out;
  }

  // Puts something close to a word on a line, such as PLONT, without changing letters that are there already.
  function almost(cells, line, words, random) {
    for (let tries = 0; tries < 40; tries++) {
      const text = [...pick(words, random)]; if (random() < .15) text.reverse();
      let changed = 0; LINES[line].forEach((at, i) => { if (cells[at] && cells[at] !== text[i]) { text[i] = cells[at]; changed++; } });
      if (changed > 2) continue;
      if (!changed) { const i = pick([1, 2, 3, 4].filter(n => !cells[LINES[line][n]]), random); if (i === undefined) return; const now = text[i]; do text[i] = pick([...(isVowel(now) ? VOWELS : OTHERS)], random); while (text[i] === now); }
      if (taken(text.join(''))) continue;
      LINES[line].forEach((at, i) => { cells[at] = text[i]; }); return;
    }
  }

  const anyLetter = random => pick([...(random() < .38 ? VOWELS : OTHERS)], random);

  // Hides one word. Gives back the 25 letters, and the line the word is on.
  function makeGrid(word, level = 'easy', random = Math.random) {
    for (let tries = 0; tries < 5000; tries++) {
      const line = Math.floor(random() * LINES.length), turned = level === 'hard' && random() < .5, cells = Array(25).fill('');
      const letters = turned ? backwards(word) : word; LINES[line].forEach((at, i) => { cells[at] = letters[i]; });
      const others = shuffle(LINES.map((_, i) => i).filter(i => i !== line), random);
      for (const i of others.slice(0, NEAR[level])) almost(cells, i, Words.all, random);
      for (let at = 0; at < 25; at++) if (!cells[at]) cells[at] = anyLetter(random);
      const grid = cells.join(''); if (!problems(grid, line, word).length) return { grid, line };
    }
    throw new Error(`No grid could be made for ${word}.`);
  }

  /* ---------- Score ---------- */
  // What one word is worth, in percent. Time alone never takes it below 40, and hints never below 20.
  function worth({ ms = 0, letters = 0, meaning = false, shown = false } = {}) {
    if (shown) return 0;
    const late = Math.max(0, Math.floor(ms / 1000) - FREE);
    return Math.max(FLOOR, Math.max(TIME_FLOOR, 100 - late) - letters * LETTER - (meaning ? MEANING : 0));
  }
  const average = list => (list.length ? Math.round(list.reduce((sum, r) => sum + worth(r), 0) / list.length) : 0);
  const starsFor = percent => (percent >= 90 ? 5 : percent >= 75 ? 4 : percent >= 60 ? 3 : percent >= 45 ? 2 : 1);

  /* ---------- Which word comes next ---------- */
  // The words that can be used at one place in a game, counted from 0. On Hard, every other one is from the hardest group, and some of the rest are too.
  function pool(level, n, random) {
    const { easy, medium, hard } = Words.groups;
    return (level === 'easy' ? [easy] : level === 'medium' ? [easy, medium] : n % 2 === 0 || random() < .3 ? [hard] : [easy, medium]).flat();
  }

  /* used: words already played. None comes back until its groups run out.
     On Hard, five or more of every ten words come from the hardest group. n is the word's place in the game, from 0. */
  function nextWord(level, used, n = 0, random = Math.random) {
    const all = pool(level, n, random); let left = all.filter(w => !used.includes(w)), next = used;
    if (!left.length) { const last = used.at(-1); next = used.filter(w => !all.includes(w)); left = all.filter(w => w !== last); }
    const word = pick(left, random); return { word, used: [...next, word] };
  }

  /* ---------- Word Match ---------- */
  // Chooses up to five words to ask about. Words that were missed or shown come up more often, then ones not seen for a while.
  function matchWords(words, random = Math.random, count = 5) {
    const left = Object.entries(words).filter(([w]) => Words.has(w)).map(([w, d]) => ({ w, weight: 1 + d.miss * 4 + (d.learn ? 3 : 0) })), out = [];
    while (out.length < count && left.length) {
      let at = random() * left.reduce((sum, x) => sum + x.weight, 0), i = 0;
      while (i < left.length - 1 && (at -= left[i].weight) > 0) i++;
      out.push(left.splice(i, 1)[0].w);
    }
    return out;
  }
  // The right word and four others that don't mean nearly the same. Found words come first.
  function choices(word, found, random = Math.random) {
    const out = [word];
    for (const w of [...shuffle(found, random), ...shuffle(Words.all, random)]) {
      if (out.length === 5) break;
      if (Words.has(w) && !out.includes(w) && !out.some(o => Words.alike(o, w))) out.push(w);
    }
    return shuffle(out, random);
  }

  return { ROUND, LINES, SHORT, LEVELS, LETTER, MEANING, backwards, shuffle, readLine, taken, anyLetter, pool, lineBetween, lineMeant, problems, makeGrid, worth, average, starsFor, nextWord, matchWords, choices };
})();
