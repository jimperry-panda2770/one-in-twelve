'use strict';
// Walkthroughs from the kit: the buttons stay put, only the step scrolls, and everyone can use them. And short messages never cover the buttons at the bottom.
const { AxeBuilder } = require('@axe-core/playwright'), { test, expect } = require('./site.js');
const sheet = page => page.locator('#ksheet'), foot = (page, name) => sheet(page).locator('.foot').getByRole('button', { name }), head = page => sheet(page).locator('.step h3'), bar = (page, name) => sheet(page).locator('.bar').getByRole('button', { name });
const guide = (page, more = {}) => page.evaluate(o => { const parts = ['Getting ready', 'Doing it', 'Afterward'], steps = [...Array(9)].map((_, i) => ({ part: parts[Math.floor(i / 3)], head: `Step ${i + 1} & more`, html: `<p>Words for step ${i + 1}.</p>${i === 4 ? '<p>A long step with many words in it.</p>'.repeat(40) : ''}` })); Kit.walk('A longer guide', steps, { then: () => { self.ended = (self.ended || 0) + 1; }, ...o }); }, more);
const spots = page => sheet(page).locator('.foot').evaluate(f => [...f.children].map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }));
const look = (site, l) => ({ [`${site.app.id}.look`]: JSON.stringify(l) });

