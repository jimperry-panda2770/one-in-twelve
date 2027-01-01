'use strict';
// Reported from a phone on 1.1.0: Back, the grid moving, the falling letters, and Feedback during a game.
const { test, expect, start, game, solve, next, menu } = require('./site.js'), { withInbox } = require('./inbox.js');
const press = page => page.evaluate(() => history.back()), here = page => page.evaluate(() => document.body.dataset.at), title = page => page.locator('#sheet-title');

test('Back pauses, then goes home and keeps the place, then leaves', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Round Cascade' }); await solve(page); await next(page); await expect(page.locator('#where')).toHaveText('Word 2 of 10'); const before = await game(page);
  await press(page); await expect(title(page)).toHaveText('Paused'); await press(page); await expect(page.locator('h1')).toHaveText('One word is hiding'); await expect(page.locator('#ksheet')).toBeHidden(); expect((await game(page)).grid).toBe(before.grid);
  await expect(page.getByRole('button', { name: /^Continue/ })).toContainText('word 2'); await press(page); await expect(page.locator('#backnote')).toHaveText('Press back again to leave.');
});
test('Back closes the pause and goes home even when the phone only says that it closed', async ({ page, site }) => {
  // Android can close a pop-up by itself. Then there is no step back, only the close.
  await site.open(page); await start(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.evaluate(() => document.querySelector('#ksheet').close()); await expect(page.locator('h1')).toHaveText('One word is hiding');
});
test('Keep playing, a tap outside and Esc all go back to the game', async ({ page, site }) => {
  await site.open(page); await start(page); const pause = async () => { await page.getByRole('button', { name: 'Pause' }).click(); await expect(title(page)).toHaveText('Paused'); }, played = async () => { await expect(page.locator('#ksheet')).toBeHidden(); await page.waitForTimeout(150); expect(await here(page)).toBe('play'); };
  await pause(); await page.getByRole('button', { name: 'Keep playing' }).click(); await played(); await pause(); await page.mouse.click(5, 5); await played(); await pause(); await page.keyboard.press('Escape'); await played();
  // Something else opened from the pause closes back to the game, and Back still works after that.
  await pause(); await page.locator('#ksheet').getByRole('button', { name: 'Game settings' }).click(); await press(page); await played(); await press(page); await expect(title(page)).toHaveText('Paused'); await press(page); await expect(page.locator('h1')).toHaveText('One word is hiding');
});
test('Back leaves Word Match too', async ({ page, site }) => {
  const samples = require('../unit/samples.js'); await site.open(page, { [site.key]: samples.game ?? JSON.stringify(samples.GAME) }); await page.locator('main [data-do=match]').click(); await expect(page.locator('.ask')).toBeVisible();
  await press(page); await expect(title(page)).toHaveText('Paused'); await press(page); await expect(page.locator('h1')).toHaveText('One word is hiding');
});

const SIZES = [[320, 568], [360, 640], [390, 844], [412, 780], [844, 390], [1280, 800]];
for (const text of ['normal', 'large', 'xl', 'xxl']) test(`the grid never moves, words ${text}`, async ({ page, site }) => {
  await site.open(page, { 'one-in-twelve.look': JSON.stringify({ text }) }); await start(page, { mode: 'Round', level: 'Hard' }); const spot = () => page.evaluate(() => { const r = document.querySelector('#board').getBoundingClientRect(); return [r.left + window.scrollX, r.top + window.scrollY, r.width].map(n => Math.round(n * 10) / 10); });
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height }); const first = await spot(), name = `${width}x${height}`;
    await page.getByRole('button', { name: /^Meaning/ }).click(); expect(await spot(), `${name}, meaning`).toEqual(first);
    // All 500 meanings
    expect(await page.evaluate(() => { const p = document.querySelector('#clue p'), was = p.textContent, room = document.querySelector('.room'), h = room.offsetHeight, moved = Words.all.map(Words.meaning).filter(m => { p.textContent = m; return room.offsetHeight !== h; }); p.textContent = was; return moved; }), `${name}, every meaning`).toEqual([]);
    await page.getByRole('button', { name: 'Show me' }).click(); await expect(page.locator('#board .told')).toHaveCount(5); expect(await spot(), `${name}, found`).toEqual(first); expect(await page.evaluate(() => { const row = document.querySelector('#acts').getBoundingClientRect(), b = document.querySelector('[data-do=next]').getBoundingClientRect(); return Math.round(row.width - b.width); }), `${name}, Next word fills its row`).toBe(0); await next(page); await page.locator('#acts [data-do=letter]').waitFor(); expect(await spot(), `${name}, next word`).toEqual(first);
  }
});

