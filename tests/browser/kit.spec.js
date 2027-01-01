'use strict';
// The shared parts in kit.js, beta.js and the feedback form, which stays off until an address is set.
const { test, expect, menu } = require('./site.js'), { withInbox } = require('./inbox.js');

test('feedback sends only what the form says', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await menu(page, 'Feedback'); await expect(page.locator('#fb .seg span')).toHaveText(['Idea', 'Problem', 'Question', 'Comment']);
  await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.locator('#fb .err')).toHaveText('Tap a star or write a comment.'); expect(got).toEqual([]);
  await page.getByRole('radio', { name: '4 stars: Good' }).check(); await page.getByRole('radio', { name: 'Comment', exact: true }).check(); await page.getByRole('textbox', { name: 'Comment' }).fill('I like it'); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.locator('dialog.working')).toContainText('Sent. Thank you!');
  expect(got).toHaveLength(1); expect(Object.keys(got[0]).sort()).toEqual(['admin', 'app', 'comment', 'details', 'id', 'kind', 'phone', 'stars', 'version']); expect(got[0]).toMatchObject({ app: site.app.id, version: site.app.version, stars: 4, kind: 'Comment', comment: 'I like it', details: 'Screen: Home. Game: Round. Level: Easy.', admin: false }); expect(got[0].phone).not.toBe(got[0].id);
});

test('the screen name is left out when the box is unticked', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await menu(page, 'Feedback'); await page.getByRole('textbox', { name: 'Comment' }).fill('Short'); await page.getByRole('checkbox', { name: /Include what I was playing/ }).uncheck(); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect.poll(() => got.length).toBe(1); expect(got[0].comment).toBe('Short'); expect(got[0]).not.toHaveProperty('details');
});

test('feedback waits when there is no signal, and is sent once later', async ({ page, site, errors }) => {
  // A browser may try again by itself when a connection drops, so the pretend signal stays off until it is turned on.
  let signal = false; const received = [], tried = await withInbox(site, () => (signal ? { ok: true } : 'offline'));
  await site.open(page); await menu(page, 'Feedback'); await page.getByRole('textbox', { name: 'Comment' }).fill('Later'); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.locator('dialog.working')).toContainText('It will be sent later');
  const box = () => page.evaluate(id => JSON.parse(localStorage.getItem(`${id}.outbox`)), site.app.id); const [waiting] = await box(); expect(waiting.comment).toContain('Later'); expect(new Set(tried.map(m => m.id))).toEqual(new Set([waiting.id]));
  const before = tried.length; signal = true; await page.reload(); await expect.poll(box).toEqual([]); received.push(...tried.slice(before)); expect(received).toEqual([waiting]);
  await page.reload(); await page.locator('#main').waitFor(); await page.waitForTimeout(300); expect(tried).toHaveLength(before + 1); errors.length = 0;
});

test('versions are compared as numbers, and unsafe words are made safe', async ({ page, site }) => {
  await site.open(page); expect(await page.evaluate(() => [Kit.newer('1.10.0', '1.9.0'), Kit.newer('1.0.0', '1.0.0'), Kit.newer('2.0.0', '10.0.0'), Kit.esc('<a href="x">\'&'), Kit.esc(null)])).toEqual([true, false, false, '&lt;a href=&quot;x&quot;&gt;&#39;&amp;', '']); expect(await page.evaluate(() => typeof Kit.VERSION)).toBe('string');
});

test('closing one sheet to open another runs only the right follow-up', async ({ page, site }) => {
  await site.open(page); await page.evaluate(() => { self.ran = []; Kit.open('One', ''); Kit.whenClosed(() => self.ran.push('one')); Kit.close(); Kit.open('Two', ''); Kit.whenClosed(() => self.ran.push('two')); }); await page.waitForTimeout(200); expect(await page.evaluate(() => self.ran)).toEqual([]); await page.keyboard.press('Escape'); await expect.poll(() => page.evaluate(() => self.ran)).toEqual(['two']);
});

test('the QR code is drawn for this app’s own address', async ({ page, site }) => {
  test.skip(!site.app.share, 'This app isn’t shared.');
  await site.open(page); await menu(page, 'Share'); await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible(); expect(await page.evaluate(() => { const count = u => (Kit.qr(u).match(/M\d/g) || []).length; return count(APP.url) > 200 && Kit.qr(APP.url) !== Kit.qr(APP.url + '?'); })).toBe(true);
});

