'use strict';
// A published update: it waits for a yes, keeps people's information, and a bad one does no harm.
const fs = require('node:fs'), path = require('node:path'), { test, expect, saved, menu, start, solve } = require('./site.js'), samples = require('../unit/samples.js');
const NEXT = '99.1.0';
const look = page => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()).catch(() => {}));
const version = page => page.evaluate(() => APP.version), names = page => page.evaluate(() => caches.keys());
const bar = page => page.locator('#update');

test('an update waits, says what it brings, and installs after a yes', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); await site.ready(page); site.publish(NEXT, 'More words.'); site.edit('app.js', '>One word is hiding<', '>A word is hiding<'); await look(page);
  await expect(bar(page)).toContainText(`Update ready: ${site.app.version} to ${NEXT}`); await expect(bar(page)).toContainText('More words.');
  await page.reload(); expect(await version(page), 'reloading does not install it').toBe(site.app.version); await expect(page.getByRole('heading', { name: 'One word is hiding' })).toBeVisible();
  await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(page.getByRole('heading', { name: 'A word is hiding' })).toBeVisible(); expect(await version(page)).toBe(NEXT);
  await expect(bar(page)).toContainText(`Updated to version ${NEXT}`); expect(await saved(page, site.key)).toEqual(JSON.parse(samples.game)); expect(await names(page)).toEqual([`${site.app.id}-${NEXT}`]);
  await bar(page).getByRole('button', { name: 'OK' }).click(); await page.reload(); await expect(bar(page)).toBeEmpty();
});

test('Later leaves everything alone, and work can go on', async ({ page, site }) => {
  await site.open(page); await site.ready(page); site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Later' }).click(); await expect(bar(page)).toBeEmpty(); await start(page); await solve(page); await page.getByRole('button', { name: 'Pause' }).click(); await page.getByRole('button', { name: 'Home, and keep my place' }).click(); await expect(bar(page)).toContainText('Update ready'); await bar(page).getByRole('button', { name: 'Later' }).click(); expect(await version(page)).toBe(site.app.version);
  await menu(page, 'What’s new'); await expect(page.locator('#ksheet')).toContainText('Ready to install');
});

test('after the app is fully closed the update may finish, and it says so', async ({ page, context, site }) => {
  await site.open(page, { [site.key]: samples.game }); await site.ready(page); site.publish(NEXT); await look(page); await expect(bar(page)).toContainText('Update ready');
  await page.close(); const again = await context.newPage(); await expect(async () => { await again.goto('about:blank'); await again.goto(site.url); expect(await version(again)).toBe(NEXT); }).toPass(); expect((await saved(again, site.key)).words).toEqual(samples.GAME.words);
  expect(await again.evaluate(id => localStorage.getItem(`${id}.version`), site.app.id)).toBe(`"${NEXT}"`);
});

test('an update that changes how information is saved keeps every item and the original', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); await site.ready(page); site.publish(NEXT);
  site.edit('model.js', 'const SCHEMA = 1', 'const SCHEMA = 2'); site.edit('model.js', 'migrations: {},', 'migrations: { 2: old => ({ ...old, schema: 2 }) },'); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click();
  await expect(bar(page)).toContainText(`Updated to version ${NEXT}`); const now = await saved(page, site.key); expect(now.schema).toBe(2); expect(now.words).toEqual(samples.GAME.words); expect(await page.evaluate(old => Object.values(localStorage).includes(old), samples.game)).toBe(true);
});

test('an update with a broken upgrade leaves the information untouched, and a fixed version recovers it', async ({ page, site }) => {
  await site.open(page, { [site.key]: samples.game }); await site.ready(page); site.publish(NEXT); site.edit('model.js', 'const SCHEMA = 1', 'const SCHEMA = 2'); site.edit('model.js', 'migrations: {},', "migrations: { 2: () => { throw new Error('A mistake'); } },"); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click();
  await expect(page.getByRole('heading', { name: 'Your saved game needs attention' })).toBeVisible(); expect(await page.evaluate(k => localStorage.getItem(k), site.key)).toBe(samples.game);
  site.edit('version.js', `version: '${NEXT}'`, "version: '99.1.1'"); site.edit('version.js', 'notes: [', "notes: [\n    { version: '99.1.1', date: 'January 2, 2027', main: 'Fixed.', items: ['Fixed.'] },"); site.edit('model.js', "2: () => { throw new Error('A mistake'); }", '2: old => ({ ...old, schema: 2 })'); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click();
  await expect(page.locator('#main')).toContainText('6 of 500'); expect((await saved(page, site.key)).words).toEqual(samples.GAME.words);
});

