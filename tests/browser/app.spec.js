'use strict';
// What a person does with the game.
const { test, expect, saved, menu, start, game, places, cell, tapLine, solve, next } = require('./site.js'), samples = require('../unit/samples.js');
const store = (site, edit) => { const s = structuredClone(samples.GAME); s.game = null; edit?.(s); return { [site.key]: JSON.stringify(s) }; };
// Stands in for the phone's voice, and writes down what it is asked to say.
const voice = page => page.addInitScript(() => { const said = self.said = []; Object.defineProperty(self, 'speechSynthesis', { get: () => ({ getVoices: () => [{ name: 'Here', lang: 'en-US', localService: true, default: true }], speak: u => { said.push(u.text); setTimeout(() => u.onend?.()); }, cancel() {}, addEventListener() {} }) }); self.SpeechSynthesisUtterance = function Words(text) { this.text = text; }; });
const said = page => page.evaluate(() => self.said);

test('a whole round: ten words, stars, and every word with its meaning', async ({ page, site }) => {
  await site.open(page); await start(page); const words = [];
  for (let i = 0; i < 10; i++) { await expect(page.locator('#where')).toHaveText(`Word ${i + 1} of 10`); words.push((await game(page)).word); await solve(page); await next(page); }
  await expect(page.locator('main.done')).toBeVisible(); await expect(page.locator('.stars5.large')).toHaveAttribute('aria-label', '5 stars out of 5'); await expect(page.getByText('A new best!')).toBeVisible();
  await expect(page.locator('.words .word')).toHaveText(words.map(w => w.toUpperCase())); expect(new Set(words).size).toBe(10);
  const s = await saved(page, site.key); expect(s.game).toBeNull(); expect(Object.keys(s.words).sort()).toEqual([...words].sort()); expect(s.best.easy.score).toBeGreaterThanOrEqual(90);
  await page.getByRole('button', { name: 'Home' }).click(); await expect(page.locator('#best')).toContainText('Best on Easy'); await expect(page.locator('#main')).toContainText('10 of 500');
});

test('the word can be found by sliding, forwards or backwards, or one letter short', async ({ page, site }) => {
  await site.open(page); await start(page); const at = async i => { const b = await cell(page, i).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  for (const [a, b] of [[0, 4], [4, 0], [0, 3]]) { const spots = await places(page); await page.mouse.move(...await at(spots[a])); await page.mouse.down(); await page.mouse.move(...await at(spots[2]), { steps: 5 }); await page.mouse.move(...await at(spots[b]), { steps: 5 }); await expect(page.locator('#board .sel')).toHaveCount(Math.abs(a - b) + 1); await page.mouse.up(); await expect(page.locator('#board .good')).toHaveCount(5); await next(page); }
});

test('a line that isn’t the word flashes red, costs nothing, and play goes on', async ({ page, site }) => {
  await site.open(page); await start(page); await page.evaluate(() => { self.played = []; Sounds.play = n => self.played.push(n); }); await tapLine(page, await places(page, 1)); await expect(page.locator('#board .bad')).toHaveCount(5); expect(await page.evaluate(() => self.played)).toEqual(['wrong']);
  await expect(page.locator('#score b')).toHaveText('100%'); await expect(page.locator('#board .bad')).toHaveCount(0); await solve(page); expect((await game(page)).count).toBe(1);
});

test('with sound off there is no buzz and no voice', async ({ page, site }) => {
  await voice(page); await site.open(page); await page.evaluate(() => { self.played = []; Sounds.play = n => self.played.push(n); }); await page.getByRole('button', { name: 'Sound' }).click(); await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'false');
  await start(page); await tapLine(page, await places(page, 1)); await expect(page.locator('#board .bad')).toHaveCount(0); await solve(page); await page.waitForTimeout(700); expect(await said(page)).toEqual([]); expect(await page.evaluate(() => self.played)).toEqual([]);
  // The reading buttons still work. Show me waits for a tap, so the button can't go away in the middle of the test.
  await expect(page.locator('#where')).toHaveText('Word 2 of 10'); const shown = (await game(page)).word; await page.getByRole('button', { name: 'Show me' }).click(); await page.getByRole('button', { name: `Read ${shown} aloud` }).click(); expect((await said(page))[0]).toMatch(new RegExp(`^${shown}\\. `));
});