test('the buttons stay where they are on every step, short or long, and only the step scrolls', async ({ page, site }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await site.open(page); await guide(page); const top = await sheet(page).evaluate(s => s.getBoundingClientRect().top), was = await spots(page); await expect(foot(page, 'Back')).toBeDisabled();
  for (let i = 2; i <= 9; i++) { await foot(page, 'Next').click(); await expect(head(page)).toHaveText(`Step ${i} & more`); await expect(sheet(page).locator('.foot p')).toHaveText(`${i} of 9`); expect(await spots(page), `step ${i}`).toEqual(was); expect(await sheet(page).evaluate(s => s.getBoundingClientRect().top)).toBe(top); await expect(head(page)).toBeFocused(); }
  await expect(foot(page, 'Next')).toHaveCount(0); for (let i = 0; i < 4; i++) await foot(page, 'Back').click(); await expect(head(page)).toHaveText('Step 5 & more');
  const body = sheet(page).locator('.body'); expect(await body.evaluate(b => b.scrollHeight > b.clientHeight)).toBe(true); await body.evaluate(b => b.scrollTo(0, 9999)); expect(await spots(page)).toEqual(was); await foot(page, 'Next').click(); expect(await body.evaluate(b => b.scrollTop)).toBe(0);
});
test('Finish, the X and the Back button of the phone all close it, and the app hears of it once', async ({ page, site }) => {
  await site.open(page); await page.locator('h1').click(); const ended = () => page.evaluate(() => self.ended || 0);
  await guide(page, { at: 8 }); await expect(head(page)).toHaveText('Step 9 & more'); await foot(page, 'Finish').click(); await expect(sheet(page)).toBeHidden(); await expect.poll(ended).toBe(1);
  await guide(page); await foot(page, 'Next').click(); await bar(page, 'Close').click(); await expect(sheet(page)).toBeHidden(); await expect.poll(ended).toBe(2);
  await guide(page); await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await expect(sheet(page)).toBeHidden(); await expect.poll(ended).toBe(3);
  await page.getByRole('button', { name: 'Help' }).click(); await expect(sheet(page)).not.toHaveAttribute('data-walk'); await expect(foot(page, 'Close')).toBeVisible();
});
test('a part’s name opens the list of parts, one at a time and on one page', async ({ page, site }) => {
  await page.setViewportSize({ width: 390, height: 700 }); await site.open(page); await guide(page); await expect(sheet(page).locator('.part summary')).toHaveText('Getting ready'); await sheet(page).locator('.part summary').click(); await sheet(page).getByRole('button', { name: 'Doing it' }).click(); await expect(head(page)).toHaveText('Step 4 & more');
  await bar(page, 'See all on one page').click(); await expect(head(page)).toHaveCount(9); await expect(sheet(page).locator('.part')).toHaveCount(3); await sheet(page).locator('.part summary').first().click(); await sheet(page).locator('.part').first().getByRole('button', { name: 'Afterward' }).click(); await expect(head(page).nth(6)).toBeInViewport(); await expect(sheet(page).locator('.part').nth(2)).toBeInViewport();
  await bar(page, 'One step at a time').click(); await expect(head(page)).toHaveText('Step 7 & more'); await expect(sheet(page).locator('.foot p')).toHaveText('7 of 9');
});
test('a short one has only its buttons and the X', async ({ page, site }) => {
  await site.open(page, {}, { walk: true }); await expect(head(page)).toHaveText('Welcome'); await expect(sheet(page).locator('.part')).toHaveCount(0); await expect(bar(page, /one page/)).toHaveCount(0); await expect(bar(page, 'Close')).toBeVisible();
});
test('titles and names are shown as words and never run', async ({ page, site }) => {
  await site.open(page); await page.evaluate(() => Kit.walk('<img src=x onerror=self.ran=1>', [{ part: '<i>A</i>', head: '<b>One</b>', html: '<p>1</p>' }, { part: '<img src=x onerror=self.ran=1>', head: 'Two', html: '<p>2</p>' }]));
  await expect(head(page)).toHaveText('<b>One</b>'); await sheet(page).locator('.part summary').click(); await expect(sheet(page).locator('.part .btn').nth(1)).toHaveText('<img src=x onerror=self.ran=1>'); expect(await page.evaluate(() => self.ran)).toBeUndefined(); await expect(sheet(page).locator('img')).toHaveCount(0);
});
test('a picture for feedback covers a walkthrough, unless its words are the app’s own', async ({ page, site }) => {
  await site.open(page); await guide(page); await expect(sheet(page)).not.toHaveAttribute('data-safe'); await page.keyboard.press('Escape'); await guide(page, { words: 'own' }); await expect(sheet(page)).toHaveAttribute('data-safe', ''); await foot(page, 'Next').click(); await expect(sheet(page)).toHaveAttribute('data-safe', '');
});
test('Feedback opens on top of a step, and the step is still there afterward', async ({ page, site }) => {
  site.edit('version.js', /\n {2}inbox: '[^']*'/, "\n  inbox: 'https://example.invalid/inbox'"); await site.open(page); await guide(page); await foot(page, 'Next').click(); await bar(page, 'Feedback').click(); await expect(page.locator('#kfeed')).toBeVisible(); await page.locator('#kfeed .foot').getByRole('button', { name: 'Cancel' }).click(); await expect(head(page)).toHaveText('Step 2 & more'); await expect(sheet(page)).toBeVisible();
});
for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1440, 900]]) for (const text of ['normal', 'xxl']) test(`it fits ${width} by ${height}, ${text} text`, async ({ page, site }) => {
  // With every button that can be in the top bar
  site.edit('version.js', /\n {2}inbox: '[^']*'/, "\n  inbox: 'https://example.invalid/inbox'"); await page.addInitScript(() => { const all = [{ name: 'Here', lang: 'en-US', localService: true, default: true }]; self.speechSynthesis.getVoices = () => all; });
  await page.setViewportSize({ width, height }); await site.open(page, look(site, { text }));
  const fine = async what => {
    for (const b of await sheet(page).locator('.foot .btn:visible, .bar button:visible').all()) await expect(b, what).toBeInViewport({ ratio: 1 });
    expect(await sheet(page).evaluate(s => [...s.querySelectorAll('*')].filter(e => !e.closest('.sr') && e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || (e.matches('.btn') && e.scrollWidth > e.clientWidth + 1))).map(e => e.outerHTML.slice(0, 80))), what).toEqual([]);
    expect(await sheet(page).evaluate(s => [...s.querySelectorAll('button, summary')].filter(e => e.getClientRects().length).filter(e => e.getBoundingClientRect().height < 44 || e.getBoundingClientRect().width < 44).map(e => e.outerHTML.slice(0, 60))), what).toEqual([]);
    await expect(sheet(page).locator('.bar button:visible')).toHaveCount(4); await expect(head(page), what).toBeInViewport({ ratio: 1 }); expect(await sheet(page).locator('.body').evaluate(b => b.clientHeight), what).toBeGreaterThan(height < 500 ? 100 : 180);
  };
  await guide(page); await fine('first'); await foot(page, 'Next').click(); await fine('middle'); await page.keyboard.press('Escape'); await guide(page, { at: 8 }); await fine('last');
});
const line = page => sheet(page).locator('.bar').evaluate(b => { const t = b.querySelector('h2'), range = document.createRange(); range.selectNodeContents(t); const middle = r => (r.top + r.bottom) / 2, words = [...range.getClientRects()], buttons = [...b.querySelectorAll('button')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return { lines: new Set(words.map(r => Math.round(r.top))).size, cut: t.scrollWidth > t.clientWidth, buttons: buttons.length, rows: new Set(buttons.map(r => Math.round(r.top))).size, off: Math.abs(middle(t.getBoundingClientRect()) - middle(buttons[0])), size: parseFloat(getComputedStyle(t).fontSize) }; });
for (const text of ['normal', 'large', 'xl', 'xxl']) for (const letters of ['usual', 'wide']) test(`the title and the buttons share one line, ${text} text, ${letters} letters`, async ({ page, site }) => {
  if (letters === 'wide') site.edit('styles.css', /$/, '\n#ksheet, #ksheet * { font-family: "DejaVu Sans", Verdana, sans-serif !important; }\n'); // phones and computers have different letters
  site.edit('version.js', /\n {2}inbox: '[^']*'/, "\n  inbox: 'https://example.invalid/inbox'"); await page.addInitScript(() => { const all = [{ name: 'Here', lang: 'en-US', localService: true, default: true }]; self.speechSynthesis.getVoices = () => all; }); await site.open(page, look(site, { text }));
  const show = title => page.evaluate(t => Kit.walk(t, [...Array(9)].map((_, i) => ({ head: `Step ${i + 1}`, html: '<p>Words.</p>' }))), title);
  for (const width of [320, 360, 390, 1280]) { await page.setViewportSize({ width, height: 800 }); for (const title of ['Print guide', 'Show me around']) { await show(title); const l = await line(page); expect(l, `${title}, ${width}`).toMatchObject({ lines: 1, cut: false, buttons: 4, rows: 1 }); expect(l.off).toBeLessThan(3); expect(l.size).toBeGreaterThanOrEqual(12); } }
  await page.setViewportSize({ width: 320, height: 800 }); await show('A title that is much too long for a small phone'); expect(await line(page)).toMatchObject({ cut: false, buttons: 4, rows: 1, size: 12 }); // nothing is cut off, and the buttons stay in their row
  await page.setViewportSize({ width: 1280, height: 800 }); await expect.poll(async () => (await line(page)).lines).toBe(1); // turned or made wider, it grows back
});
for (const mode of ['light', 'dark']) test(`everyone can use it, ${mode}`, async ({ page, site }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await site.open(page, look(site, { mode })); const axe = async () => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`);
  await guide(page); await sheet(page).locator('.part summary').click(); expect(await axe()).toEqual([]); await bar(page, 'See all on one page').click(); expect(await axe()).toEqual([]);
});

/* ---------- Short messages ---------- */
const bars = (page, html) => page.evaluate(h => { document.body.insertAdjacentHTML('beforeend', h); for (const e of document.querySelectorAll('[data-set]')) Object.assign(e.style, Object.fromEntries(e.dataset.set.split(';').map(x => x.split(':')))); }, html);
const gap = (page, box, above) => page.evaluate(([b, a]) => document.querySelector(a).getBoundingClientRect().top - document.querySelector(b).getBoundingClientRect().bottom, [box, above]);
const TABS = '<nav id="tabs" aria-label="Screens" data-set="position:fixed;left:0;right:0;bottom:0;height:72px;background:#444"></nav>';
test.describe('short messages', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'reduce' }); });
  test('sit near the bottom when nothing is fixed there', async ({ page, site }) => { await site.open(page); await page.evaluate(() => Kit.toast('Saved')); const space = await page.evaluate(() => innerHeight - document.querySelector('#ktoast').getBoundingClientRect().bottom); expect(space).toBeGreaterThan(10); expect(space).toBeLessThan(40); });
  test('sit above a row of tabs, without a setting', async ({ page, site }) => { await site.open(page); await bars(page, TABS); await page.evaluate(() => Kit.toast('Saved')); const g = await gap(page, '#ktoast', '#tabs'); expect(g).toBeGreaterThan(6); expect(g).toBeLessThan(40); });
  test('sit above two bars, also when the second one shows a moment later', async ({ page, site }) => { await site.open(page); await bars(page, TABS); await page.evaluate(() => { Kit.toast('Saved'); document.body.insertAdjacentHTML('beforeend', '<div id="acts"></div>'); Object.assign(document.querySelector('#acts').style, { position: 'fixed', left: 0, right: 0, bottom: '72px', height: '60px' }); }); await expect.poll(() => gap(page, '#ktoast', '#acts')).toBeGreaterThan(6); });
  test('ignore a game that fills the screen, and use APP.above for its buttons', async ({ page, site }) => {
    await site.open(page); await bars(page, '<div id="game" data-set="position:fixed;inset:0;display:grid;alignItems:end"><div id="keys" data-set="height:110px"></div></div>'); const low = () => page.evaluate(() => { Kit.toast('Saved'); return innerHeight - document.querySelector('#ktoast').getBoundingClientRect().bottom; });
    expect(await low()).toBeLessThan(40); await page.evaluate(() => { APP.above = '#keys'; }); expect(await low()).toBeGreaterThan(114);
  });
  test('move when the screen turns', async ({ page, site }) => { await site.open(page); await bars(page, TABS); await page.evaluate(() => Kit.toast('Saved')); await page.setViewportSize({ width: 844, height: 390 }); await expect.poll(() => gap(page, '#ktoast', '#tabs')).toBeGreaterThan(6); });
  test('“Press back again to leave” sits above the tabs too', async ({ page, site }) => { await site.open(page); await bars(page, TABS); await page.locator('h1').click(); await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await expect(page.locator('#backnote')).toHaveText('Press back again to leave.'); expect(await gap(page, '#backnote', '#tabs')).toBeGreaterThan(6); });
});