// Watches the letters on every frame for a moment after Next word.
const watch = page => page.evaluate(async () => {
  document.querySelector('[data-do=next]').click(); const seen = [], from = performance.now();
  while (performance.now() - from < 1600) { await new Promise(requestAnimationFrame); const ys = [...document.querySelectorAll('#board .fall')].map(c => new window.DOMMatrix(getComputedStyle(c).transform).f); seen.push({ t: performance.now() - from, up: Math.max(0, ...ys.map(y => -y)) }); }
  const moving = seen.filter(s => s.up > 2); return { frames: moving.length, lasts: moving.length ? moving.at(-1).t - moving[0].t : 0, clock: JSON.parse(localStorage.getItem('one-in-twelve.data')).game.ms };
});
test('letters can be seen falling, and the clock waits for them', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Round Cascade' }); for (let i = 0; i < 3; i++) { await solve(page); const seen = await watch(page); expect(seen.frames).toBeGreaterThan(15); expect(seen.lasts).toBeGreaterThan(350); expect(seen.lasts).toBeLessThan(1000); }
  await solve(page); await next(page); await page.locator('#board .fall').first().waitFor(); await page.waitForTimeout(400); await expect(page.locator('#score')).toHaveText('0:00 100%'); expect((await game(page)).ms).toBe(0);
});
test('Pause has everything in it, even while the found word is leaving', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Cascade' }); await solve(page); await page.evaluate(() => { document.querySelector('[data-do=next]').click(); document.querySelector('[data-do=pause]').click(); }); await expect(page.locator('#where')).toHaveText('Word 2'); await expect(page.getByRole('button', { name: 'End this game' })).toBeVisible(); await page.waitForTimeout(400); await expect(title(page)).toHaveText('Paused');
});
test('a letter tapped while it is falling is the one that is chosen', async ({ page, site }) => {
  await site.open(page); await start(page, { mode: 'Cascade' }); let tried = 0;
  for (let i = 0; i < 6; i++) {
    await solve(page); const [touched, chosen] = await page.evaluate(async () => {
      document.querySelector('[data-do=next]').click(); const board = document.querySelector('#board'), until = performance.now() + 1500;
      while (performance.now() < until) {
        await new Promise(requestAnimationFrame); const now = document.querySelector('#board'), box = now.getBoundingClientRect(), high = box.height / 5;
        // A letter that is on its way down, and shows where another one belongs
        const c = [...now.querySelectorAll('.fall')].find(e => { const r = e.getBoundingClientRect(), y = (r.top + r.height / 2 - box.top) / high, row = Math.floor([...now.children].indexOf(e) / 5); return y > .1 && Math.floor(y) < row; }); if (!c) continue;
        const r = c.getBoundingClientRect(), at = { bubbles: true, pointerId: 1, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; now.setPointerCapture = () => {};
        c.dispatchEvent(new window.PointerEvent('pointerdown', at)); c.dispatchEvent(new window.PointerEvent('pointerup', at)); return [[...now.children].indexOf(c), [...now.children].findIndex(e => e.classList.contains('sel'))];
      }
      return [-1, board ? -1 : -2];
    });
    if (touched >= 0) { tried++; await page.locator('#board button').nth(chosen).click(); } expect(chosen).toBe(touched);
    await page.waitForTimeout(900);
  }
  expect(tried).toBeGreaterThan(0);
});
test('a phone with animations turned off is respected, told once, and has a switch', async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await site.open(page); await start(page, { mode: 'Cascade' }); await solve(page); expect((await watch(page)).frames).toBe(0); await expect(page.locator('#ktoast')).toContainText('Game settings');
  await page.getByRole('button', { name: 'Pause' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Game settings' }).click(); const box = page.getByRole('checkbox', { name: /Slide the letters/ }); await expect(box).not.toBeChecked(); await box.check(); await page.getByRole('button', { name: 'Done' }).click(); await solve(page); expect((await watch(page)).frames).toBeGreaterThan(15);
  await page.reload(); await menu(page, 'Game settings'); await expect(box).toBeChecked(); await box.uncheck(); await page.getByRole('button', { name: 'Done' }).click(); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.getByRole('button', { name: /^Continue/ }).click(); await solve(page); expect((await watch(page)).frames).toBe(0);
});

test('Feedback is on the game screen, stops the clock, and never gives the word away', async ({ page, site }) => {
  await withInbox(site); await site.open(page); await start(page); const { word } = await game(page), form = page.locator('#kfeed'); await page.locator('header [aria-label=Feedback]').click(); await expect(form).toContainText('Word 1'); expect((await form.textContent()).toLowerCase()).not.toContain(word); const time = await page.locator('#score').textContent();
  await page.waitForTimeout(1300); expect(await page.locator('#score').textContent()).toBe(time); await press(page); await expect(form).toBeHidden(); expect(await here(page)).toBe('play'); await expect(page.locator('#ksheet')).toBeHidden();
});
for (const paused of [false, true]) test(`the picture shows the game, not the pause, ${paused ? 'from Paused' : 'from the game'}`, async ({ page, site }) => {
  const { watch: paint, picture } = require('./private.js'); await paint(page); await withInbox(site); await site.open(page); await start(page); const { grid } = await game(page); if (paused) await page.getByRole('button', { name: 'Pause' }).click();
  const { words } = await picture(page); expect(words.toLowerCase()).toContain([...grid].join(' ')); expect(words).not.toContain('Keep playing'); if (paused) { await expect(title(page)).toHaveText('Paused'); expect(await page.locator('#board b').first().evaluate(b => getComputedStyle(b).color)).toBe('rgba(0, 0, 0, 0)'); }
});
for (const width of [320, 360, 390]) test(`the top bar fits during a game with Feedback, ${width} wide`, async ({ page, site }) => {
  await page.setViewportSize({ width, height: 700 }); await withInbox(site); for (const text of ['normal', 'large', 'xl', 'xxl']) {
    await site.open(page, { 'one-in-twelve.look': JSON.stringify({ text }), 'one-in-twelve.data': 'null' }); await page.evaluate(() => localStorage.removeItem('one-in-twelve.data')); await page.reload(); await start(page); await expect(page.locator('header button')).toHaveCount(3);
    for (const words of ['Word 10 of 10', 'Word Match, 5 of 5']) expect(await page.evaluate(w => { const b = document.querySelector('header b'); b.textContent = w; return { over: b.scrollWidth > b.clientWidth + 1, page: document.documentElement.scrollWidth > innerWidth, small: [...document.querySelectorAll('header button')].some(x => x.getBoundingClientRect().width < 44) }; }, words), `${text}, ${words}`).toEqual({ over: false, page: false, small: false });
  }
});

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [1280, 800]]) for (const text of ['normal', 'xxl']) test(`a short message stays off the hint buttons, ${width} by ${height}, ${text}`, async ({ page, site }) => {
  await page.setViewportSize({ width, height }); await site.open(page, { 'one-in-twelve.look': JSON.stringify({ text }) }); await start(page); await page.getByRole('button', { name: 'Sound' }).click(); await expect(page.locator('#ktoast')).toHaveClass('on');
  await expect.poll(() => page.evaluate(() => { const a = document.querySelector('#acts').getBoundingClientRect(), m = document.querySelector('#ktoast').getBoundingClientRect(); return m.bottom <= a.top || a.top >= innerHeight; })).toBe(true);
  const before = await game(page), at = await page.locator('#ktoast p').boundingBox(); await page.mouse.click(at.x + 6, at.y + at.height / 2); await expect(page.locator('#ktoast')).toBeHidden(); await expect(page.locator('#board .sel')).toHaveCount(0); expect((await game(page)).grid).toBe(before.grid);
});
test('Show me around can be opened during a game, and closes back to it', async ({ page, site }) => {
  await site.open(page); await start(page); const before = await game(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'How to play' }).click(); await page.getByRole('button', { name: 'Show me around' }).click(); await expect(page.locator('#ksheet .foot p')).toHaveText('1 of 5');
  await page.locator('#ksheet .bar').getByRole('button', { name: 'Close' }).click(); await expect(page.locator('#ksheet')).toBeHidden(); await page.waitForTimeout(200); expect(await here(page)).toBe('play'); expect((await game(page)).grid).toBe(before.grid);
});