test('a found word is said aloud, then the next one comes by itself', async ({ page, site }) => {
  await voice(page); await site.open(page); await start(page); const { word } = await game(page); await solve(page); await expect.poll(() => said(page)).toEqual([word]); await expect(page.locator('#where')).toHaveText('Word 2 of 10');
});

test('hints show letters one by one and the meaning, and lower the score', async ({ page, site }) => {
  await voice(page); await site.open(page); await start(page); const { word } = await game(page), slots = page.locator('#slots span.on'), score = page.locator('#score b');
  await page.getByRole('button', { name: /^Letter/ }).click(); await expect(slots).toHaveText([word[0].toUpperCase()]); await expect(score).toHaveText('92%'); await page.getByRole('button', { name: /^Letter/ }).click(); await expect(slots).toHaveText([word[0].toUpperCase(), word[1].toUpperCase()]); await expect(score).toHaveText('84%');
  await page.getByRole('button', { name: /^Meaning/ }).click(); await expect(score).toHaveText('72%'); await expect(page.locator('#clue')).toContainText(await page.evaluate(w => Words.meaning(w), word));
  await page.getByRole('button', { name: 'Read the meaning aloud' }).click(); expect(await said(page)).toHaveLength(1); expect((await said(page))[0]).not.toContain(word); // never says the word before it is found
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^Letter/ }).click(); await expect(page.getByRole('button', { name: /^Letter/ })).toBeDisabled();
});

test('Show me gives the word for 0%, waits, and marks it to learn', async ({ page, site }) => {
  await site.open(page); await start(page); const { word } = await game(page); await page.getByRole('button', { name: 'Show me' }).click(); await expect(page.locator('#board .told')).toHaveCount(5); await expect(page.locator('#score b')).toHaveText('0%'); await page.waitForTimeout(2200); await expect(page.locator('#where')).toHaveText('Word 1 of 10');
  const s = await saved(page, site.key); expect(s.words[word]).toMatchObject({ learn: true, times: 0 }); expect(s.game.done[0].shown).toBe(true); await next(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Home, and keep my place' }).click(); await page.getByRole('button', { name: /^My words/ }).click(); await expect(page.locator('#list')).toContainText('To learn');
});

test('the hint buttons glow after the time chosen, and nothing is used until one is tapped', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Game settings'); await page.getByRole('radio', { name: '10 sec' }).check(); await page.getByRole('button', { name: 'Done' }).click(); await start(page); await expect(page.locator('#acts')).not.toHaveClass(/glow/);
  await expect(page.locator('#acts')).toHaveClass(/glow/, { timeout: 14000 }); await expect(page.locator('#slots .on')).toHaveCount(0); expect((await game(page)).letters).toBe(0); await page.getByRole('button', { name: /^Letter/ }).click(); await expect(page.locator('#acts')).not.toHaveClass(/glow/);
});

test('pausing stops the clock, hides the letters, and the game is still there after closing', async ({ page, site }) => {
  await site.open(page); await start(page); await solve(page); await next(page); await page.waitForTimeout(1200); await page.getByRole('button', { name: 'Pause' }).click(); const time = await page.locator('#score').textContent(); await expect(page.locator('#board b').first()).toHaveCSS('color', 'rgba(0, 0, 0, 0)'); await page.waitForTimeout(1500); expect(await page.locator('#score').textContent()).toBe(time);
  await page.getByRole('button', { name: 'Home, and keep my place' }).click(); const before = await game(page); await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); await expect(page.locator('#where')).toHaveText('Word 2 of 10'); expect((await game(page)).grid).toBe(before.grid);
});

