'use strict';
// The picture for feedback never shows private details. Everything here is made up.
const { test, expect, saved } = require('./site.js'), { withInbox } = require('./inbox.js'), { watch, picture } = require('./private.js');
const fs = require('node:fs'), path = require('node:path');
const SECRETS = ['Zelda Quimby', '987 Marmalade Lane', '$482.17', 'DUCK42', 'zelda@example.com'], PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const none = (got, where) => { for (const s of SECRETS) for (const word of s.split(' ')) expect(got.words, `${where}: ${word}`).not.toContain(word); expect(got.photos, `${where}: photos`).toBe(0); expect(got.shot, `${where}: a picture was made`).toMatch(/^data:image\/jpeg/); };
async function start(page, site) { await watch(page); const got = await withInbox(site); await site.open(page); for (const s of SECRETS) { await page.getByLabel('Add to the list').fill(s); await page.getByRole('button', { name: 'Add', exact: true }).click(); } return got; }

// Every action that opens a screen, with words that should show. A new action has to be added to one of these two lists, or this test fails.
const SCREENS = { menu: 'Menu', help: 'Help', walk: 'Welcome', privacy: 'Privacy', backups: 'Backup', look: 'Colors and text size', credits: 'About this app', news: 'What’s new', install: 'Put it on your phone', share: 'Share this app', erase: '', setaside: '', tasks: '', vote: '', beta: '', betanew: '' };
const NOT_SCREENS = ['read', 'feedback', 'close', 'askyes', 'grown', 'sharelink', 'installnow', 'apps', 'later', 'reload', 'update', 'check', 'taskdone', 'tasklater', 'saveraw', 'backup', 'bringback', 'walkto', 'betagood', 'betabad'];

test('no screen shows a made-up private detail in the picture', async ({ page, site }) => {
  test.setTimeout(90000); await start(page, site); const list = await picture(page); none(list, 'My list'); expect(list.words).toContain('My list'); expect(list.words).toContain('Add');
  const names = await page.evaluate(() => Object.keys(Kit.ACTIONS)); expect(names.filter(n => !(n in SCREENS) && !NOT_SCREENS.includes(n)), 'screens that nobody added to this test').toEqual([]);
  for (const [name, words] of Object.entries(SCREENS)) {
    if (!names.includes(name)) continue; await page.evaluate(n => Kit.ACTIONS[n](), name); await page.waitForTimeout(60); const got = await picture(page); none(got, name); if (words) expect(got.words, name).toContain(words); await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
  }
  await page.waitForTimeout(500); await page.evaluate(() => { Working.off(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); }); await page.getByRole('button', { name: 'Delete Zelda Quimby' }).click(); await expect(page.locator('#ksheet')).toContainText('Zelda Quimby'); none(await picture(page), 'Delete this?'); // a question that names what is typed
});

test('a new sheet is covered until it says it is safe, and private parts stay covered inside it', async ({ page, site }) => {
  await start(page, site); const sheet = (safe, extra = '') => page.evaluate(([s, x, html]) => { Kit.open('DUCK42', html + x); if (s) Kit.allSafe(); }, [safe, extra, `<p>Zelda Quimby</p><img src="${PHOTO}" width="40" height="40"><svg width="40" height="40" viewBox="0 0 4 4"><path d="M0 0h4v4H0z"/></svg><label class="field">Name<input value="987 Marmalade Lane"></label><div contenteditable>$482.17</div>`]);
  await sheet(false); none(await picture(page), 'covered'); await page.evaluate(() => Kit.open('Plain', '<p>zelda@example.com</p>')); none(await picture(page), 'after a safe sheet');
  await sheet(true, '<p data-private>zelda@example.com</p>'); const open = await picture(page); expect(open.words).toContain('DUCK42'); expect(open.words).toContain('Zelda Quimby'); expect(open.photos).toBe(1); for (const s of ['987 Marmalade Lane', '$482.17', 'zelda@example.com']) expect(open.words).not.toContain(s);
  await page.evaluate(() => Kit.open('Plain', '<p>Zelda Quimby</p>')); none(await picture(page), 'the next sheet starts covered');
});