test('an app without qrcode.js can still be shared', async ({ page, site }) => { await site.open(page); await page.evaluate(() => { self.qrcode = undefined; Kit.ACTIONS.share(); }); await expect(page.getByRole('button', { name: 'Send the link' })).toBeVisible(); });

test('read aloud uses only a voice that is on the device', async ({ page, site }) => {
  await page.addInitScript(() => { const all = [{ name: 'Far', lang: 'en-US', localService: false, default: true }, { name: 'Here', lang: 'en-US', localService: true, default: false }], said = []; self.said = said; self.all = all;
    const fake = { getVoices: () => self.all, speak: u => { said.push([u.voice.name, u.text]); setTimeout(() => u.onend?.()); }, cancel() {}, addEventListener() {} }; Object.defineProperty(self, 'speechSynthesis', { get: () => fake }); self.SpeechSynthesisUtterance = function Words(text) { this.text = text; }; });
  await site.open(page); await menu(page, 'Privacy'); await page.getByRole('button', { name: 'Read this aloud' }).click(); await expect.poll(() => page.evaluate(() => self.said.length)).toBeGreaterThan(3); expect(await page.evaluate(() => [...new Set(self.said.map(s => s[0]))])).toEqual(['Here']);
  await page.addInitScript(() => { self.all = self.all.slice(0, 1); }); await page.reload(); await expect(page.locator('#main')).toBeVisible(); await expect(page.getByRole('button', { name: 'Read this screen aloud' })).toBeHidden();
});

test('tester marks are kept, and an issue stays on the device while feedback is off', async ({ page, site }) => {
  test.skip(!site.app.testing || !!site.app.inbox, 'This app isn’t in testing, or has feedback turned on.');
  await site.open(page); await menu(page, 'Tester checklist'); const first = page.locator('#ksheet .chk').first(); await first.getByRole('button', { name: /^Looks good/ }).click(); await expect(first).toHaveClass(/is-good/); const second = page.locator('#ksheet .chk').nth(1); await second.getByRole('button', { name: /^Issue/ }).click();
  await page.getByRole('button', { name: 'Save the issue' }).click(); await expect(page.locator('#bi .err')).toContainText('Write a few words'); await page.getByLabel('What happened?').fill('It <b>vanished</b>'); await page.getByRole('button', { name: 'Save the issue' }).click(); await expect(second).toContainText('You reported: It <b>vanished</b>');
  // With everything in the newest version marked, the checklist opens the next version that has something left. So open the newest again.
  await page.reload(); await menu(page, 'Tester checklist'); const newest = page.locator('#ksheet details[data-v]').first(); if (await newest.getAttribute('open') === null) await newest.locator('summary').click(); await expect(first).toHaveClass(/is-good/); await expect(second).toHaveClass(/is-issue/); await second.getByRole('button', { name: /^Works now/ }).click(); await expect(second).toHaveClass(/is-good/);
});

test('a reported issue is sent once feedback is on', async ({ page, site }) => {
  test.skip(!site.app.testing, 'This app isn’t in testing.');
  const got = await withInbox(site); await site.open(page); await menu(page, 'Tester checklist'); await page.locator('#ksheet .chk').first().getByRole('button', { name: /^Issue/ }).click(); await page.getByLabel('What happened?').fill('Nothing happened'); await page.getByRole('button', { name: 'Send the issue' }).click(); await expect.poll(() => got.length).toBe(1); expect(got[0].kind).toBe('Problem'); expect(got[0].comment).toMatch(/^Test for version [\d.]+: .*\nWhat happened: Nothing happened$/s);
});

test('the app works without the optional parts', async ({ page, site }) => {
  for (const name of ['checks', 'beta', 'theme', 'qrcode']) site.edit('index.html', `<script src="${name}.js"></script>\n`, ''); await site.open(page); await expect(page.locator('#choose')).toBeAttached(); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await expect(page.locator('#ksheet .line').first()).toHaveText('Colors and text size'); await expect(page.locator('#ksheet')).not.toContainText('Tester');
});

