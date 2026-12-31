'use strict';
// People's saved information, in a real browser. tests/unit/data.test.js covers many more failures.
const fs = require('node:fs'), { test, expect, saved, menu, addItem } = require('./site.js'), samples = require('../unit/samples.js');
const shown = page => page.locator('#items li span').allTextContents();
const pick = async (page, name, text) => page.locator('#pick').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

for (const old of [1, 2]) test(`a list saved in shape ${old} is upgraded, and the original is kept`, async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[old] }); expect(await shown(page)).toEqual(samples.TRICKY); await expect(page.locator('#ktoast')).toContainText('updated for this version');
  if (old === 2) await expect(page.getByRole('checkbox', { name: 'Call Grandma' })).toBeChecked();
  expect(await page.evaluate(key => { const k = Object.keys(localStorage).find(x => x.startsWith(`${key}.copy.`)); return localStorage.getItem(k); }, site.key)).toBe(samples[old]);
  await page.reload(); expect(await shown(page)).toEqual(samples.TRICKY);
});

test('damaged information is explained, can be saved as a file, and is never overwritten', async ({ page, site }) => {
  const bad = '{"schema":3,"items":[{"id":"a","te'; await site.open(page, { [site.key]: bad }); await expect(page.getByRole('heading', { name: 'Your list needs attention' })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a copy of what’s here' }).click()]); expect(fs.readFileSync(await file.path(), 'utf8')).toBe(bad);
  expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(bad);
  await page.getByRole('button', { name: 'Start a new list' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Start a new list' }).click(); await addItem(page, 'Fresh'); expect((await saved(page, site.key)).items).toHaveLength(1);
  expect(await page.evaluate(b => Object.values(localStorage).includes(b), bad)).toBe(true);
});

test('information from a newer version is left alone', async ({ page, site }) => {
  const newer = '{"schema":99,"items":[]}'; await site.open(page, { [site.key]: newer }); await expect(page.getByRole('heading', { name: 'This app needs an update' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Start a new list' })).toHaveCount(0); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(newer);
});

test('a backup file can be saved, brought back, and undone', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[3] }); await menu(page, 'Backup'); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup file' }).click()]);
  expect(file.suggestedFilename()).toMatch(/^[\w-]+-backup-\d{4}-\d\d-\d\d\.json$/); const text = fs.readFileSync(await file.path(), 'utf8'); expect(JSON.parse(text).data).toEqual(JSON.parse(samples[3]));
  await page.locator('#items .bin').first().click(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); await addItem(page, 'After the backup'); const later = await saved(page, site.key);
  await menu(page, 'Backup'); await pick(page, 'backup.json', text); await expect(page.locator('#ksheet')).toContainText('It has 6 things'); expect(await saved(page, site.key)).toEqual(later);
  await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.locator('#items li')).toHaveCount(6); expect(await saved(page, site.key)).toEqual(JSON.parse(samples[3]));
  await menu(page, 'Backup'); await page.getByRole('button', { name: /^Bring back the copy/ }).first().click(); await page.getByRole('button', { name: 'Bring it back' }).click(); await expect(page.getByText('After the backup')).toBeVisible(); expect(await saved(page, site.key)).toEqual(later);
});

test('bad backup files are explained, and nothing changes', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[3] }); const good = await page.evaluate(() => { const d = Data.create(Model); return d.backup(d.load().state); });
  for (const [text, why] of [[good.slice(0, 300), 'damaged or incomplete'], ['', 'empty'], ['{"a":1}', 'isn’t a backup file'], [good.replace('Milk', 'Mild'), 'changed or damaged'], [good.replace('"schema": 3', '"schema": 9'), 'newer version'], [good.replace(/"app": "[^"]+"/, '"app": "x"'), 'different app']]) {
    await menu(page, 'Backup'); await pick(page, 'bad.json', text); await expect(page.locator('dialog.working p')).toContainText(why); await page.getByRole('button', { name: 'OK' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Close' }).click(); expect(await saved(page, site.key)).toEqual(JSON.parse(samples[3]));
  }
});

test('two open windows stay in step', async ({ page, context, site }) => {
  await site.open(page); const other = await context.newPage(); await other.goto(site.url); await page.getByLabel('Add to the list').fill('Half typed'); await addItem(other, 'From the other window');
  await expect(page.getByText('From the other window')).toBeVisible(); await expect(page.getByLabel('Add to the list')).toHaveValue('Half typed'); await page.getByRole('button', { name: 'Add', exact: true }).click(); await expect(other.locator('#items li')).toHaveCount(2);
});

test('a full phone is reported, and the words stay in the box', async ({ page, site }) => {
  await site.open(page); await addItem(page, 'Saved'); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); }; });
  await addItem(page, 'Not saved'); await expect(page.locator('#ktoast')).toContainText('wouldn’t save'); await expect(page.locator('#items li')).toHaveCount(1); await expect(page.getByLabel('Add to the list')).toHaveValue('Not saved');
});

test('erasing asks first, and only removes this app’s information', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples[3], 'another-app.data': 'keep me' }); await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.getByRole('button', { name: 'Cancel' }).click(); expect((await saved(page, site.key)).items).toHaveLength(6);
  await menu(page, 'Backup'); await page.getByRole('button', { name: 'Erase everything' }).click(); await page.locator('#ksheet').getByRole('button', { name: 'Erase everything' }).click(); await expect(page.locator('#items li')).toHaveCount(0);
  expect(await page.evaluate(k => [localStorage.getItem(k), localStorage.getItem('another-app.data')], site.key)).toEqual([null, 'keep me']);
});