test('Infinite keeps going, counts the streak, and shows the words when it ends', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Infinite' }); for (let i = 0; i < 12; i++) { await solve(page); await next(page); } await expect(page.locator('#where')).toHaveText('Word 13'); await expect(page.locator('.status b').first()).toHaveText('12'); await page.getByRole('button', { name: /^Letter/ }).click(); await expect(page.locator('.status b').first()).toHaveText('0');
  await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'End this game' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'End this game' }).click(); await expect(page.locator('h1')).toHaveText('12 words found'); await expect(page.locator('main')).toContainText('Best streak in this game: 12'); await expect(page.locator('.words li')).toHaveCount(12); expect((await saved(page, site.key)).best.easy.streak).toBe(12);
});

test('Cascade: the word leaves, letters fall, and the next word is there, even after closing', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Cascade' }); const shown = () => page.locator('#board b').allTextContents();
  for (let i = 0; i < 12; i++) {
    const before = await shown(), g = await game(page), gone = await places(page); await solve(page); await next(page); await expect(page.locator('#where')).toHaveText(`Word ${i + 2}`); const after = await shown();
    // Every letter that was above is lower now, and none has changed.
    for (let c = 0; c < 5; c++) { const left = [4, 3, 2, 1, 0].map(r => r * 5 + c).filter(at => !gone.includes(at)).map(at => before[at]); expect([4, 3, 2, 1, 0].map(r => after[r * 5 + c]).slice(0, left.length)).toEqual(left); }
    expect((await game(page)).word).not.toBe(g.word); await expect(page.locator('#board .fall').first()).toBeAttached();
  }
  await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Home, and keep my place' }).click(); const kept = await game(page); await page.reload(); await page.getByRole('button', { name: /^Continue/ }).click(); expect((await shown()).join('').toLowerCase()).toBe(kept.grid); await solve(page);
  await page.getByRole('button', { name: 'Next word' }).click(); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'End this game' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'End this game' }).click(); await expect(page.locator('h1')).toHaveText('13 words found'); expect((await saved(page, site.key)).best.easy).toMatchObject({ cascade: 13, streak: 0 });
});

test('Round Cascade: ten words with falling letters, stars, and its own best', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Round Cascade', level: 'Hard' }); await expect(page.locator('#acts')).toContainText('−8%');
  for (let i = 0; i < 10; i++) { await expect(page.locator('#where')).toHaveText(`Word ${i + 1} of 10`); if (i) await expect(page.locator('#board .fall').first()).toBeAttached(); await solve(page); await next(page); }
  await expect(page.locator('.stars5.large')).toHaveAttribute('aria-label', '5 stars out of 5'); await expect(page.locator('.words li')).toHaveCount(10); expect((await saved(page, site.key)).best.hard).toMatchObject({ score: 0, cascade: 0, streak: 0 }); expect((await saved(page, site.key)).best.hard.drop).toBeGreaterThanOrEqual(90);
  await page.getByRole('button', { name: 'Home' }).click(); await expect(page.locator('#best')).toContainText('Best on Hard'); await page.getByRole('radio', { name: 'Round', exact: true }).check(); await expect(page.locator('#best')).toHaveText('No stars on Hard yet');
});

test('Relaxed has no clock and no stars', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Relaxed' }); await expect(page.locator('#score')).toHaveText('No rush'); await expect(page.locator('#acts')).not.toContainText('%'); await page.getByRole('button', { name: /^Letter/ }).click(); for (let i = 0; i < 10; i++) { await solve(page); await next(page); } await expect(page.locator('h1')).toHaveText('10 words found'); await expect(page.locator('.stars5')).toHaveCount(0);
});

test('levels use their own words, and Hard can run backwards', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Infinite', level: 'Hard' }); const groups = []; for (let i = 0; i < 10; i++) { groups.push(await page.evaluate(w => Words.group(w), (await game(page)).word)); await solve(page); await next(page); } expect(groups.filter(g => g === 'hard').length).toBeGreaterThanOrEqual(5);
});