/* ---------- Settings: how apps differ without changing the kit ---------- */
const setting = (site, text) => site.edit('version.js', "self.APP = {\n", `self.APP = {\n  ${text}\n`);
const send = async (page, words) => { await menu(page, 'Feedback'); await page.getByRole('textbox', { name: 'Comment' }).fill(words); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.locator('dialog.working')).toContainText('Sent.'); await page.locator('dialog.working').click(); await expect(page.locator('dialog.working')).toBeHidden(); await page.locator('#kfeed').getByRole('button', { name: 'Done' }).click(); await expect(page.locator('#ksheet .menu')).toBeVisible(); await page.keyboard.press('Escape'); }; // back on the menu it was opened from

test('lastingNumber decides whether messages can be seen as one phone’s, and the form says so', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await send(page, 'One'); await send(page, 'Two'); expect(got[0].phone).not.toBe(got[1].phone); expect(await page.evaluate(id => localStorage.getItem(`${id}.phone`), site.app.id)).toBeNull();
  site.edit('version.js', 'lastingNumber: false', 'lastingNumber: true'); await page.evaluate(async () => { for (const n of await caches.keys()) await caches.delete(n); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }); await page.reload(); await page.locator('#main').waitFor();
  await menu(page, 'Feedback'); await expect(page.locator('#fb')).toContainText('a random number for this device'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await send(page, 'Three'); await send(page, 'Four'); expect(got[2].phone).toBe(got[3].phone); expect(got[2].phone).not.toBe(got[1].phone);
});

test('the grown-ups question guards the buttons an app chooses, and links can’t get around it', async ({ page, site }) => {
  test.skip(!site.app.share || !site.app.more, 'This app has no sharing or link.');
  setting(site, "grownUps: { actions: ['share', 'apps'], text: 'This part is for grown-ups.' },"); await site.open(page); await menu(page, 'About this app'); await expect(page.locator('#ksheet a')).toHaveCount(0); await page.getByRole('button', { name: 'See more of our apps' }).click(); await expect(page.locator('#sheet-title')).toHaveText('For grown-ups'); await page.keyboard.press('Escape');
  await menu(page, 'Share'); await expect(page.locator('#kgq')).toContainText('This part is for grown-ups.'); const [a, b] = (await page.locator('#kgq label').textContent()).match(/\d+/g).map(Number);
  await page.locator('#kgq input').fill(String(a * b + 1)); await page.getByRole('button', { name: 'Continue' }).click(); await expect(page.locator('#kgq .err')).toHaveText('That’s not it. Try again.');
  await page.locator('#kgq input').fill(String(a * b)); await page.getByRole('button', { name: 'Continue' }).click(); await expect(page.locator('#sheet-title')).toHaveText('Share this app'); await page.keyboard.press('Escape'); await menu(page, 'Share'); await expect(page.locator('#sheet-title')).toHaveText('Share this app');
});

test('an app can use data-do for itself, and give the kit data-k', async ({ page, site }) => {
  setting(site, "buttons: 'k',"); await site.open(page); expect(await page.evaluate(() => Kit.MARK)).toBe('data-k'); await page.evaluate(() => { Kit.ACTIONS.save = () => { document.title = 'Wrong'; }; const b = document.createElement('button'); b.dataset.do = 'save'; b.textContent = 'The app’s own'; document.body.append(b); b.click(); Kit.ACTIONS.credits(); });
  await expect(page).not.toHaveTitle('Wrong'); await page.locator('#ksheet .foot [data-k=close]').click(); await expect(page.locator('#ksheet')).toBeHidden();
});

test('extra icons and extra help topics come from the app', async ({ page, site }) => {
  site.edit('version.js', 'icons: {', "icons: { horn: 'M1 2h3', help: 'M9 9h9',"); setting(site, "helpExtra: [['Zebra crossing', ['Only in a search.']]],"); await site.open(page); expect(await page.evaluate(() => [Kit.icon('horn').includes('M1 2h3'), Kit.icon('help').includes('M9 9h9'), Kit.icon('note', true).includes('M3 3l18 18')])).toEqual([true, true, true]);
  await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#hl')).not.toContainText('Zebra'); await page.getByRole('searchbox').fill('zebra'); await expect(page.locator('#hl')).toContainText('Only in a search.');
});

