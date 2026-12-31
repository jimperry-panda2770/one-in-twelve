'use strict';
// Feedback on top of any screen, the five stars, the optional picture, and voting. A small server on this computer answers.
const { AxeBuilder } = require('@axe-core/playwright'), { test, expect, menu } = require('./site.js'), { withInbox } = require('./inbox.js');
const PICTURE = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(6000), feed = page => page.locator('#kfeed');
const look = (site, l) => ({ [`${site.app.id}.look`]: JSON.stringify(l) }), setting = (site, text) => site.edit('version.js', 'self.APP = {\n', `self.APP = {\n  ${text}\n`);
const sendIt = page => page.getByRole('button', { name: 'Send', exact: true }).click(), kept = (page, site, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), `${site.app.id}.${key}`);
const axe = async page => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`);

test('the speech bubble is on every screen and sheet, and only when feedback is on', async ({ page, site }) => {
  await site.open(page); await expect(page.getByRole('button', { name: 'Feedback' })).toHaveCount(0); await withInbox(site); await page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }); await site.open(page, {}, { walk: true }); await expect(page.locator('header .rd')).toBeVisible();
  for (const name of ['Backup', 'Privacy', 'What’s new']) { await menu(page, name); await expect(page.locator('#ksheet .bar [aria-label=Feedback]')).toBeVisible(); await page.keyboard.press('Escape'); }
  await page.evaluate(() => Kit.ACTIONS.walk()); await page.locator('#ksheet .bar [aria-label=Feedback]').click(); await expect(feed(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(feed(page)).toBeHidden(); await expect(page.locator('#ksheet')).toContainText('Step 1 of');
});

test('feedback opens over a half-filled form without losing it, and can send another', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await page.evaluate(() => Kit.open('A form', '<label class="field">Name<input id="half"></label>')); await page.locator('#half').fill('Half typed'); await page.locator('#ksheet [aria-label=Feedback]').click();
  await page.getByRole('textbox', { name: 'Comment' }).fill('One'); await page.mouse.click(5, 5); await expect(feed(page)).toBeVisible(); // a tap outside doesn't lose what was typed
  await sendIt(page); await expect(page.locator('dialog.working')).toContainText('Sent. Thank you!'); await page.locator('dialog.working').click(); await expect(feed(page)).toContainText('Is there anything else'); await page.getByRole('button', { name: 'Send another' }).click(); await page.getByRole('textbox', { name: 'Comment' }).fill('Two'); await sendIt(page); await expect.poll(() => got.length).toBe(2);
  await page.locator('dialog.working').click(); await feed(page).getByRole('button', { name: 'Done' }).click(); await expect(feed(page)).toBeHidden(); await expect(page.locator('#half')).toHaveValue('Half typed'); expect(got.map(m => m.comment)).toEqual(['One', 'Two']);
});

test('stars by themselves can say where someone was', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await menu(page, 'Feedback'); await page.getByRole('radio', { name: '5 stars: Love it' }).check(); await sendIt(page); await expect.poll(() => got.length).toBe(1); expect(got[0]).toMatchObject({ stars: 5, kind: 'Rating', comment: '', details: 'Screen: Home. Game: Round. Level: Easy.' });
});

for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) test(`the five stars stay on one row and nothing is cut off, ${width} wide`, async ({ page, site }) => {
  await page.setViewportSize({ width, height }); await withInbox(site);
  for (const text of ['normal', 'large', 'xl', 'xxl']) {
    await site.open(page, look(site, { text })); await page.evaluate(p => { APP.picture = () => p; }, PICTURE); await page.locator('header .rd').click(); await expect(feed(page)).toBeVisible();
    const seen = await page.evaluate(() => { const at = [...document.querySelectorAll('#kfeed .stars label')].map(l => l.getBoundingClientRect()), box = document.querySelector('#kfeed .body'); return { stars: at.length, rows: new Set(at.map(r => Math.round(r.top))).size, right: Math.max(...at.map(r => r.right)) <= innerWidth, wide: box.scrollWidth <= box.clientWidth + 1, tall: Math.min(...at.map(r => r.height)) }; });
    expect(seen, text).toMatchObject({ stars: 5, rows: 1, right: true, wide: true }); expect(seen.tall, text).toBeGreaterThanOrEqual(44); await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeInViewport();
  }
});

for (const mode of ['light', 'dark']) test(`feedback and the leave question can be used by everyone, ${mode}`, async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await withInbox(site); await site.open(page, look(site, { mode })); await page.evaluate(p => { APP.picture = () => p; }, PICTURE); await page.locator('header .rd').click(); expect(await axe(page)).toEqual([]);
  await page.getByRole('textbox', { name: 'Comment' }).fill('Typed'); await page.keyboard.press('Escape'); await expect(page.locator('#leave')).toBeVisible(); expect(await axe(page)).toEqual([]);
});

test('a picture is sent only when the box is ticked, and never holds up the words', async ({ page, site }) => {
  const got = await withInbox(site, n => (n === 3 ? { ok: false, error: 'That message is too long.' } : { ok: true })); await site.open(page); await page.evaluate(p => { APP.picture = () => p; }, PICTURE);
  const say = async (words, tick) => { await page.locator('header .rd').click(); await page.getByRole('textbox', { name: 'Comment' }).fill(words); await expect(page.getByRole('checkbox', { name: /Add this picture/ })).not.toBeChecked(); if (tick) await page.getByRole('checkbox', { name: /Add this picture/ }).check(); const n = got.length; await sendIt(page); await expect.poll(() => got.length).toBeGreaterThan(n); await page.locator('dialog.working').click(); await feed(page).getByRole('button', { name: 'Done' }).click(); };
  await say('Without', false); await say('With', true); expect(got[0]).not.toHaveProperty('picture'); expect(got[1].picture).toBe(PICTURE);
  await say('Too long', true); await expect.poll(() => got.length).toBe(4); expect(got[2].picture).toBe(PICTURE); expect(got[3]).not.toHaveProperty('picture'); expect(got[3]).toMatchObject({ comment: 'Too long', id: got[2].id }); expect(await kept(page, site, 'outbox')).toEqual([]);
  await page.locator('header .rd').click(); await page.getByRole('button', { name: 'Show the whole picture' }).click(); await expect(page.getByRole('button', { name: 'Make the picture small again' })).toBeVisible();
  for (const bad of ['https://example.com/a.jpg', 'data:text/html;base64,AAAA', '"><b>x</b>', null, 5]) { await page.evaluate(b => { document.querySelector('#kfeed').close(); APP.picture = () => b; Kit.ACTIONS.feedback(); }, bad); await expect(page.locator('#kfeed .shot')).toHaveCount(0); }
});

test('when space runs low the words are kept without the picture', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await page.evaluate(p => { APP.picture = () => p; const real = Storage.prototype.setItem; Storage.prototype.setItem = function set(k, v) { if (String(v).length > 5000) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); }; }, PICTURE);
  await page.locator('header .rd').click(); await page.getByRole('textbox', { name: 'Comment' }).fill('Words'); await page.getByRole('checkbox', { name: /Add this picture/ }).check(); await sendIt(page); await expect(page.locator('dialog.working')).toContainText('without the picture'); expect(got).toHaveLength(1); expect(got[0].comment).toBe('Words'); expect(got[0]).not.toHaveProperty('picture');
});

/* ---------- Voting ---------- */
const IDEAS = { ok: true, ideas: { now: [{ id: 'a', idea: 'First <b>idea</b>', group: 'Games' }, { id: 'b', idea: 'Second idea', group: 'Games' }], planned: [], live: [{ id: 'c', idea: 'Already here', version: '1.0.0' }], limit: 1 } };
const answerVotes = got => () => (got.at(-1)?.act === 'ideas' ? IDEAS : { ok: true });

test('voting works through the kit, and a phone’s votes are counted as one', async ({ page, site }) => {
  const got = []; const box = await withInbox(site, () => answerVotes(box)()); await site.open(page); await menu(page, 'Vote on ideas'); await expect(page.locator('#ksheet .idea').first()).toContainText('First <b>idea</b>');
  await page.locator('.idea').first().getByRole('button', { name: 'Thumbs up' }).click(); await page.locator('.idea').nth(1).getByRole('button', { name: 'Thumbs up' }).click(); await expect(page.locator('#ksheet .err')).toContainText('one thumbs up'); await page.getByRole('button', { name: 'Send my votes' }).click(); await expect(page.locator('dialog.working')).toContainText('Your votes are in');
  got.push(...box.filter(m => m.act === 'vote')); expect(got).toHaveLength(1); expect(got[0].votes).toEqual({ a: 'up' }); expect(got[0].phone).toBe(await kept(page, site, 'voter'));
});

test('with lastingNumber off, the number that stays goes with votes and never with feedback', async ({ page, site }) => {
  expect(site.app.lastingNumber).toBe(false); const box = await withInbox(site, () => answerVotes(box)()); await site.open(page);
  const vote = async (name, at) => { await menu(page, 'Vote on ideas'); await page.locator('.idea').nth(at).getByRole('button', { name }).click(); await page.getByRole('button', { name: 'Send my votes' }).click(); await expect(page.locator('dialog.working')).toContainText('Your votes are in'); await page.locator('dialog.working').click(); await expect(page.locator('dialog.working')).toBeHidden(); };
  const write = async words => { await menu(page, 'Feedback'); await page.getByRole('textbox', { name: 'Comment' }).fill(words); await sendIt(page); await expect(page.locator('dialog.working')).toContainText('Sent.'); await page.locator('dialog.working').click(); await feed(page).getByRole('button', { name: 'Done' }).click(); await page.keyboard.press('Escape'); };
  await write('Before'); await vote('Thumbs up', 0); await write('After'); await vote('Thumbs down', 1); const votes = box.filter(m => m.act === 'vote'), words = box.filter(m => m.comment); expect(votes).toHaveLength(2); expect(words).toHaveLength(2);
  expect(votes[0].phone).toBe(votes[1].phone); expect(new Set([votes[0].phone, words[0].phone, words[1].phone]).size).toBe(3); await expect(page.locator('body')).toBeVisible(); await menu(page, 'Privacy'); await expect(page.locator('#ksheet')).toContainText('If you vote on ideas');
});

test('in a children’s game, voting asks the grown-ups question and feedback doesn’t', async ({ page, site }) => {
  const box = await withInbox(site, () => answerVotes(box)()); setting(site, "grownUps: { actions: ['vote', 'share', 'apps'] },"); await site.open(page); await page.locator('header .rd').click(); await expect(feed(page)).toBeVisible(); await page.keyboard.press('Escape');
  await menu(page, 'Vote on ideas'); await expect(page.locator('#sheet-title')).toHaveText('For grown-ups'); expect(box.filter(m => m.act)).toEqual([]); const [a, b] = (await page.locator('#kgq label').textContent()).match(/\d+/g).map(Number); await page.locator('#kgq input').fill(String(a * b)); await page.getByRole('button', { name: 'Continue' }).click(); await expect(page.locator('#sheet-title')).toHaveText('Vote on ideas');
});

test('the choices are named System, Light and Dark, and an earlier choice is kept', async ({ page, site }) => {
  await site.open(page, look(site, { look: 'meadow', mode: 'dark' })); await menu(page, 'Colors and text size'); await expect(page.locator('#lookf .seg').first().locator('span')).toHaveText(['System', 'Light', 'Dark']); await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked(); await page.getByRole('radio', { name: 'System' }).check(); expect((await kept(page, site, 'look')).mode).toBe('auto');
  const back = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor); await page.emulateMedia({ colorScheme: 'light' }); const day = await back(); await page.emulateMedia({ colorScheme: 'dark' }); expect(await back()).not.toBe(day);
});

/* ---------- This game ---------- */
test('the real address is the approved one, and the policy lets it through', async () => {
  const fs = require('node:fs'), path = require('node:path'), { ROOT } = require('./site.js'), { readApp } = require('../../scripts/project.js'), real = readApp(ROOT);
  expect(real.inbox).toMatch(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/); expect(real.hosts).toEqual(['https://script.google.com', 'https://script.googleusercontent.com']); expect(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')).toContain("connect-src 'self' https://script.google.com https://script.googleusercontent.com;");
});

test('feedback from a paused game says where someone was, and the game is just as it was', async ({ page, site }) => {
  const { start, game } = require('./site.js'), got = await withInbox(site); await site.open(page); await expect(page.locator('header [aria-label=Feedback]')).toBeVisible(); await start(page, { mode: 'Round Cascade', level: 'Hard' }); const before = await game(page);
  await page.getByRole('button', { name: 'Pause' }).click(); const time = await page.locator('#score').textContent(); await page.locator('#ksheet .bar [aria-label=Feedback]').click(); await expect(feed(page)).toContainText('Include what I was playing'); await page.getByRole('textbox', { name: 'Comment' }).fill('Fun'); await page.waitForTimeout(1200); await sendIt(page); await expect.poll(() => got.length).toBe(1);
  expect(got[0]).toMatchObject({ app: 'one-in-twelve', comment: 'Fun', details: `Screen: Playing. Game: Round Cascade. Level: Hard. Word 1, number ${await page.evaluate(w => Words.all.indexOf(w) + 1, before.word)} in the list. Hints: 0 letters.` }); expect(got[0]).not.toHaveProperty('picture');
  await page.locator('dialog.working').click(); await feed(page).getByRole('button', { name: 'Done' }).click(); await page.getByRole('button', { name: 'Keep playing' }).click(); expect((await page.locator('#board b').allTextContents()).join('').toLowerCase()).toBe(before.grid); expect(await page.locator('#score').textContent()).toBe(time);
});