test('an update that fails to download is dropped, the old version keeps working, and it tries again', async ({ page, context, site, errors }) => {
  await site.open(page); await site.ready(page); site.publish(NEXT); site.broken.add('app.js'); await look(page); await page.waitForTimeout(800); await expect(bar(page)).toBeEmpty();
  await context.setOffline(true); await page.reload(); await expect(page.getByRole('heading', { name: 'One word is hiding' })).toBeVisible(); expect(await version(page)).toBe(site.app.version); await context.setOffline(false);
  site.broken.clear(); await look(page); await expect(bar(page)).toContainText('Update ready'); errors.length = 0; // the browser reports the failed download as an error
});

test('new files are never mixed with old ones, even when the browser has its own copies', async ({ browser, site }) => {
  // Blocking the internet turns off the browser's own file copies, so this test opens a separate window that keeps them.
  // The test server tells the browser to keep files for 10 minutes, as GitHub Pages does.
  const context = await browser.newContext(), page = await context.newPage(); await site.open(page); await site.ready(page);
  site.publish(NEXT); fs.appendFileSync(path.join(site.root, 'styles.css'), '\nh1 { letter-spacing: 7px; }\n');
  expect(await page.evaluate(async () => (await (await fetch('styles.css?x', { cache: 'force-cache' })).text()).includes('7px')), 'this version still has the old file').toBe(false);
  await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version'); await expect(page.locator('h1')).toHaveCSS('letter-spacing', '7px'); await context.close();
});

test('only this app’s old copies are removed', async ({ page, site }) => {
  const others = [`${site.app.id}-two-1.0.0`, 'food-roulette-2.7.1', 'something-else']; await site.open(page); await site.ready(page);
  await page.evaluate(async ([list, old]) => { for (const n of [...list, old]) await (await caches.open(n)).put('x', new Response('kept')); }, [others, `${site.app.id}-0.0.1`]);
  site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version'); expect((await names(page)).sort()).toEqual([...others, `${site.app.id}-${NEXT}`].sort());
});

test('another open window keeps its place, and is told about the update', async ({ page, context, site }) => {
  await site.open(page, { [site.key]: samples.game }); await site.ready(page); const other = await context.newPage(); await other.goto(site.url); await other.getByRole('button', { name: /^My words/ }).click(); await other.getByLabel('Search my words').fill('Half typed'); site.publish(NEXT); await look(page); await bar(page).getByRole('button', { name: 'Update now' }).click(); await expect(bar(page)).toContainText('Updated to version');
  await expect(bar(other)).toContainText('updated in another window'); await expect(other.getByLabel('Search my words')).toHaveValue('Half typed'); await bar(other).getByRole('button', { name: 'Reload' }).click(); await expect.poll(() => version(other)).toBe(NEXT);
});

test('Check for an update says when there isn’t one', async ({ page, site }) => { await site.open(page); await site.ready(page); await menu(page, 'What’s new'); await page.getByRole('button', { name: 'Check for an update' }).click(); await expect(page.locator('dialog.working')).toContainText('You have the latest version.'); });

test('an app can hold the message back while it is busy', async ({ page, site }) => {
  await site.open(page); await site.ready(page); await start(page); await page.evaluate(() => { APP.waiting = () => { document.documentElement.dataset.told = 'yes'; }; }); site.publish(NEXT); await look(page); await expect(page.locator('html')).toHaveAttribute('data-told', 'yes'); await expect(bar(page)).toBeEmpty(); await page.evaluate(() => Kit.banner()); await expect(bar(page)).toContainText('Update ready');
});

test('it looks for an update after ten minutes away, not before', async ({ page, site }) => {
  await site.open(page); await site.ready(page); await page.evaluate(() => { self.away = async minutes => { const real = Date.now; const hide = h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }; hide(true); Date.now = () => real() + minutes * 6e4; hide(false); Date.now = real; }; });
  site.publish(NEXT); await page.evaluate(() => self.away(9)); await page.waitForTimeout(1200); await expect(bar(page)).toBeEmpty(); await page.evaluate(() => self.away(10)); await expect(bar(page)).toContainText('Update ready');
});