test('sign-in roles change the notes, the feedback and the tasks', async ({ page, site }) => {
  const got = await withInbox(site); setting(site, "tasks: [{ id: 'login', title: 'Add a login', steps: ['Open it', 'Add <b>one</b>'], url: 'https://console.example/', open: 'Open Google' }, { id: 'bad', title: 'Bad link', steps: [], url: 'javascript:alert(1)' }],"); site.edit('version.js', /items: \[/, "items: [{ admin: 'Only for Jim.' }, { child: 'Only for children.' },"); await site.open(page);
  const notes = role => page.evaluate(r => { self.ROLE = r; return [Kit.notesFor(APP.notes[0]).filter(t => t.startsWith('Only')), Kit.openTasks().length, Kit.taskCard() !== '']; }, role); expect(await notes('')).toEqual([[], 0, false]); expect(await notes('user')).toEqual([['Only for children.'], 0, false]); expect(await notes('admin')).toEqual([['Only for Jim.'], 2, true]);
  await page.evaluate(() => Kit.ACTIONS.tasks()); await expect(page.locator('#ksheet a')).toHaveCount(1); await expect(page.locator('#ksheet ol').first()).toContainText('Add <b>one</b>'); await page.locator('#ksheet').getByRole('button', { name: 'Done' }).first().click(); await expect(page.locator('#ksheet')).toContainText('Finished'); expect(await page.evaluate(() => Kit.openTasks().map(t => t.id))).toEqual(['bad']);
  await page.evaluate(() => Kit.sendRating({ stars: 5 })); await expect.poll(() => got.length).toBe(1); expect(got[0]).toMatchObject({ admin: true, stars: 5, kind: 'Rating', comment: '' });
});

test('a message that the app can’t keep first is not sent', async ({ page, site }) => {
  const got = await withInbox(site); await site.open(page); await page.evaluate(() => { APP.also = async m => { self.kept = m; if (!self.fine) throw new Error('No signal. Try again.'); }; APP.careful = () => 'Leave out names.'; }); await menu(page, 'Feedback'); await expect(page.locator('#fb')).toContainText('Leave out names.');
  await page.getByRole('textbox', { name: 'Comment' }).fill('Hello'); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.locator('#fb .err')).toHaveText('No signal. Try again.'); expect(got).toEqual([]); await page.evaluate(() => { self.fine = true; }); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect.poll(() => got.length).toBe(1); expect(got[0].id).toBe(await page.evaluate(() => self.kept.id));
});

test('a game’s backup keeps the shape the live games use', async ({ page, site }) => {
  await site.open(page); const [file] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => Kit.saveFile({ stars: 7, name: 'Léa' }, 'game.json'))]); const text = require('node:fs').readFileSync(await file.path(), 'utf8'); expect(JSON.parse(text)).toEqual({ app: site.app.id, version: site.app.version, save: { stars: 7, name: 'Léa' } });
  const read = t => page.evaluate(x => Kit.readFile({ files: [new File([x], 'a.json')] }), t); expect(await read(text)).toEqual({ stars: 7, name: 'Léa' }); for (const bad of ['', '{', '{"app":"other","save":{}}', text.replace('"save"', '"x"')]) expect(await read(bad)).toBeNull();
});

test('words are made safe once, never twice', async ({ page, site }) => {
  await site.open(page); expect(await page.evaluate(() => [Kit.safe('Mac & <b>cheese</b>'), Kit.safe(Kit.esc('Mac & <b>')), Kit.safe('&nbsp;')])).toEqual(['Mac &amp; &lt;b&gt;cheese&lt;/b&gt;', 'Mac &amp; &lt;b&gt;', '&amp;nbsp;']); await page.evaluate(() => Kit.open('<img src=x onerror=alert(1)>', '')); await expect(page.locator('#sheet-title')).toHaveText('<img src=x onerror=alert(1)>');
});

test('the kit adds the parts of the page it needs', async ({ page, site }) => { site.edit('index.html', /<div id="update"[\s\S]*?<\/div>\n/, ''); site.edit('index.html', /<dialog id="ksheet"[\s\S]*?<\/dialog>\n/, ''); site.edit('index.html', /<div id="ktoast"[^\n]*\n<div id="ksay"[^\n]*\n/, ''); await site.open(page); await menu(page, 'Privacy'); await expect(page.locator('#sheet-title')).toHaveText('Privacy'); expect(await page.evaluate(() => document.body.firstElementChild.id)).toBe('update'); });

