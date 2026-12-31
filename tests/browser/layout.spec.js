'use strict';
// Fits every screen, and can be used by everyone. The automatic check finds many problems, but not all of them.
const { AxeBuilder } = require('@axe-core/playwright'), { test, expect, menu, start, APP } = require('./site.js'), samples = require('../unit/samples.js'), { withInbox } = require('./inbox.js');
const SCREENS = [[320, 568, 'small phone'], [390, 844, 'phone'], [844, 390, 'phone on its side'], [820, 1180, 'tablet'], [1440, 900, 'computer']];
const SHEETS = [...(APP.testing ? ['Tester checklist'] : []), 'Colors and text size', 'Game settings', 'Backup', 'Feedback', ...(APP.share ? ['Share'] : []), 'Put it on your phone', 'What’s new', 'Privacy', 'About this app'];
const look = (site, l) => ({ [`${site.app.id}.look`]: JSON.stringify(l) });
const tooWide = page => page.evaluate(() => { const box = document.querySelector('#ksheet[open]') || document.documentElement, wide = box.clientWidth; return [...box.querySelectorAll('*')].filter(e => !e.closest('.sr') && e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(e => e.outerHTML.slice(0, 80)).concat(box.scrollWidth > wide + 1 ? ['sideways scrolling'] : []); });
async function axe(page) { const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); return violations.map(v => `${v.id}: ${v.nodes.map(n => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`); }

for (const [width, height, name] of SCREENS) test(`nothing is cut off on a ${name}, at any text size`, async ({ page, site }) => {
  await page.setViewportSize({ width, height });
  for (const text of ['normal', 'xxl']) {
    await site.open(page, { [site.key]: samples.game, ...look(site, { text }) }); expect(await tooWide(page), `home, ${text}`).toEqual([]);
    for (const sheet of SHEETS) { await menu(page, sheet); expect(await tooWide(page), `${sheet}, ${text}`).toEqual([]); await expect(page.locator('#ksheet .foot .btn')).toBeInViewport(); await page.locator('#ksheet .foot .btn').click(); }
    await page.getByRole('button', { name: 'Help' }).click(); expect(await tooWide(page), `Help, ${text}`).toEqual([]);
  }
});

for (const mode of ['light', 'dark']) for (const theme of ['lagoon', 'meadow', 'sunset', 'fantastic', 'high contrast']) test(`accessibility: ${theme}, ${mode}`, async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await site.open(page, { [site.key]: samples.game, ...look(site, { look: theme === 'high contrast' ? 'lagoon' : theme, mode, contrast: theme === 'high contrast' }) }); expect(await axe(page), 'home').toEqual([]);
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); expect(await axe(page), 'menu').toEqual([]); await page.keyboard.press('Escape');
  for (const sheet of SHEETS) { await menu(page, sheet); expect(await axe(page), sheet).toEqual([]); await page.locator('#ksheet .foot .btn').click(); }
  await page.getByRole('button', { name: 'Help' }).click(); await page.locator('#ksheet summary').first().click(); expect(await axe(page), 'Help').toEqual([]);
});

test('buttons are big enough for a finger', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); const small = () => page.evaluate(() => [...document.querySelectorAll('button, .btn, .pick label, #ksheet summary, #ksheet .seg label')].filter(e => e.getClientRects().length && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44)).map(e => `${e.outerHTML.slice(0, 60)} ${e.getBoundingClientRect().width}x${e.getBoundingClientRect().height}`));
  expect(await small()).toEqual([]); for (const sheet of SHEETS) { await menu(page, sheet); expect(await small(), sheet).toEqual([]); await page.locator('#ksheet .foot .btn').click(); }
});