test('an app that shows nothing private can leave the picture open, and closed sections stay out', async ({ page, site }) => {
  site.edit('version.js', 'self.APP = {\n', "self.APP = {\n  pictures: 'open', leaveOut: '.quiet',\n"); await start(page, site); await page.evaluate(() => Kit.open('Open', '<p>Shown words</p><p data-private>DUCK42</p><p class="quiet">Left out</p><details><summary>More</summary><p>Tucked away</p></details>')); const got = await picture(page);
  expect(got.words).toContain('Zelda Quimby'); expect(got.words).toContain('Shown words'); for (const s of ['DUCK42', 'Left out', 'Tucked away']) expect(got.words.replace(/^.*?Shown words/, '')).not.toContain(s);
  await page.evaluate(() => Kit.ACTIONS.feedback()); await expect(page.locator('#kfeed .shot')).not.toContainText('covered');
});

test('the form explains the picture, and sends it only when ticked', async ({ page, site }, info) => {
  const got = await start(page, site); await page.locator('header [aria-label=Feedback]').click(); const form = page.locator('#kfeed'); await expect(form).toContainText('Words and photos are covered.'); await expect(form).toContainText('Add the picture only if it helps show what you’re telling us about.'); await expect(form.getByRole('checkbox', { name: /Add this picture/ })).not.toBeChecked();
  const size = await form.locator('.thumb').boundingBox(); expect(Math.min(size.width, size.height), 'the small picture is big enough for a finger').toBeGreaterThanOrEqual(44);
  const src = await form.locator('.thumb img').getAttribute('src'); fs.writeFileSync(path.join(info.outputDir, '..', `picture-${info.project.name}.jpg`), Buffer.from(src.split(',')[1], 'base64'));
  await page.getByRole('textbox', { name: 'Comment' }).fill('Look at this'); await form.getByRole('checkbox', { name: /Add this picture/ }).check(); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect.poll(() => got.length).toBe(1); expect(got[0].picture).toBe(src); expect(src.length).toBeLessThanOrEqual(45000); await expect.poll(() => saved(page, `${site.app.id}.outbox`)).toEqual([]); // emptied a moment after the answer comes back
});

test('the picture has the page’s own background, not black', async ({ page, site }) => {
  await start(page, site); const got = await picture(page); const [r, g, b] = await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return [...pen.getImageData(Math.round(i.width / 2), i.height - 4, 1, 1).data]; }, got.shot); expect(Math.min(r, g, b)).toBeGreaterThan(200);
});

test('drawings are cut to their outline, as on the page', async ({ page, site }) => {
  await start(page, site); await page.evaluate(() => { const d = document.createElement('div'); d.dataset.safe = ''; d.style = 'position:fixed;inset:0;z-index:9;background:#fff'; d.innerHTML = '<svg width="200" height="200" viewBox="0 0 100 100"><clipPath id="round"><circle cx="50" cy="50" r="40"/></clipPath><g clip-path="url(#round)"><path d="M0 0H100V100H0Z" fill="#ff0000"/></g></svg>'; document.body.append(d); });
  const got = await picture(page), at = (x, y) => page.evaluate(async ([src, x, y]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'), k = i.width / innerWidth; c.width = i.width; c.height = i.height; const pen = c.getContext('2d'); pen.drawImage(i, 0, 0); return [...pen.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data]; }, [got.shot, x, y]);
  const middle = await at(100, 100), corner = await at(8, 8); expect(middle[0]).toBeGreaterThan(200); expect(middle[1]).toBeLessThan(80); expect(Math.min(...corner)).toBeGreaterThan(200);
});

test('without snapshot.js there is no picture', async ({ page, site }) => {
  site.edit('index.html', '<script src="snapshot.js"></script>\n', ''); await withInbox(site); await site.open(page); await page.locator('header [aria-label=Feedback]').click(); await expect(page.locator('#kfeed .stars')).toBeVisible(); await expect(page.locator('#kfeed .shot')).toHaveCount(0);
});
