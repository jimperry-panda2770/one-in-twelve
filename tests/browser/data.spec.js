'use strict';
// People's saved words, in a real browser. tests/unit/data.test.js covers many more failures.
const fs = require('node:fs'), { test, expect, saved, menu, start, solve } = require('./site.js'), samples = require('../unit/samples.js');
const pick = async (page, name, text) => page.locator('#pick').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

test('damaged information is explained, can be saved as a file, and is never overwritten', async ({ page, site }) => {
  const bad = '{"schema":1,"words":{"cre'; await site.open(page, { [site.key]: bad }); await expect(page.getByRole('heading', { name: 'Your saved game needs attention' })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy of what’s here' }).click()]); expect(fs.readFileSync(await file.path(), 'utf8')).toBe(bad); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(bad);
  await page.getByRole('button', { name: 'Start fresh' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Start fresh' }).click(); await start(page); await solve(page); expect(Object.keys((await saved(page, site.key)).words)).toHaveLength(1); expect(await page.evaluate(b => Object.values(localStorage).includes(b), bad)).toBe(true);
});

test('information from a newer version is left alone', async ({ page, site }) => {
  const newer = '{"schema":99,"words":{}}'; await site.open(page, { [site.key]: newer }); await expect(page.getByRole('heading', { name: 'This game needs an update' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Start fresh' })).toHaveCount(0); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(newer);
});

test('a backup file can be saved, brought back, and undone', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); await menu(page, 'Backup'); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup file' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^[\w-]+-backup-\d{4}-\d\d-\d\d\.json$/); const text = fs.readFileSync(await file.path(), 'utf8'); expect(JSON.parse(text).data).toEqual(samples.GAME);
  await page.getByRole('radio', { name: 'Hard' }).check(); const later = await saved(page, site.key); expect(later.level).toBe('hard'); await menu(page, 'Backup'); await pick(page, 'backup.json', text); await expect(page.locator('#ksheet')).toContainText('It has 6 words'); expect(await saved(page, site.key)).toEqual(later);
  await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked(); expect(await saved(page, site.key)).toEqual(samples.GAME);
  await menu(page, 'Backup'); await page.getByRole('button', { name: /^Bring back the copy/ }).first().click(); await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.getByRole('radio', { name: 'Hard' })).toBeChecked(); expect(await saved(page, site.key)).toEqual(later);
});

test('bad backup files are explained, and nothing changes', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); const good = await page.evaluate(() => { const d = Data.create(Model); return d.backup(d.load().state); });
  for (const [text, why] of [[good.slice(0, 300), 'damaged or incomplete'], ['', 'empty'], ['{"a":1}', 'isn’t a backup file'], [good.replace('lemon', 'melon'), 'changed or damaged'], [good.replace('"schema": 1', '"schema": 9'), 'newer version'], [good.replace(/"app": "[^"]+"/, '"app": "x"'), 'different app']]) {
    await menu(page, 'Backup'); await pick(page, 'bad.json', text); await expect(page.locator('dialog.working p')).toContainText(why); await page.getByRole('button', { name: 'OK' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Close' }).click(); expect(await saved(page, site.key)).toEqual(samples.GAME);
  }
});

test('two open windows stay in step, and an old one never saves over a newer game', async ({ page, context, site }) => {
  await site.open(page); await start(page); const other = await context.newPage(); await other.goto(site.url); await other.getByRole('button', { name: /^Continue/ }).click(); await solve(other);
  await expect(page.locator('h1')).toHaveText('One word is hiding'); await expect(page.locator('#ktoast')).toContainText('another window'); await expect(page.locator('#main')).toContainText('1 of 500');
});

test('a full phone is reported', async ({ page, site }) => {
  await site.open(page); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; }); await page.getByRole('radio', { name: 'Hard' }).check(); await expect(page.locator('#ktoast')).toContainText('wouldn’t save');
});

test('erasing asks first, and only removes this game’s information', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game, 'another-app.data': 'keep me' }); await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.getByRole('button', { name: 'Cancel' }).click(); expect(await saved(page, site.key)).toEqual(samples.GAME);
  await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Erase everything' }).click(); await expect(page.locator('#main')).toContainText('0 of 500'); expect(await page.evaluate(k => [localStorage.getItem(k), localStorage.getItem('another-app.data')], site.key)).toEqual([null, 'keep me']);
});