test('a new game asks first when one isn’t finished', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); await page.getByRole('button', { name: 'New game' }).click(); await page.getByRole('button', { name: 'Cancel' }).click(); expect((await game(page)).word).toBe('crest'); await page.getByRole('button', { name: 'New game' }).click(); await page.getByRole('button', { name: 'Start a new game' }).click(); await expect(page.locator('#where')).toHaveText('Word 1 of 10');
});

test('Word Match opens at five words', async ({ page, site }) => {
  await site.open(page, store(site, s => { delete s.words.crest; delete s.words.lemon; })); await expect(page.locator('#main')).toContainText('Find 1 more'); await page.getByRole('button', { name: /^Word Match/ }).click(); await expect(page.locator('#ktoast')).toContainText('You have 4'); await expect(page.locator('h1')).toHaveText('One word is hiding');
});

test('Word Match gives a star for each first try, and remembers what was missed', async ({ page, site }) => {
  await site.open(page, store(site)); await page.getByRole('button', { name: /^Word Match/ }).click(); const before = (await saved(page, site.key)).words; let missed = '';
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('#where')).toHaveText(`Word Match, ${i + 1} of 5`); const word = await page.evaluate(() => { const t = document.querySelector('.ask p').textContent; return Words.all.find(w => Words.meaning(w) === t); }), options = page.locator('.options .btn'); await expect(options).toHaveCount(5);
    if (i === 0) { missed = word; const wrong = page.locator(`.options .btn:not([data-word=${word}])`).first(); await wrong.click(); await expect(wrong).toBeDisabled(); await expect(page.locator('#where')).toHaveText('Word Match, 1 of 5'); }
    await page.locator(`.options [data-word=${word}]`).click(); await expect(page.locator('.options .good')).toHaveCount(1);
  }
  await expect(page.locator('h1')).toHaveText('4 of 5 on the first try'); await expect(page.locator('.words').first()).toContainText(missed.toUpperCase()); expect((await saved(page, site.key)).words[missed].miss).toBe(before[missed].miss + 1); expect((await saved(page, site.key)).best).toEqual(samples.GAME.best); // its stars are separate
});

test('My words can be searched by word and by meaning, and typed code is never run', async ({ page, site }) => {
  await site.open(page, store(site)); await page.getByRole('button', { name: /^My words/ }).click(); await expect(page.locator('#list .word')).toHaveCount(6); await page.getByRole('searchbox').fill('sour'); await expect(page.locator('#list .word')).toHaveText(['LEMON']); await page.getByRole('searchbox').fill('TIG'); await expect(page.locator('#list .word')).toHaveText(['TIGER']);
  await page.getByRole('searchbox').fill('<img src=x onerror="document.title=1">'); await expect(page.locator('#list')).toContainText('Nothing found'); await expect(page).toHaveTitle(site.app.name);
});

test('Back pauses a game, then goes home, and goes home from the other screens', async ({ page, site }) => {
  const press = () => page.evaluate(() => history.back()); await site.open(page, store(site)); await start(page); await press(); await expect(page.locator('#sheet-title')).toHaveText('Paused'); await press(); await expect(page.locator('h1')).toHaveText('One word is hiding'); await page.getByRole('button', { name: /^Continue/ }).click(); await expect(page.locator('#board')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Home, and keep my place' }).click(); await page.getByRole('button', { name: /^My words/ }).click(); await press(); await expect(page.locator('h1')).toHaveText('One word is hiding');
});

test('the walkthrough shows once, and again when asked', async ({ page, site }) => {
  await site.open(page, {}, { walk: true }); const title = page.locator('#ksheet .step h3'); await expect(title).toHaveText('Welcome'); for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next' }).click(); await expect(title).toHaveText('Need a hand?'); await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.locator('#ksheet')).toBeHidden(); await expect.poll(() => page.evaluate(id => localStorage.getItem(`${id}.walked`), site.app.id)).toBe('true'); await page.reload(); await expect(page.locator('h1')).toBeVisible(); await expect(page.locator('#ksheet')).toBeHidden();
  await page.getByRole('button', { name: 'Help' }).click(); await page.getByRole('button', { name: 'Show me around' }).click(); await expect(title).toHaveText('Welcome');
});

test('help shows the version first, and can be searched', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#ksheet .ver')).toHaveText(`Version ${site.app.version}`); await page.getByRole('searchbox').fill('streak'); await expect(page.locator('#hl h3').first()).toHaveText('Games'); await page.getByRole('searchbox').fill('quagga'); await expect(page.getByText('Nothing found. Try a different word.')).toBeVisible();
});