test('an app without looks keeps its own colors', async ({ page, site }) => { site.edit('version.js', /\n {2}looks: \{[^}]*\},/, ''); await site.open(page); expect(await page.evaluate(() => [Kit.ACTIONS.look === undefined, document.documentElement.dataset.look === undefined, Kit.lookName()])).toEqual([true, true, '']); expect(await page.evaluate(() => Object.values(Kit.TEXTS))).toEqual(['Standard', 'Large', 'Larger', 'Largest']); });

test('nothing is spoken when the only voices are on the internet', async ({ page, site }) => {
  await page.addInitScript(() => { self.said = 0; const fake = { getVoices: () => [{ name: 'Far', lang: 'en-US', localService: false, default: true }], speak: () => { self.said++; }, cancel() {}, addEventListener() {} }; Object.defineProperty(self, 'speechSynthesis', { get: () => fake }); });
  await site.open(page); expect(await page.evaluate(() => [Kit.speak('Hello'), self.said])).toEqual([false, 0]); await expect(page.locator('html')).toHaveAttribute('data-voice', 'no'); await expect(page.getByRole('button', { name: 'Read this screen aloud' })).toBeHidden();
});

test('Help search looks at the words people see, not at how they are written', async ({ page, site }) => {
  await site.open(page); await page.evaluate(() => { APP.helpExtra = [['Salt &amp; pepper', ['Made <strong class="quagga">bold</strong> with<br>care.']], ['Odd one', ['<img src="missing.png" alt="" onerror="self.ran = 1">Okapi']]]; Kit.help([['Plain', ['Nothing here.']]]); });
  const box = page.getByRole('searchbox'), list = page.locator('#hl');
  await box.fill('salt & pepper'); await expect(list).toContainText('Salt & pepper'); await box.fill('made bold'); await expect(list).toContainText('Made bold');
  for (const hidden of ['quagga', 'strong', 'amp;', 'onerror']) { await box.fill(hidden); await expect(page.locator('#hn'), hidden).toBeVisible(); }
  expect(await page.evaluate(() => self.ran)).toBeUndefined();
});

test('a short message closes with a tap, and the tap doesn’t reach what is behind it', async ({ page, site }) => {
  await site.open(page); await page.evaluate(() => { self.through = 0; document.addEventListener('click', () => { self.through++; }); Kit.toast('Saved & <b>done</b>'); }); const box = page.locator('#ktoast'); await expect(box.locator('p')).toHaveText('Saved & <b>done</b>'); await expect(box).toHaveClass('on');
  const at = await box.locator('p').boundingBox(); await page.mouse.click(at.x + 8, at.y + at.height / 2); await expect(box).not.toHaveClass('on'); await expect(box).toBeHidden(); expect(await page.evaluate(() => self.through)).toBe(0);
  await page.evaluate(() => Kit.toast('Again')); await expect(box).toBeVisible(); await page.keyboard.press('Escape'); await expect(box).toBeHidden();
});

test('a short message can be read aloud, and stays until the reading is done', async ({ page, site }) => {
  await page.addInitScript(() => { self.said = []; const fake = { getVoices: () => [{ name: 'Own', lang: 'en-US', localService: true, default: true }], speak: u => { self.said.push(u.text); self.finish = () => u.onend?.(); }, cancel() {}, addEventListener() {} }; Object.defineProperty(self, 'speechSynthesis', { value: fake }); self.SpeechSynthesisUtterance = function (text) { this.text = text; }; });
  await page.clock.install(); await site.open(page); await page.evaluate(() => Kit.toast('Read me')); const box = page.locator('#ktoast'), button = box.getByRole('button', { name: 'Read this message aloud' }); await button.click(); expect(await page.evaluate(() => self.said)).toEqual(['Read me']); await page.evaluate(() => document.activeElement.blur());
  await page.clock.runFor(9000); await expect(box).toBeVisible(); await page.evaluate(() => self.finish()); await page.clock.runFor(2000); await expect(box).toBeHidden();
  await page.evaluate(() => Kit.toast('Not read')); await page.clock.runFor(6000); await expect(box).toBeHidden();
});
