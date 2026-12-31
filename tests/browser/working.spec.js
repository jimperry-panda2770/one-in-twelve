'use strict';
// working.js and working.css by themselves, on a page without kit.js or an app.
const { test, expect } = require('./site.js');
const start = async (page, site) => { await page.goto(`${site.url}tests/browser/fixtures/blank.html`); }, box = page => page.locator('dialog.working');

test('it covers the screen until the job is finished, then says so', async ({ page, site }) => {
  await start(page, site); await page.evaluate(() => { document.querySelector('#under').onclick = () => { document.title = 'Tapped'; }; self.job = Working.run('Saving…', () => new Promise(done => { self.finish = done; })).then(value => { Working.done('Saved.'); return value; }); });
  await expect(box(page)).toContainText('Saving…'); await expect(page.locator('#under')).not.toBeFocused(); await page.locator('#under').click({ force: true, timeout: 1500 }).catch(() => {}); await page.keyboard.press('Escape'); await expect(box(page)).toBeVisible(); await expect(page).toHaveTitle('Test page');
  expect(await page.evaluate(() => { self.finish('result'); return self.job; })).toBe('result'); await expect(box(page)).toContainText('Saved.'); await expect(box(page)).toBeHidden();
});
test('a problem stays until it is closed', async ({ page, site }) => { await start(page, site); await page.evaluate(() => Working.fail('That didn’t work.')); await page.waitForTimeout(2500); await expect(box(page)).toContainText('That didn’t work.'); await page.getByRole('button', { name: 'OK' }).click(); await expect(box(page)).toBeHidden(); });
test('a job that fails never leaves the screen covered', async ({ page, site }) => { await start(page, site); expect(await page.evaluate(() => Working.run('Saving…', () => Promise.reject(new Error('No'))).catch(e => e.message))).toBe('No'); await expect(box(page)).toBeHidden(); });
test('a fault nobody caught turns into a message', async ({ page, site, errors }) => { await start(page, site); await page.evaluate(() => { Working.show('Saving…'); setTimeout(() => Promise.reject(new Error('Oops'))); }); await expect(box(page)).toContainText('Something went wrong'); expect(errors).toHaveLength(1); errors.length = 0; });
test('a quick job shows nothing when asked to wait first', async ({ page, site }) => { await start(page, site); await page.evaluate(async () => { self.seen = 0; new MutationObserver(() => { self.seen++; }).observe(document.body, { childList: true, subtree: true }); await Working.run('Saving…', () => Promise.resolve(), 200); }); await page.waitForTimeout(400); expect(await page.evaluate(() => self.seen)).toBe(0); });