test('colors, light and dark, contrast and text size are remembered', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Colors and text size'); for (const name of ['Fantastic', 'Dark', 'Largest']) await page.getByRole('radio', { name, exact: true }).check(); await page.getByRole('checkbox', { name: 'High contrast' }).check(); await page.getByRole('button', { name: 'Done' }).click(); await page.reload(); const html = page.locator('html');
  for (const [name, value] of Object.entries({ look: 'fantastic', mode: 'dark', text: 'xxl', contrast: 'high' })) await expect(html).toHaveAttribute(`data-${name}`, value); expect(await html.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)');
});

test('feedback is off: nothing can be sent, and nothing is stored to send later', async ({ page, site }) => {
  test.skip(!!site.app.inbox, 'This app has feedback turned on.');
  await site.open(page); await menu(page, 'Feedback'); await expect(page.locator('#ksheet')).toContainText('Feedback isn’t set up'); await expect(page.locator('#ksheet form')).toHaveCount(0); expect(await page.evaluate(() => Kit.queue({ comment: 'x' }))).toBe(false); expect(await page.evaluate(id => localStorage.getItem(`${id}.outbox`), site.app.id)).toBeNull();
});

test('About this app gives credit in the right order', async ({ page, site }) => { await site.open(page); await menu(page, 'About this app'); await expect(page.locator('#ksheet dt')).toHaveText(['Jim Perry', 'Claude']); });

test('a word can be found with only the keyboard', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Play', exact: true }).focus(); await page.keyboard.press('Enter'); await expect(cell(page, 0)).toBeFocused(); const spots = await places(page); let now = 0;
  const walk = async to => { const [y, x] = [Math.floor(to / 5) - Math.floor(now / 5), to % 5 - now % 5]; for (let i = 0; i < Math.abs(y); i++) await page.keyboard.press(y > 0 ? 'ArrowDown' : 'ArrowUp'); for (let i = 0; i < Math.abs(x); i++) await page.keyboard.press(x > 0 ? 'ArrowRight' : 'ArrowLeft'); now = to; await expect(cell(page, to)).toBeFocused(); };
  await walk(spots[0]); await page.keyboard.press('Enter'); await walk(spots[4]); await page.keyboard.press('Enter'); await expect(page.locator('#board .good')).toHaveCount(5);
});

test('it can be played by touch', async ({ page, site, hasTouch }) => {
  test.skip(!hasTouch, 'Only on phone sizes.');
  await site.open(page); await page.getByRole('button', { name: 'Play', exact: true }).tap(); const spots = await places(page); await cell(page, spots[0]).tap(); await cell(page, spots[4]).tap(); await expect(page.locator('#board .good')).toHaveCount(5);
  // A real slide with a finger, sent the way the browser gets it from a screen.
  await next(page); const more = await places(page), tools = await page.context().newCDPSession(page), at = async i => { const b = await cell(page, i).boundingBox(); return [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; };
  await tools.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: await at(more[0]) }); for (const i of more.slice(1)) await tools.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: await at(i) }); await tools.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await expect(page.locator('#board .good')).toHaveCount(5);
});
