'use strict';
/* Cascade: a found word leaves the grid, the letters above it fall, and new ones come in at the top.
   Every new arrangement must hide exactly one word, so the game is planned well ahead.

   plan = { cols, steps }
   cols   the letters of each column from the bottom up. The first five are in the grid, and the rest wait above it. A dot is a letter not chosen yet.
   steps  the words to come, in order, and the line each will be on

   Each letter leaves with its word, so no two words ever need the same letter. Planning 16 words ahead means that nearly every letter
   belongs to a word before it is seen. Without that, letters nobody needs pile up at the bottom, and words only fit on the top line.
   A letter that can be seen never changes. */
self.Cascade = (() => {
  const AHEAD = 16, ENOUGH = 8;
  const column = at => at % 5, row = at => Math.floor(at / 5);
  const gridOf = plan => Array.from({ length: 25 }, (_, at) => plan.cols[column(at)][4 - row(at)]).join('');

  // For each place in the new grid, how many rows its letter falls when a line leaves.
  function falls(line) {
    const gone = Engine.LINES[line], out = Array(25).fill(0);
    for (let c = 0; c < 5; c++) {
      const left = []; for (let r = 4; r >= 0; r--) if (!gone.includes(r * 5 + c)) left.push(r);
      for (let i = 0; i < 5; i++) out[(4 - i) * 5 + c] = i < left.length ? 4 - i - left[i] : 5 - left.length;
    }
    return out;
  }
  // From the top down, so the places still to be removed don't move.
  function remove(cols, line) { const out = cols.map(c => [...c]); for (const at of [...Engine.LINES[line]].sort((a, b) => a - b)) out[column(at)].splice(4 - row(at), 1); return out; }

  // Turns a saved plan into letters that are shared between all the grids to come, so choosing one shows everywhere.
  function lay(plan) {
    let id = 0; const all = plan.cols.map(c => [...c].map(l => ({ l: l === '.' ? '' : l, own: false, id: id++ }))), grids = []; let now = all.map(c => [...c]);
    const grow = () => now.forEach((c, i) => { while (c.length < 5) { const x = { l: '', own: false, id: id++ }; c.push(x); all[i].push(x); } });
    const show = line => { grow(); const cells = Array.from({ length: 25 }, (_, at) => now[column(at)][4 - row(at)]); grids.push({ line, cells }); return cells; };
    for (const s of plan.steps) { const cells = show(s.line); for (const at of Engine.LINES[s.line]) cells[at].own = true; now = remove(now, s.line); }
    show(-1); // the grid after the last planned word
    return { all, grids };
  }
  const text = ({ all }) => all.map(c => c.map(x => x.l || '.').join('').replace(/\.+$/, '').padEnd(5, '.'));

  /* Finds every line, now or later, that any of these letters is on. Gives back a question to ask as the letters change:
     do they spell something they shouldn't, even on a line that still has letters to choose? */
  const EVERY = [...Engine.LINES, ...Engine.SHORT];
  function watch(grids, letters) {
    const lines = [], known = new Set();
    for (const { line, cells } of grids) EVERY.forEach((l, i) => {
      if (i === line) return; const found = l.map(at => cells[at]); if (!found.some(x => letters.includes(x))) return;
      const id = found.map(x => x.id).join(); if (!known.has(id)) { known.add(id); lines.push(found); } // the same letters often stay side by side for several grids
    });
    return () => lines.some(found => { let t = ''; for (const x of found) t += x.l || '.'; return Engine.taken(t); });
  }

  // Adds one word at the end of the plan. Gives back the new plan, or null when none was found.
  function add(plan, level, avoid, count, random, most = 99) {
    const laid = lay(plan), { grids } = laid, last = grids.at(-1), waiting = plan.steps.map(s => s.word), words = Engine.shuffle(Engine.pool(level, count + plan.steps.length, random), random);
    const lines = Engine.shuffle([...Array(12).keys(), 2, 3, 3, 3, 4, 4, 4, 4, 4, 8, 9], random).slice(0, most), turned = level === 'hard' && random() < .5; // lower lines are listed more often, because words fit there less often
    for (const line of lines) {
      const cells = Engine.LINES[line].map(at => last.cells[at]), was = cells.map(x => x.l), fresh = cells.filter(x => !x.l); let tries = 0; last.line = line;
      if (watch([last], last.cells.filter(x => x.l))()) continue; const spoils = watch(grids, fresh);
      for (const word of words) {
        const letters = turned ? Engine.backwards(word) : word; if (was.some((l, i) => l && l !== letters[i]) || waiting.includes(word) || avoid.includes(word)) continue;
        if (++tries > 60) break;
        cells.forEach((x, i) => { x.l = letters[i]; }); if (!spoils()) return { cols: text(laid), steps: [...plan.steps, { word, line }] };
        cells.forEach((x, i) => { x.l = was[i]; });
      }
    }
    return null;
  }

  // Chooses the few letters that are about to be seen and belong to no word. Gives back null when none fits.
  function settle(plan, random) {
    const laid = lay(plan);
    for (const x of laid.grids[0].cells) if (!x.l) {
      const spoils = watch(laid.grids, [x]); let good = false; for (let n = 0; n < 40 && !good; n++) { x.l = Engine.anyLetter(random); good = !spoils(); } if (!good) return null;
    }
    return { cols: text(laid), steps: plan.steps };
  }

  // Forgets the last planned words, and the letters only they needed. Never the one on the screen.
  // seen is how many letters of each column people can already see. Those never change.
  function forget(plan, n, seen) {
    const steps = plan.steps.slice(0, Math.max(1, plan.steps.length - n)), laid = lay({ cols: plan.cols, steps });
    laid.all.forEach((c, i) => c.forEach((x, k) => { if (!x.own && k >= seen[i]) x.l = ''; })); return { cols: text(laid), steps };
  }

  /* Fills the plan up again. When no word fits, it goes back a few words and tries another way.
     count is how many words were played before the first one here. avoid holds words that were used already. */
  function extend(plan, level, avoid, count, random, seen) {
    let now = plan;
    for (let n = 0; n < 400; n++) {
      if (now.steps.length >= AHEAD) { const done = settle(now, random); if (done) return done; now = forget(now, 6, seen); continue; }
      const more = add(now, level, n < 200 ? avoid : [], count, random); if (more) now = more; else now = forget(now, 1 + Math.floor(random() * 5), seen);
    }
    return null;
  }

  function start(level, avoid = [], count = 0, random = Math.random) {
    for (;;) {
      const empty = { cols: Array(5).fill('.....'), steps: [] }, first = add(empty, level, avoid, count, random) || add(empty, level, [], count, random), plan = first && extend(first, level, avoid, count, random, [0, 0, 0, 0, 0]);
      if (plan) return plan;
    }
  }

  /* One small step of planning, to do while someone is looking for a word, so finding it never has to wait.
     It may add a word at the end, or take some off to try another way. What is on the screen stays the same. */
  function more(plan, level, avoid, count, random = Math.random) {
    if (plan.steps.length >= AHEAD) return plan;
    const added = add(plan, level, avoid, count, random, 2); if (added || random() < .7) return added || plan;
    return forget(plan, 1 + Math.floor(random() * 4), [5, 5, 5, 5, 5]);
  }

  // The first word leaves, the letters fall, and the plan is filled up again if it is getting short. A new grid is the way out if a plan could ever get stuck.
  function next(plan, level, avoid, count, random = Math.random) {
    const gone = plan.steps[0].line, cols = remove(plan.cols.map(c => [...c]), gone).map(c => c.join('').padEnd(5, '.'));
    const seen = [0, 1, 2, 3, 4].map(c => 5 - Engine.LINES[gone].filter(at => column(at) === c).length);
    const left = { cols, steps: plan.steps.slice(1) }, ready = left.steps.length >= ENOUGH && settle(left, random); if (ready) return ready;
    return extend(left, level, avoid, count, random, seen) || start(level, avoid, count, random);
  }

  return { AHEAD, start, next, more, gridOf, falls };
})();
