'use strict';
// Fits every screen, and can be used by everyone. The automatic check finds many problems, but not all of them.
const { AxeBuilder } = require('@axe-core/playwright'), { test, expect, menu, APP } = require('./site.js'), samples = require('../unit/samples.js');
const SCREENS = [[320, 568, 'small phone'], [390, 844, 'phone'], [844, 390, 'phone on its side'], [820, 1180, 'tablet'], [1440, 900, 'computer']];
const SHEETS = [...(APP.testing ? ['Tester checklist'] : []), 'Colors and text size', 'Backup', 'Feedback', ...(APP.share ? ['Share'] : []), 'Put it on your phone', 'What’s new', 'Privacy', 'About this app'];
const look = (site, l) => ({ [`${site.app.id}.look`]: JSON.stringify(l) });
const tooWide = page => page.evaluate(() => { const box = document.querySelector('#ksheet[open]') || document.documentElement, wide = box.clientWidth; return [...box.querySelectorAll('*')].filter(e => !e.closest('.sr') && e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map(e => e.outerHTML.slice(0, 80)).concat(box.scrollWidth > wide + 1 ? ['sideways scrolling'] : []); });
async function axe(page) { const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze(); return violations.map(v => `${v.id}: ${v.nodes.map(n => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`); }

for (const [width, height, name] of SCREENS) test(`nothing is cut off on a ${name}, at any text size`, async ({ page, site }) => {
  await page.setViewportSize({ width, height });
  for (const text of ['normal', 'xxl']) {
    await site.open(page, { [site.key]: samples[3], ...look(site, { text }) }); expect(await tooWide(page), `list, ${text}`).toEqual([]);
    for (const sheet of SHEETS) { await menu(page, sheet); expect(await tooWide(page), `${sheet}, ${text}`).toEqual([]); await expect(page.locator('#ksheet .foot .btn')).toBeInViewport(); await page.locator('#ksheet .foot .btn').click(); }
    await page.getByRole('button', { name: 'Help' }).click(); expect(await tooWide(page), `Help, ${text}`).toEqual([]);
  }
});

for (const mode of ['light', 'dark']) for (const theme of ['indigo', 'meadow', 'sunset', 'fantastic', 'high contrast']) test(`accessibility: ${theme}, ${mode}`, async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await site.open(page, { [site.key]: samples[3], ...look(site, { look: theme === 'high contrast' ? 'indigo' : theme, mode, contrast: theme === 'high contrast' }) }); expect(await axe(page), 'list').toEqual([]);
  await page.getByRole('button', { name: 'Menu', exact: true }).click(); expect(await axe(page), 'menu').toEqual([]); await page.keyboard.press('Escape');
  for (const sheet of SHEETS) { await menu(page, sheet); expect(await axe(page), sheet).toEqual([]); await page.locator('#ksheet .foot .btn').click(); }
  await page.getByRole('button', { name: 'Help' }).click(); await page.locator('#ksheet summary').first().click(); expect(await axe(page), 'Help').toEqual([]);
});

test('buttons are big enough for a finger', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[3] }); const small = () => page.evaluate(() => [...document.querySelectorAll('button, .btn, #items label, #ksheet summary, #ksheet .seg label')].filter(e => e.getClientRects().length && (e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44)).map(e => `${e.outerHTML.slice(0, 60)} ${e.getBoundingClientRect().width}x${e.getBoundingClientRect().height}`));
  expect(await small()).toEqual([]); for (const sheet of SHEETS) { await menu(page, sheet); expect(await small(), sheet).toEqual([]); await page.locator('#ksheet .foot .btn').click(); }
});