// The grid, the hints and the clock have to be on the screen together, without scrolling.
const PLAYING = async page => page.evaluate(() => { const box = q => document.querySelector(q).getBoundingClientRect(), b = box('#board'), a = box('#acts'), key = document.querySelector('#board button').getBoundingClientRect(); return { scrolls: document.documentElement.scrollHeight > innerHeight + 1, low: Math.round(Math.max(b.bottom, a.bottom)) <= innerHeight, key: Math.round(key.width), over: b.bottom > a.top + 1 && b.right > a.left + 1, clue: document.querySelector('#clue').scrollHeight <= document.querySelector('#clue').clientHeight + 1 }; });
for (const [width, height, name] of [[360, 640, 'small Android phone'], ...SCREENS.slice(1)]) test(`playing fits a ${name} without scrolling`, async ({ page, site }) => {
  await page.setViewportSize({ width, height }); await site.open(page); await start(page); await page.getByRole('button', { name: /^Meaning/ }).click(); const seen = await PLAYING(page); expect(seen).toMatchObject({ scrolls: false, low: true, over: false, clue: true }); expect(seen.key).toBeGreaterThanOrEqual(44); expect(await tooWide(page)).toEqual([]);
});
for (const width of [320, 390]) test(`the words on the hint buttons and the top bar are never cut off, ${width} wide`, async ({ page, site }) => {
  await page.setViewportSize({ width, height: 700 });
  for (const text of ['normal', 'large', 'xl', 'xxl']) {
    await site.open(page, { [site.key]: JSON.stringify({ ...samples.GAME, game: null }), ...look(site, { text }) }); const split = await page.locator('header b').evaluate(b => { const r = document.createRange(), t = b.firstChild; return t.data.split(' ').some((w, i, all) => { const from = all.slice(0, i).join(' ').length + (i ? 1 : 0); r.setStart(t, from); r.setEnd(t, from + w.length); return r.getClientRects().length > 1; }); }); expect(split, `name, ${text}`).toBe(false); expect(await page.evaluate(() => [...document.querySelectorAll('.pick span')].filter(e => e.scrollWidth > e.parentElement.clientWidth).map(e => e.textContent)), `choices, ${text}`).toEqual([]);
    await start(page); const spill = await page.evaluate(() => [...document.querySelectorAll('#acts .btn, .clue, .status')].filter(b => { const box = b.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(b); return [...r.getClientRects()].some(c => c.right > box.right + .5 || c.left < box.left - .5); }).map(b => b.textContent)); expect(spill, `hints, ${text}`).toEqual([]);
  }
});
test('on the smallest phone with the largest words, everything can still be reached', async ({ page, site }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await site.open(page, look(site, { text: 'xxl' })); await start(page); await page.getByRole('button', { name: /^Meaning/ }).click(); expect(await tooWide(page)).toEqual([]); const seen = await PLAYING(page); expect(seen).toMatchObject({ over: false, clue: true }); expect(seen.key).toBeGreaterThanOrEqual(44); await page.getByRole('button', { name: 'Show me' }).click(); await expect(page.locator('#board .told')).toHaveCount(5);
});
for (const mode of ['light', 'dark']) for (const theme of ['lagoon', 'meadow', 'sunset', 'fantastic', 'high contrast']) test(`accessibility while playing: ${theme}, ${mode}`, async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const s = structuredClone(samples.GAME); s.sound = false; await site.open(page, { [site.key]: JSON.stringify(s), ...look(site, { look: theme === 'high contrast' ? 'lagoon' : theme, mode, contrast: theme === 'high contrast' }) });
  await page.getByRole('button', { name: /^Continue/ }).click(); await page.locator('#board button').first().click(); expect(await axe(page), 'playing').toEqual([]); await page.evaluate(() => document.querySelector('#acts').classList.add('glow')); expect(await axe(page), 'glowing').toEqual([]); await page.getByRole('button', { name: 'Show me' }).click(); expect(await axe(page), 'shown').toEqual([]);
  await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Home, and keep my place' }).click(); await page.getByRole('button', { name: /^My words/ }).click(); expect(await axe(page), 'My words').toEqual([]); await page.locator('main [data-do=match]').click(); expect(await axe(page), 'Word Match').toEqual([]);
  const word = await page.evaluate(() => { const t = document.querySelector('.ask p').textContent; return Words.all.find(w => Words.meaning(w) === t); }); await page.locator(`.options .btn:not([data-word=${word}])`).first().click(); await page.locator(`.options [data-word=${word}]`).click(); expect(await axe(page), 'answered').toEqual([]);
});

for (const width of [320, 360, 390]) test(`with feedback on, the top bar fits ${width} wide at every text size`, async ({ page, site }) => {
  await page.setViewportSize({ width, height: 700 }); await withInbox(site);
  for (const text of ['normal', 'large', 'xl', 'xxl']) {
    await site.open(page, { [site.key]: JSON.stringify({ ...samples.GAME, game: null }), ...look(site, { text }) }); await expect(page.locator('header button')).toHaveCount(4); expect(await tooWide(page), text).toEqual([]);
    const bar = await page.evaluate(() => { const b = document.querySelector('header b'), r = document.createRange(), t = b.firstChild; let at = 0; const split = t.data.split(' ').some(w => { r.setStart(t, at); r.setEnd(t, at + w.length); at += w.length + 1; return r.getClientRects().length > 1; }); return { split, small: [...document.querySelectorAll('header button')].some(x => x.getBoundingClientRect().width < 44), over: b.scrollWidth > b.clientWidth + 1 }; });
    expect(bar, text).toEqual({ split: false, small: false, over: false });
  }
});
