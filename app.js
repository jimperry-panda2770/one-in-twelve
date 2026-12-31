'use strict';
/* One in Twelve: the screens. The rules are in engine.js, the words in words.js and what is saved in model.js. */
{
  const { $, esc, ACTIONS, open, allSafe, close, ask, row, button, toast, say, icon, store, talkBtn } = Kit; // the shared kit. See docs/kit.md
  const data = Data.create(Model, { appVersion: APP.version });
  const main = $('#app');
  const voting = !!APP.inbox && typeof Vote === 'object';
  const MODES = { round: 'Round', drop: 'Round Cascade', cascade: 'Cascade', infinite: 'Infinite', relaxed: 'Relaxed' };
  const ABOUT = {
    round: 'Ten words, up to five stars',
    drop: 'Ten words with falling letters, and stars',
    cascade: 'Letters fall, and it keeps going',
    infinite: 'A new grid each time, until you stop',
    relaxed: 'Ten words, no clock, free hints'
  };
  const WAITS = { 0: 'Off', 10: '10 sec', 20: '20 sec', 30: '30 sec', 45: '45 sec' };
  const endless = g => g.mode === 'infinite' || g.mode === 'cascade', scored = g => g.mode === 'round' || g.mode === 'drop', falls = g => g.mode === 'cascade' || g.mode === 'drop';
  const NONE = { score: 0, drop: 0, streak: 0, cascade: 0 }; // each kind of game keeps its own best
  const kind = g => (g.mode === 'cascade' ? 'cascade' : g.mode === 'drop' ? 'drop' : endless(g) ? 'streak' : 'score');
  let loaded = data.load(), state = loaded.state;
  let at = 'home', phase = '', from = null, last = 0, unsaved = 0, turn = 0, beaten = false;
  let falling = null; // how far each letter falls into the next Cascade grid
  let landed = 0; // when the letters will have stopped falling. The clock waits for it
  let over = null, match = null; // the game that just ended, and the Word Match being played

  const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
  const when = time => new Date(time).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
  const big = word => esc(word.toUpperCase());

  function save() {
    unsaved = 0; if (data.save(state)) return true;
    if (data.locked === 'newer') toast('This game was updated in another window. Reload this one, so nothing is lost.');
    else toast('This device wouldn’t save that. Save a backup file from the menu, and check that private browsing is off.');
    return false;
  }

  /* ---------- Shared pieces ---------- */
  const round = (action, picture, label, more = '') => `<button type="button" data-do="${action}" aria-label="${label}" ${more}>${picture}</button>`;
  const noteBtn = () => round('sound', icon('note', !state.sound), 'Sound', `aria-pressed="${state.sound}"`);
  const header = () => `<header class="top" data-safe><b>${esc(APP.name)}</b>${talkBtn()}${state ? noteBtn() : ''}${round('help', icon('help'), 'Help')}${round('menu', icon('more'), 'Menu')}</header>`;
  const playHeader = title => `<header class="top" data-safe><b id="where">${title}</b>${talkBtn()}${noteBtn()}${round('pause', icon('pause'), 'Pause')}</header>`;
  const starRow = (n, look = '') => `<span class="stars5 ${look}" role="img" aria-label="${plural(n, 'star')} out of 5">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i <= n ? 'on' : ''}"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/></svg>`).join('')}</span>`;
  const wordRow = (word, tag = '', note = '') => `<li><div><b class="word">${big(word)}${tag}</b><p>${esc(Words.meaning(word))}</p></div>${note}${round('sayword', icon('aloud'), `Read ${esc(word)} aloud`, `class="rd needs-voice" data-word="${esc(word)}"`)}</li>`;
  const LEARN = ' <span class="tag">To learn</span>';

  // Says a word, then what it means. A reading button works even when sound is off.
  ACTIONS.sayword = pressed => { const w = pressed.dataset.word; Kit.speak(`${w}. ${Words.meaning(w)}.`); };
  ACTIONS.saymeaning = () => { const w = at === 'match' ? match.word : state.game?.word; if (w) Kit.speak(Words.meaning(w)); };
  ACTIONS.sound = () => {
    state.sound = !state.sound; if (!state.sound) Kit.hush(); save();
    for (const b of document.querySelectorAll('[data-do=sound]')) { b.innerHTML = icon('note', !state.sound); b.setAttribute('aria-pressed', state.sound); }
    toast(state.sound ? 'Sound is on.' : 'Sound is off.');
  };

  function go(screen) {
    turn++; Kit.hush(); at = screen; from = null; phase = '';
    document.body.dataset.at = state ? screen : 'trouble';
    ({ home: drawHome, play: drawPlay, done: drawDone, words: drawWords, match: drawMatch, matched: drawMatched })[screen]();
    if (screen !== 'home' && typeof Back === 'object') Back.need(2);
    scrollTo(0, 0); if (screen !== 'play' && screen !== 'match') Kit.banner(); // an update message that waited for the end of the game
  }

  /* ---------- Home ---------- */
  const choice = (name, choices, now, label, look = '') => `<fieldset class="pick ${look}"><legend>${label}</legend>${Object.entries(choices).map(([key, text]) => `<label><input type="radio" name="${name}" value="${key}" ${key === now ? 'checked' : ''}><span>${text}</span></label>`).join('')}</fieldset>`;

  function bestLine() {
    const best = state.best[state.level], level = Engine.LEVELS[state.level];
    if (state.mode === 'relaxed') return 'A calm way to learn new words';
    if (endless(state)) return best?.[kind(state)] ? `Best streak on ${level}: ${best[kind(state)]} without a hint` : `No streak on ${level} yet`;
    const score = best?.[kind(state)]; return score ? `Best on ${level}: ${starRow(Engine.starsFor(score), 'small')} ${score}%` : `No stars on ${level} yet`;
  }

  function drawHome() {
    if (!state) { drawTrouble(); return; }
    const found = Object.keys(state.words).filter(Words.has).length, g = state.game;
    main.innerHTML = `${header()}<main id="main" class="home" data-safe>
      <div class="titled"><h1 tabindex="-1">One word is hiding</h1>${Kit.readBtn('Read this screen aloud')}</div>
      <div class="hero" aria-hidden="true">${'<i></i>'.repeat(25)}</div>
      <p class="lead">Find the only word on 12 lines: across, down or diagonal.</p>
      ${g ? `<button class="btn main" type="button" data-do="resume">Continue<small>${MODES[g.mode]}, ${Engine.LEVELS[g.level]}, word ${g.count + 1}</small></button>` : ''}
      <form id="choose" data-saved>${choice('mode', MODES, state.mode, 'Game', 'games')}<p id="about" class="soft">${ABOUT[state.mode]}</p>${choice('level', Engine.LEVELS, state.level, 'Level')}</form>
      <p id="best">${bestLine()}</p>
      <button class="btn ${g ? '' : 'main'} go" type="button" data-do="play">${g ? 'New game' : 'Play'}</button>
      <div class="two"><button class="btn" type="button" data-do="mywords">${icon('book')}<span>My words<small>${found} of ${Words.count}</small></span></button>
      <button class="btn" type="button" data-do="match">${icon('pair')}<span>Word Match<small>${found < 5 ? `Find ${5 - found} more` : 'Ready'}</small></span></button></div></main>`;
    $('#choose').addEventListener('change', event => { state[event.target.name] = event.target.value; save(); $('#about').textContent = ABOUT[state.mode]; $('#best').innerHTML = bestLine(); });
    light();
  }
  // Lights one of the 12 lines on the small picture, a different one every few seconds.
  let lit = 11;
  function light() { const dots = document.querySelectorAll('.hero i'); if (!dots.length) return; lit = (lit + 5) % 12; dots.forEach((d, i) => d.classList.toggle('on', Engine.LINES[lit].includes(i))); }
  setInterval(() => { if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) light(); }, 2200);

  /* ---------- Playing ---------- */
  ACTIONS.play = () => {
    const start = () => { const { mode, level } = state; beaten = false; state.game = { mode, level, count: 0, streak: 0, top: 0, done: [] }; deal(); };
    if (state.game) ask('Start a new game?', 'The game you haven’t finished will end. Words you found stay in My words.', 'Start a new game', start); else start();
  };
  ACTIONS.resume = () => go('play');

  // The next word and its grid. Cascade carries on from the letters that are left.
  function grid(g, plan) {
    const clean = { ms: 0, letters: 0, meaning: false, hintAt: 0 };
    if (!falls(g)) { const next = Engine.nextWord(g.level, state.used, g.count); state.used = next.used; return { ...clean, word: next.word, ...Engine.makeGrid(next.word, g.level) }; }
    const p = plan ? Cascade.next(plan, g.level, state.used, g.count) : Cascade.start(g.level, state.used, g.count), { word, line } = p.steps[0];
    // Once every word on this level has been played, they can all come back.
    state.used = [...state.used.filter(w => w !== word), word]; const all = Words.all.filter(w => g.level === 'hard' || Words.group(w) === 'easy' || (g.level === 'medium' && Words.group(w) === 'medium'));
    if (all.every(w => state.used.includes(w))) state.used = [word];
    return { ...clean, word, line, grid: Cascade.gridOf(p), plan: p };
  }

  // Deals the first word of a game.
  function deal() {
    state.game = { ...state.game, ...grid(state.game) }; falling = null;
    save(); go('play'); $('#board button').focus({ preventScroll: true });
  }

  // Room is kept for the longest meanings, so the grid never moves when one shows. Which one takes the most lines depends on the screen, so several are measured.
  const LONGEST = Words.all.map(Words.meaning).sort((a, b) => b.length - a.length).slice(0, 40).map(m => `<p>${esc(m)}</p>`).join('');

  /* The letters fall. A phone with animations turned off is respected, unless the person asks for them in Game settings. */
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, slides = () => store.get('slide') ?? !calm();
  // The found letters shrink away first. Gives back how long that takes.
  function leave() {
    if (!falling || !slides()) return 0;
    for (const c of document.querySelectorAll('#board .good, #board .told')) c.animate([{}, { transform: 'scale(0)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
    return 200;
  }
  // Each letter starts above its place, drops, and bounces once. Columns go one after another, and lower letters go first.
  function drop() {
    const far = falling; falling = null; landed = 0; if (!far) return;
    if (!slides()) { if (store.get('slide') === null && !store.get('slidetold')) { store.set('slidetold', true); toast('Your phone has animations turned off, so letters don’t slide. You can turn that on in Game settings.'); } return; }
    cells().forEach((c, i) => {
      if (!far[i]) return; const duration = 440 + far[i] * 50, delay = i % 5 * 30 + (4 - Math.floor(i / 5)) * 15; c.classList.add('fall');
      c.animate([{ transform: `translateY(${far[i] * -100}%)`, easing: 'cubic-bezier(.45, 0, .85, .75)' }, { transform: 'none', offset: .76, easing: 'ease-out' }, { transform: 'translateY(-7%)', offset: .88, easing: 'ease-in' }, { transform: 'none' }], { duration, delay, fill: 'backwards' });
      landed = Math.max(landed, performance.now() + delay + duration);
    });
  }

  const title = g => (endless(g) ? `Word ${g.count + 1}` : `Word ${g.count + 1} of ${Engine.ROUND}`);
  function drawPlay() {
    const g = state.game; if (!g) { go('home'); return; }
    phase = 'seek'; last = performance.now();
    const cost = n => (scored(g) ? `<small>−${n}%</small>` : '');
    main.innerHTML = `${playHeader(title(g))}<main id="main" class="play" data-safe><h1 class="sr" tabindex="-1">Find the hidden word</h1>
      <div class="status">${endless(g) ? `<span>Streak: <b>${g.streak}</b></span>` : `<span class="pips" role="img" aria-label="${plural(g.count, 'word')} done">${Array.from({ length: Engine.ROUND }, (_, i) => `<i class="${i < g.count ? (g.done[i].shown ? 'shown' : 'on') : ''}"></i>`).join('')}</span>`}<span id="score"></span></div>
      <div class="slots" id="slots"></div>
      <div class="room"><div class="clue" id="clue"></div><div class="clue" aria-hidden="true"><div>${LONGEST}</div><i class="rd"></i></div></div>
      <div class="frame"><div id="board" role="group" aria-label="Letters, five rows of five">${[...g.grid].map((l, i) => `<button type="button" data-at="${i}" tabindex="${i ? -1 : 0}" aria-label="${l.toUpperCase()}, row ${Math.floor(i / 5) + 1}, column ${i % 5 + 1}"><b>${l.toUpperCase()}</b></button>`).join('')}</div></div>
      <div class="acts" id="acts"><button class="btn" type="button" data-do="letter">${icon('bulb')}<span>Letter${cost(Engine.LETTER)}</span></button><button class="btn" type="button" data-do="meaning">${icon('book')}<span>Meaning${cost(Engine.MEANING)}</span></button><button class="btn" type="button" data-do="showme">${icon('eye')}<span>Show me</span></button></div></main>`;
    drawHints(); drawScore();
    const board = $('#board');
    drop();
    board.addEventListener('pointerdown', slideStart); board.addEventListener('pointermove', slideMove); board.addEventListener('pointerup', slideEnd); board.addEventListener('pointercancel', () => { slide = null; mark(from === null ? [] : [from]); });
    board.addEventListener('keydown', boardKeys);
  }

  function drawHints() {
    const g = state.game;
    $('#slots').innerHTML = [...g.word].map((l, i) => `<span class="${i < g.letters ? 'on' : ''}">${i < g.letters ? l.toUpperCase() : ''}</span>`).join('');
    $('#slots').setAttribute('role', 'img'); $('#slots').setAttribute('aria-label', g.letters ? `Starts with ${[...g.word.slice(0, g.letters)].join(' ').toUpperCase()}` : 'Five letters, none shown yet');
    $('#clue').innerHTML = g.meaning ? `<p>${esc(Words.meaning(g.word))}</p>${round('saymeaning', icon('aloud'), 'Read the meaning aloud', 'class="rd needs-voice"')}` : `<p class="soft">Slide across the word, or tap its first and last letters.</p>`;
    $('[data-do=letter]').disabled = g.letters >= 5; $('[data-do=meaning]').disabled = g.meaning;
  }
  function drawScore() {
    const g = state.game, el = $('#score'); if (!el || !g) return;
    const text = scored(g) ? `<span class="soft">${clock(g.ms)}</span> <b>${Engine.worth(g)}%</b>` : endless(g) ? `<span class="soft">Best ${Math.max(g.top, state.best[g.level]?.[kind(g)] || 0)}</span>` : '<span class="soft">No rush</span>';
    if (el.innerHTML !== text) el.innerHTML = text;
  }

  // The clock only runs while the grid can be seen. Any open pop-up, or leaving the app, stops it.
  const paused = () => document.hidden || !!document.querySelector('dialog[open]');
  setInterval(() => {
    const now = performance.now(), gone = Math.min(1000, now - last); last = now;
    if (at !== 'play' || phase !== 'seek' || paused() || now < landed) return;
    const g = state.game; g.ms = Math.round(g.ms + gone); unsaved += gone; drawScore(); if (unsaved > 5000) save();
    if (g.plan) g.plan = Cascade.more(g.plan, g.level, state.used, g.count); // a little planning at a time
    const ready = state.wait && g.ms - g.hintAt >= state.wait * 1000 && !(g.letters >= 5 && g.meaning), acts = $('#acts');
    if (ready && !acts.classList.contains('glow')) { acts.classList.add('glow'); say('A hint is ready.'); }
  }, 200);
  const keep = () => { if (at === 'play' && unsaved && state?.game) save(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); }); addEventListener('pagehide', keep);

  const hinted = () => { const g = state.game; g.hintAt = g.ms; if (endless(g)) { g.streak = 0; const s = $('.status b'); if (s) s.textContent = '0'; } $('#acts').classList.remove('glow'); save(); drawHints(); drawScore(); };
  ACTIONS.letter = () => { const g = state.game; if (phase !== 'seek' || g.letters >= 5) return; g.letters++; hinted(); say(`Letter ${g.letters} is ${g.word[g.letters - 1].toUpperCase()}.`); };
  ACTIONS.meaning = () => { const g = state.game; if (phase !== 'seek' || g.meaning) return; g.meaning = true; hinted(); say(Words.meaning(g.word)); };
  ACTIONS.showme = () => { if (phase === 'seek') settle(true); };

  /* Choosing a line. Slide a finger across, or tap both ends. Arrow keys and Enter do the same. */
  const cells = () => [...document.querySelectorAll('#board button')];
  const mark = list => cells().forEach((c, i) => c.classList.toggle('sel', list.includes(i)));
  let slide = null;
  // The letter under a finger. Near the edge of the grid, the closest one.
  function under(event) {
    // While letters fall, it's the one that was touched, not the one that belongs in that place.
    if (performance.now() < landed) { const i = cells().indexOf(document.elementFromPoint(event.clientX, event.clientY)?.closest('#board button')); if (i >= 0) return i; }
    const box = $('#board').getBoundingClientRect(), spot = (p, start, size) => Math.min(4, Math.max(0, Math.floor((p - start) / size * 5)));
    return spot(event.clientY, box.top, box.height) * 5 + spot(event.clientX, box.left, box.width);
  }
  // The letters between two places, when they are on one straight line.
  function between(a, b) {
    const [r, c, y, x] = [Math.floor(a / 5), a % 5, Math.floor(b / 5), b % 5], dy = y - r, dx = x - c, n = Math.max(Math.abs(dx), Math.abs(dy));
    if (dy && dx && Math.abs(dy) !== Math.abs(dx)) return [a];
    return Array.from({ length: n + 1 }, (_, i) => a + (Math.sign(dy) * 5 + Math.sign(dx)) * i);
  }
  function slideStart(event) {
    if (phase !== 'seek' || (event.pointerType === 'mouse' && event.button)) return;
    event.preventDefault(); const i = under(event); slide = { start: i, now: i }; $('#board').setPointerCapture(event.pointerId); cells()[i].focus({ preventScroll: true });
    mark(from === null ? [i] : [from, i]);
  }
  function slideMove(event) {
    if (!slide || phase !== 'seek') return; const i = under(event); if (i === slide.now) return;
    slide.now = i; mark(between(slide.start, i));
  }
  function slideEnd() {
    if (!slide || phase !== 'seek') { slide = null; return; }
    const { start, now } = slide; slide = null;
    if (start === now) { tap(start); return; }
    from = null; const line = Engine.lineMeant(start, now);
    if (line >= 0) guess(line); else { mark([]); say('Slide across all five letters.'); }
  }
  function tap(i) {
    if (from === null || from === i) { from = from === i ? null : i; mark(from === null ? [] : [i]); return; }
    const line = Engine.lineBetween(from, i); if (line >= 0) { from = null; guess(line); } else { from = i; mark([i]); }
  }
  function boardKeys(event) {
    const i = cells().indexOf(event.target); if (i < 0) return;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (phase === 'seek' && !event.repeat) tap(i); return; }
    const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[event.key]; if (!move) return;
    event.preventDefault(); const y = Math.floor(i / 5) + move[0], x = i % 5 + move[1]; if (y < 0 || y > 4 || x < 0 || x > 4) return;
    cells().forEach((c, n) => { c.tabIndex = n === y * 5 + x ? 0 : -1; }); cells()[y * 5 + x].focus();
  }

  function guess(line) {
    const g = state.game; if (line === g.line) { settle(false); return; }
    // Not a word: red, a small shake and a soft buzz. It costs nothing but the time.
    mark([]); phase = 'wrong'; const mine = turn, spots = Engine.LINES[line].map(i => cells()[i]);
    spots.forEach(c => c.classList.add('bad')); if (state.sound) Sounds.play('wrong'); say(`${Engine.readLine(g.grid, line).toUpperCase()} is not the word.`);
    setTimeout(() => { if (mine !== turn) return; spots.forEach(c => c.classList.remove('bad')); phase = 'seek'; last = performance.now(); }, 650);
  }

  // The word was found, or shown.
  function settle(shown) {
    const g = state.game, word = g.word, had = state.words[word]; phase = 'settled'; from = null; mark([]); Kit.hush();
    if (!shown) state.words[word] = { times: (had?.times || 0) + 1, last: Date.now(), learn: false, miss: had?.miss || 0 };
    else state.words[word] = { times: had?.times || 0, last: Date.now(), learn: true, miss: had?.miss || 0 };
    const clean = !shown && !g.letters && !g.meaning, finished = { word, ms: g.ms, letters: g.letters, meaning: g.meaning, shown };
    const done = [...g.done, finished].slice(-Model.MOST), count = g.count + 1, streak = clean ? g.streak + 1 : 0, top = Math.max(g.top, streak), ends = !endless(g) && count >= Engine.ROUND;

    // The next word is dealt and saved now, so closing the app here loses nothing and repeats nothing.
    const line = g.line, ended = { ...g, done, count, streak, top };
    if (ends) { state.game = null; finish(ended, true); } else {
      if (endless(g)) bestStreak(ended);
      if (falls(g)) falling = Cascade.falls(line);
      state.game = { mode: g.mode, level: g.level, count, streak, top, done }; Object.assign(state.game, grid(state.game, g.plan));
      save();
    }

    Engine.LINES[line].forEach((i, n) => { const c = cells()[i]; c.classList.add(shown ? 'told' : 'good'); c.style.setProperty('--n', n); });
    $('#slots').innerHTML = [...word].map(l => `<span class="on">${l.toUpperCase()}</span>`).join(''); $('#slots').setAttribute('aria-label', word.toUpperCase());
    $('#clue').innerHTML = `<p>${esc(Words.meaning(word))}</p>${round('sayword', icon('aloud'), `Read ${esc(word)} aloud`, `class="rd needs-voice" data-word="${esc(word)}"`)}`;
    // The hint buttons stay underneath, out of sight, so the row keeps its height and the grid stays still.
    $('#acts').className = 'acts one'; $('#acts').insertAdjacentHTML('beforeend', `<button class="btn main" type="button" data-do="next">${ends ? 'See how you did' : 'Next word'}</button>`);
    if (scored(g)) $('#score b').textContent = `${Engine.worth(finished)}%`;
    if (endless(g)) $('.status b').textContent = streak; else { const pip = document.querySelectorAll('.pips i')[count - 1]; pip.className = shown ? 'shown' : 'on'; }
    say(shown ? `The word was ${word}.` : `Yes! ${word}.`);

    const mine = turn, start = performance.now(), ready = () => { if (mine !== turn || shown) return; if (paused()) { setTimeout(ready, 400); return; } const left = 1500 - (performance.now() - start); if (left > 0) { setTimeout(ready, left); return; } ACTIONS.next(); };
    if (state.sound && !shown) Sounds.play('found');
    // Reads the word if sound is on, then moves on. Without a voice, it moves on after a moment. After Show me, it waits for a tap.
    setTimeout(() => { if (mine !== turn) return; let spoke = false; if (state.sound) spoke = Kit.speak(word, () => setTimeout(ready, 350)); if (!spoke) ready(); else setTimeout(ready, 5000); }, state.sound && !shown ? 420 : 0);
    if (shown) $('[data-do=next]').focus({ preventScroll: true });
  }
  ACTIONS.next = () => {
    if (phase !== 'settled') return; if (!state.game) { go('done'); return; }
    const deal = () => { go('play'); $('#board button').focus({ preventScroll: true }); }, wait = leave(), mine = turn; if (!wait) { deal(); return; }
    phase = 'leaving'; setTimeout(() => { if (mine === turn) deal(); }, wait);
  };

  function bestStreak(g) { const best = state.best[g.level] || NONE, k = kind(g); if (best[k] && g.top > best[k]) beaten = true; state.best[g.level] = { ...best, [k]: Math.max(best[k], g.top) }; }
  // Works out the result once, and remembers a new best.
  function finish(g, whole) {
    const best = state.best[g.level] || NONE, score = Engine.average(g.done), counts = whole && scored(g), k = kind(g);
    over = { ...g, whole, score, stars: Engine.starsFor(score), record: counts ? score > best[k] : endless(g) && beaten };
    if (counts && score > best[k]) state.best[g.level] = { ...best, [k]: score };
    save();
  }

  /* ---------- Pause ---------- */
  // Back goes home from here. Every other way of closing it carries on with the game. A phone may close it by itself
  // and only say so afterwards, so anything that isn't a tap or Esc is Back.
  let carryOn = false;
  const pauseOpen = () => Kit.sheet.open && !!$('#paused');
  addEventListener('click', () => { if (!Kit.sheet.open) carryOn = true; });
  addEventListener('keydown', event => { if (event.key === 'Escape' && pauseOpen() && !Kit.feed.open) carryOn = true; }, true);
  Kit.sheet.addEventListener('close', () => { if (Kit.sheet.open || !$('#paused') || carryOn || (at !== 'play' && at !== 'match')) return; ACTIONS.home(); });
  ACTIONS.pause = () => {
    if (phase === 'leaving') go('play'); // the next word is already waiting
    carryOn = false;
    if (at === 'match') { open('Paused', `<div class="menu" id="paused">${row('help', 'How to play', 'help')}${row('gear', 'Game settings', 'settings')}${row('look', 'Colors and text size', 'look')}${row('home', 'Leave Word Match', 'home')}</div>`, 'Keep playing'); allSafe(); return; }
    const g = state.game; if (!g || phase === 'settled') { if (g) open('Paused', `<div class="menu" id="paused">${row('home', 'Home, and keep my place', 'home')}</div>`, 'Keep playing'); allSafe(); return; }
    open('Paused', `<p>${title(g)}. The clock has stopped.</p><div class="menu" id="paused">${row('help', 'How to play', 'help')}${row('gear', 'Game settings', 'settings')}${row('look', 'Colors and text size', 'look')}${row('home', 'Home, and keep my place', 'home')}${row('flag', 'End this game', 'endgame')}</div>`, 'Keep playing'); allSafe();
  };
  ACTIONS.home = () => { close(); keep(); go('home'); $('h1').focus(); };
  ACTIONS.endgame = () => ask('End this game?', state.game.count ? `You’ll see the ${plural(state.game.count, 'word')} from this game.` : 'You haven’t finished a word yet.', 'End this game', () => {
    const g = state.game; state.game = null; if (!g.count) { save(); go('home'); return; } finish(g, false); go('done');
  });
  ACTIONS.settings = () => {
    open('Game settings', `<form id="setf" data-saved>${Kit.seg('wait', WAITS, String(state.wait), 'Offer a hint after')}<p class="soft small">The hint buttons glow when the time is up. Nothing is used unless you tap one.</p>${Kit.tick('sound', state.sound, 'Sound, and say each word when it’s found')}${Kit.tick('slide', slides(), 'Slide the letters down in Cascade')}</form>`, 'Done'); allSafe();
    $('#setf').addEventListener('change', event => { if (event.target.name === 'slide') { store.set('slide', event.target.checked); return; } const d = new FormData($('#setf')), sound = d.has('sound'); state.wait = Number(d.get('wait')); if (sound !== state.sound) { state.sound = sound; for (const b of document.querySelectorAll('[data-do=sound]')) { b.innerHTML = icon('note', !sound); b.setAttribute('aria-pressed', sound); } } $('#acts')?.classList.remove('glow'); save(); });
  };

  /* ---------- How it went ---------- */
  function drawDone() {
    const g = over; if (!g) { go('home'); return; }
    const found = g.done.filter(r => !r.shown).length, ms = g.done.reduce((sum, r) => sum + r.ms, 0), starred = g.whole && scored(g);
    const seen = [...new Map(g.done.map(r => [r.word, r])).values()], can = Object.keys(state.words).filter(Words.has).length >= 5;
    const line = starred ? `${g.score}% in ${clock(ms)}, on ${Engine.LEVELS[g.level]}` : endless(g) ? `Best streak in this game: ${g.top} without a hint` : `On ${Engine.LEVELS[g.level]}`;
    main.innerHTML = `${header()}<main id="main" class="done" data-safe><div class="titled"><h1 tabindex="-1">${starred ? ['', 'You finished!', 'Nicely done', 'Good eyes!', 'Great round!', 'Brilliant!'][g.stars] : plural(found, 'word') + ' found'}</h1>${Kit.readBtn('Read this screen aloud')}</div>
      ${starred ? starRow(g.stars, 'large') : ''}<p>${line}</p>${g.record ? '<p class="record">A new best!</p>' : ''}
      <div class="two"><button class="btn main" type="button" data-do="again">Play again</button><button class="btn" type="button" data-do="home">Home</button></div>
      ${can ? `<button class="btn" type="button" data-do="match">${icon('pair')}<span>Play Word Match</span></button>` : ''}
      <h2>Words from this game</h2><ul class="words">${seen.map(r => wordRow(r.word, r.shown ? LEARN : '', starred ? `<b class="pct">${Engine.worth(r)}%</b>` : '')).join('')}</ul></main>`;
    if (state.sound && starred && phase !== 'heard') Sounds.play('done');
    phase = 'heard'; $('h1').focus({ preventScroll: true });
  }
  ACTIONS.again = () => { state.mode = over.mode; state.level = over.level; ACTIONS.play(); };

  /* ---------- My words ---------- */
  ACTIONS.mywords = () => { go('words'); $('h1').focus({ preventScroll: true }); };
  function drawWords() {
    const all = Object.keys(state.words).filter(Words.has).sort();
    main.innerHTML = `${header()}<main id="main" class="mine" data-safe><div class="titled"><h1 tabindex="-1">My words</h1>${Kit.readBtn('Read this screen aloud')}</div>
      <p id="count">${all.length} of ${Words.count} found or shown</p>
      ${all.length ? '<label class="find"><span class="sr">Search my words</span><input id="search" type="search" placeholder="Search my words" autocomplete="off"></label>' : '<p class="soft">Words you find go here, with what they mean.</p>'}
      <ul class="words" id="list"></ul>
      <div class="two"><button class="btn" type="button" data-do="home">Home</button><button class="btn main" type="button" data-do="match">Word Match</button></div></main>`;
    const list = $('#list'), fill = wanted => {
      const hits = all.filter(w => !wanted || w.includes(wanted) || Words.meaning(w).toLowerCase().includes(wanted));
      list.innerHTML = hits.map(w => wordRow(w, state.words[w].learn ? LEARN : '')).join('') || (all.length ? '<li class="none">Nothing found. Try a different word.</li>' : ''); return hits.length;
    };
    fill(''); $('#search')?.addEventListener('input', event => { const n = fill(event.target.value.trim().toLowerCase()); say(n ? `${plural(n, 'word')} found` : 'Nothing found'); });
  }

  /* ---------- Word Match ---------- */
  ACTIONS.match = () => {
    const found = Object.keys(state.words).filter(Words.has); if (found.length < 5) { toast(`Word Match opens when you have five words. You have ${found.length}.`); return; }
    match = { list: Engine.matchWords(state.words), n: 0, stars: 0, missed: [] }; askNext();
  };
  function askNext() { match.word = match.list[match.n]; match.options = Engine.choices(match.word, Object.keys(state.words)); match.wrong = []; go('match'); $('h1').focus({ preventScroll: true }); }
  function drawMatch() {
    const m = match; phase = 'choose';
    main.innerHTML = `${playHeader(`Word Match, ${m.n + 1} of ${m.list.length}`)}<main id="main" class="match" data-safe><h1 tabindex="-1">Which word means this?</h1>
      <div class="ask"><p>${esc(Words.meaning(m.word))}</p>${round('saymeaning', icon('aloud'), 'Read the meaning aloud', 'class="rd needs-voice"')}</div>
      <div class="options">${m.options.map(w => `<button class="btn" type="button" data-do="choose" data-word="${esc(w)}" ${m.wrong.includes(w) ? 'disabled' : ''}>${big(w)}</button>`).join('')}</div>
      <p class="tally">${starRow(m.stars, 'small')}</p></main>`;
  }
  ACTIONS.choose = pressed => {
    if (phase !== 'choose') return; const m = match, w = pressed.dataset.word, d = state.words[m.word], mine = turn;
    if (w !== m.word) {
      m.wrong.push(w); if (!m.missed.includes(m.word)) { m.missed.push(m.word); d.miss = Math.min(9, d.miss + 1); save(); }
      pressed.classList.add('bad'); pressed.disabled = true; if (state.sound) Sounds.play('wrong'); say(`Not ${w}. Try again.`); return;
    }
    phase = 'right'; pressed.classList.add('good'); if (!m.wrong.length) { m.stars++; d.learn = false; d.miss = Math.max(0, d.miss - 1); }
    d.last = Date.now(); save(); $('.tally').innerHTML = starRow(m.stars, 'small'); say(`Yes, ${w}.`);
    const next = () => { if (mine !== turn) return; if (paused()) { setTimeout(next, 400); return; } turn++; m.n++; if (m.n < m.list.length) askNext(); else { go('matched'); $('h1').focus({ preventScroll: true }); } };
    if (state.sound) Sounds.play('found');
    setTimeout(() => { if (mine !== turn) return; const spoke = state.sound && Kit.speak(w, () => setTimeout(next, 350)); setTimeout(next, spoke ? 5000 : 900); }, 400);
  };
  function drawMatched() {
    const m = match, right = m.list.filter(w => !m.missed.includes(w));
    main.innerHTML = `${header()}<main id="main" class="done" data-safe><div class="titled"><h1 tabindex="-1">${m.stars === m.list.length ? 'A perfect match!' : `${m.stars} of ${m.list.length} on the first try`}</h1>${Kit.readBtn('Read this screen aloud')}</div>${starRow(m.stars, 'large')}
      <div class="two"><button class="btn main" type="button" data-do="match">Play again</button><button class="btn" type="button" data-do="home">Home</button></div>
      ${m.missed.length ? `<h2>Worth another look</h2><ul class="words">${m.missed.map(w => wordRow(w)).join('')}</ul>` : ''}${right.length ? `<h2>You knew these</h2><ul class="words">${right.map(w => wordRow(w)).join('')}</ul>` : ''}</main>`;
    if (state.sound && m.stars === m.list.length && phase !== 'heard') Sounds.play('done');
    phase = 'heard';
  }

  /* ---------- When saved information can't be used ---------- */
  // The original is still on the device, and saving is off, so nothing here can harm it.
  function drawTrouble() {
    const newer = loaded.status === 'newer', blocked = loaded.status === 'unavailable'; document.body.dataset.at = 'trouble';
    const [heading, text] = newer ? ['This game needs an update', 'Your words were saved by a newer version. They’re safe, and this version won’t change them.']
      : blocked ? ['This browser won’t let the game save', 'Private browsing or a browser setting is blocking it. Turn that off, then open the game again.']
        : ['Your saved game needs attention', 'The game couldn’t read what’s saved here. It hasn’t been changed or deleted.'];
    main.innerHTML = `${header()}<main id="main" class="trouble" data-safe><h1 tabindex="-1">${heading}</h1><p>${text}</p>
      ${newer ? '<button class="btn main" type="button" data-do="check">Check for an update</button>' : ''}
      ${blocked ? '' : '<button class="btn" type="button" data-do="saveraw">Save a copy of what’s here</button>'}
      ${newer || blocked ? '' : `<button class="btn main" type="button" data-do="backups">Bring back a backup</button><button class="btn" type="button" data-do="setaside">Start fresh</button>`}</main>`;
  }
  ACTIONS.saveraw = () => { Kit.saveFile(data.raw() ?? '', fileName('saved-as-is'), 'text/plain'); toast('Saved. Keep that file in case it’s needed.'); };
  ACTIONS.setaside = () => ask('Start fresh?', 'What’s saved now is kept on this device as an earlier copy.', 'Start fresh', () => put(Model.fresh(), 'set-aside', 'You’re ready to play.'));

  /* ---------- Backup ---------- */
  const fileName = word => { const d = new Date(); return `${APP.id}-${word}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; };
  const has = s => plural(Object.keys(s.words).length, 'word');

  function put(next, why, done) {
    try { state = data.replace(next, why); loaded = { status: 'ok', state }; close(); go('home'); $('h1').focus(); toast(done); } catch (error) { close(); Working.fail(error.message); }
  }
  ACTIONS.backups = () => {
    const kept = data.copies(), WHY = { upgrade: 'before an update', restore: 'before a backup was brought back', 'set-aside': 'when you started fresh' };
    open('Backup', `<p>Your words and best results are only on this device. Save a backup file now and then, and before you change phones.</p>
      ${state ? '<button class="btn main" type="button" data-do="backup">Save a backup file</button>' : ''}
      <label class="btn filel">Bring back a backup file<input id="pick" type="file" accept=".json,application/json"></label>
      ${kept.length ? `<h3>Earlier copies on this device</h3><ul class="copies" data-private>${kept.map(c => `<li><span>${esc(when(c.at))}, ${WHY[c.why] || 'saved copy'}</span><button class="btn" type="button" data-do="bringback" data-key="${esc(c.key)}">Bring back<span class="sr"> the copy from ${esc(when(c.at))}</span></button></li>`).join('')}</ul>` : ''}
      <button class="btn bad" type="button" data-do="erase">Erase everything</button>`);
    allSafe();
    $('#pick').addEventListener('change', async event => {
      const file = event.target.files[0]; if (!file) return;
      try {
        if (file.size > 40 * 1024 * 1024) throw new Data.DataError('large', 'That file is too large to be a backup from this app.');
        const found = data.readBackup(await file.text()), made = Date.parse(found.made);
        ask('Bring back this backup?', `It has ${has(found.state)}${made ? `, saved ${when(made)}` : ''}. ${state ? `It replaces the ${has(state)} here now. ` : ''}A copy of what’s here now is kept first.`, 'Bring it back', () => put(found.state, 'restore', 'Your backup is back.'));
      } catch (error) { event.target.value = ''; Working.fail(error instanceof Data.DataError ? error.message : 'That file couldn’t be opened.'); }
    });
  };
  ACTIONS.backup = () => { Kit.saveFile(data.backup(state), fileName('backup')); close(); toast('Backup file made. Check your downloads.'); };
  ACTIONS.bringback = pressed => {
    try {
      const found = data.readCopy(pressed.dataset.key);
      ask('Bring back this copy?', `It has ${has(found)}. A copy of what’s here now is kept first.`, 'Bring it back', () => put(found, 'restore', 'Your earlier copy is back.'));
    } catch (error) { Working.fail(error.message); }
  };
  ACTIONS.erase = () => ask('Erase everything?', 'Your words, best results and earlier copies on this device will be gone. This can’t be undone unless you saved a backup file.', 'Erase everything', () => { state = data.eraseEverything(); loaded = { status: 'new', state }; go('home'); toast('Everything was erased.'); }, { danger: true });

  /* ---------- Menu ---------- */
  ACTIONS.menu = () => { open('Menu', `<div class="menu">${self.Beta?.menu() ?? ''}${APP.looks ? row('look', 'Colors and text size', 'look') : ''}${state ? row('gear', 'Game settings', 'settings') : ''}${row('save', 'Backup', 'backups')}${row('talk', 'Feedback', 'feedback')}${voting ? Vote.mark(row('talk', 'Vote on ideas', 'vote')) : ''}${APP.share ? row('share', 'Share', 'share') : ''}${row('phone', 'Put it on your phone', 'install')}${row('news', 'What’s new', 'news')}${APP.more ? row('apps', 'More of our apps', 'apps') : ''}${row('lock', 'Privacy', 'privacy')}${row('info', 'About this app', 'credits')}</div>`); allSafe(); };

  ACTIONS.privacy = () => { open('Privacy', `<p>Your words, results, settings and earlier copies stay on this device. There is no account, no advertising and no tracking.</p><p>${APP.inbox ? 'If you send feedback, it includes your stars, your comment, the app’s version and, if you leave the box checked, what you were playing. A picture of the screen goes only if you tick its box. Feedback never includes a name or an email.' + (APP.lastingNumber === false ? '' : ' A random number shows which messages came from the same device.') + (voting ? ` ${Vote.privacy}` : '') : 'Nothing is sent anywhere.'}</p><p>Reading aloud uses only a voice that is stored on your device.</p><p>Like any website, the company that hosts the app’s files can see that a device asked for them.</p><p>Clearing the browser’s data erases your words, so save a backup file now and then.</p>`); allSafe(); };

  /* ---------- Help and the first-use walkthrough ---------- */
  const HELP = [
    ['Find the word', ['One five-letter word is hiding on one of 12 lines: five across, five down and two diagonals. The other lines only look like words.', 'Slide your finger across all five letters, or tap the first letter and then the last. With a keyboard, use the arrow keys and <b>Enter</b>.', 'If it isn’t the word, the line turns red and shakes. That costs nothing but the time.']],
    ['Games', ['<b>Round</b> is ten words, with up to five stars. <b>Round Cascade</b> is the same, but with falling letters.', 'In <b>Cascade</b> and <b>Round Cascade</b>, the grid never starts over. The word you find leaves the grid, the letters above it fall, and new ones drop in. The next word is hiding in the new arrangement. The clock starts when they land.', 'If your phone has animations turned off, letters change without sliding. To see them slide, tap <b>Menu</b>, then <b>Game settings</b>.', '<b>Infinite</b> gives you a whole new grid each time. It and <b>Cascade</b> keep going until you end them from Pause. Your streak is how many words in a row you find without a hint.', '<b>Relaxed</b> is ten words with no clock, no stars and free hints.', 'Tap <b>Pause</b>, then <b>Home, and keep my place</b>, to come back to a game later.']],
    ['Levels', ['<b>Easy</b> uses the most common words. <b>Medium</b> adds more, and <b>Hard</b> can use any of them. At least half of Hard’s words come from the hardest group.', 'On Easy and Medium, words read left to right or top to bottom. On Hard, a word can also run backwards.']],
    ['Hints', ['<b>Letter</b> shows the first letter, then the next one each time. <b>Meaning</b> shows what the word means.', '<b>Show me</b> gives you the word. It’s worth 0%, and goes to <b>My words</b> as one to learn.', 'The hint buttons glow when you’ve looked for a while. Tap <b>Menu</b>, then <b>Game settings</b>, to choose how long, or turn that off.']],
    ['Stars', ['Each word starts at 100%. After ten seconds it loses 1% each second, but time alone never takes it below 40%.', 'A letter costs 8% and the meaning costs 12%. A word you find is always worth at least 20%.', 'Your average for the round gives the stars: 90% is five, 75% is four, 60% is three and 45% is two. Finishing always earns one.']],
    ['My words and Word Match', ['<b>My words</b> keeps every word you’ve found or been shown, with its meaning.', '<b>Word Match</b> opens when you have five words. It shows a meaning, and you tap the word that fits. Each one you get on the first try earns a star. Words you miss come back sooner.']],
    ['Sound and read aloud', ['The music note turns sound on or off. When it’s on, the game says each word you find.', 'The letter A with sound waves reads to you, even when sound is off. It only shows if your device has its own voice.']],
    ['Keep your words safe', ['Your words are only on this device. Tap <b>Menu</b>, then <b>Backup</b>, to save a backup file.']],
    ['Play without a signal', ['After you’ve opened the game once with a signal, it works without one.']],
    ['Updates', ['A message shows when an update is ready. Nothing changes while the game is open unless you tap <b>Update now</b>.', 'If you choose <b>Later</b>, the update may finish after you close the game. It then says which version you have.']],
    ['The Back button', ['Your phone’s Back button closes what’s open. During a game it pauses, and pressing it again goes to the main screen and keeps your place. On the main screen, press it twice to leave.']],
    ...(APP.inbox ? [['Feedback', ['Tap the speech bubble. It’s at the top of every screen, even during a game. The clock stops, and you don’t lose your place.']]] : []),
    ...(voting ? [Vote.topic('Open <b>Menu</b>, then <b>Vote on ideas</b>.')] : []),
    ['Colors and text size', ['Tap <b>Menu</b>, then <b>Colors and text size</b>. For light and dark, <b>System</b> follows your phone.']],
    ...(self.Beta?.on() ? [['Testing', ['This game is still being tested. Tap <b>Menu</b>, then <b>Tester checklist</b>, to see what to try.']]] : [])
  ];
  ACTIONS.help = () => { Kit.help(HELP, row('walk', 'Show me around', 'walk')); allSafe(); };

  const demo = '<div class="demo" aria-hidden="true">WONLCSCANECOICHNSASHCREST</div>'.replace(/>([A-Z]+)</, (_, l) => `>${[...l].map((c, i) => `<i class="${i > 19 ? 'on' : ''}">${c}</i>`).join('')}<`);
  const STEPS = [
    ['Welcome', '<p>One word is hiding in every grid. Here’s how to find it. It takes about a minute.</p>'],
    ['Find the word', `${demo}<p>It’s on one of 12 lines: across, down or diagonal. Slide across it, or tap its first and last letters. Here, it’s CREST.</p>`],
    ['Stuck?', '<p>Letter shows one letter at a time. Meaning tells you what the word means. In a round, hints lower your stars a little.</p>'],
    ['Learn the words', '<p>Every word you find goes into My words. Once you have five, play Word Match.</p>'],
    ['Need a hand?', '<p>The question mark opens Help. The three dots open the menu.</p>']
  ];
  function walk(n) {
    const end = n === STEPS.length - 1;
    open(STEPS[n][0], `<p class="soft small">Step ${n + 1} of ${STEPS.length}</p>${STEPS[n][1]}${end ? '' : button('walkto', 'Next', true).replace('>', ` data-n="${n + 1}">`)}${n ? button('walkto', 'Back').replace('>', ` data-n="${n - 1}">`) : ''}`, end ? 'Start' : 'Skip');
    allSafe(); Kit.whenClosed(() => store.set('walked', true));
  }
  ACTIONS.walk = () => walk(0);
  ACTIONS.walkto = pressed => walk(Number(pressed.dataset.n));

  /* ---------- Start ---------- */
  // Words about the game, never the person, that can go with feedback.
  const NAMES = { home: 'Home', play: 'Playing', done: 'Results', words: 'My words', match: 'Word Match', matched: 'Word Match results' };
  // The hidden word goes by its number in the list, because the feedback form shows this and would give the answer away.
  APP.context = () => {
    if (!state) return 'Screen: Saved game needs attention';
    const g = state.game && at === 'play' ? state.game : null;
    return `Screen: ${NAMES[at]}. Game: ${MODES[g?.mode || state.mode]}. Level: ${Engine.LEVELS[g?.level || state.level]}.${g ? ` Word ${g.count + 1}, number ${Words.all.indexOf(g.word) + 1} in the list. Hints: ${g.letters} letters${g.meaning ? ' and the meaning' : ''}.` : ''}`;
  };
  // The picture for feedback shows the game, even when Feedback was opened from Paused. Letters are hidden behind a pop-up, so they show for just this moment.
  APP.picture = () => {
    if (typeof Snapshot !== 'object') return '';
    const skip = `#update, #ktoast, #kfeed, #leave, #backnote, .working, .sr${APP.leaveOut ? `, ${APP.leaveOut}` : ''}`; document.body.classList.toggle('shot', pauseOpen());
    try { return Snapshot.take(pauseOpen() ? `${skip}, #ksheet` : skip) ? Snapshot.data() : ''; } finally { document.body.classList.remove('shot'); }
  };
  // An update message waits until a game is over.
  APP.busy = () => at === 'play' || at === 'match';
  APP.beforeUpdate = () => { keep(); return true; };

  // Another window played too. Show the newest information, so an old copy is never saved over it.
  addEventListener('storage', event => {
    if (event.key !== data.KEY && event.key !== null) return;
    loaded = data.load(); state = loaded.state; const playing = at === 'play' || at === 'match'; close(); go('home'); if (playing && state) toast('The game carried on in another window.');
  });

  // The phone's Back button: it pauses a game, then goes home. It goes home from anywhere else.
  const back = () => { if (at === 'home' || !state) return false; if (at === 'play' || at === 'match') ACTIONS.pause(); else go('home'); return true; };
  if (typeof Back === 'object') Back.start({ back, depth: () => (at === 'home' || !state ? 1 : 2) });
  go('home');
  Kit.startUpdates();
  if (loaded.status === 'upgraded') toast('Your words were updated for this version. A copy from before is in Backup.');
  if (state && !store.get('walked')) walk(0);
  // Asks the browser not to clear this game's information when space runs low. It may say no.
  navigator.storage?.persist?.().catch(() => {});
}
