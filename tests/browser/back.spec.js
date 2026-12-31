'use strict';
// The phone's Back button. On a phone it closes a pop-up through the browser, which tests can only copy with Escape. Everything else is a real step back.
const { test, expect, menu } = require('./site.js');
const press = page => page.evaluate(() => history.back()), here = (page, site) => page.url().startsWith(site.url);
const NOTE = 'Press back again to leave.';

test('Back closes what is open and stays in the app', async ({ page, site }) => {
  await site.open(page); for (const name of ['Backup', 'Privacy', 'Colors and text size']) { await menu(page, name); await press(page); await expect(page.locator('#ksheet')).toBeHidden(); expect(here(page, site)).toBe(true); } await expect(page.locator('#backnote.on')).toHaveCount(0);
});

test('from the first screen it takes two presses to leave', async ({ page, site }) => {
  await site.open(page); await page.locator('h1').click(); await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); expect(here(page, site)).toBe(true); await press(page); await expect.poll(() => page.url()).toContain('icon-192.png');
});

test('carrying on after one press means the next press asks again', async ({ page, site }) => {
  await site.open(page); await page.locator('h1').click();
  for (let i = 0; i < 3; i++) { await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); await page.locator('h1').click(); await expect(page.locator('#backnote')).toHaveText(''); expect(here(page, site)).toBe(true); }
  await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); await expect(page.locator('#backnote')).toHaveText('', { timeout: 6000 }); await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); expect(here(page, site)).toBe(true);
});

for (const way of ['Back', 'Escape']) test(`${way} asks before something typed is lost`, async ({ page, site }) => {
  const go = () => (way === 'Back' ? press(page) : page.keyboard.press('Escape')); await site.open(page); const form = () => page.evaluate(() => Kit.open('A form', '<label class="field">Name<input id="half" value="Old"></label>')), typed = page.locator('#half');
  await form(); await typed.focus(); await go(); await expect(page.locator('#ksheet')).toBeHidden(); // nothing typed, so no question
  await form(); await typed.fill('New'); await go(); await expect(page.locator('#leave')).toBeVisible(); await page.getByRole('button', { name: 'Keep going' }).click(); await expect(typed).toHaveValue('New'); await go(); await expect(page.locator('#leave')).toBeVisible(); await go(); await expect(page.locator('#leave')).toBeHidden(); await expect(typed).toHaveValue('New');
  await go(); await page.getByRole('button', { name: 'Leave without saving' }).click(); await expect(page.locator('#ksheet')).toBeHidden(); await form(); await go(); await expect(page.locator('#ksheet')).toBeHidden(); expect(here(page, site)).toBe(true);
});

test('settings that save by themselves, searches and the grown-ups question are never asked about', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Colors and text size'); await page.getByRole('radio', { name: 'Dark' }).check(); await press(page); await expect(page.locator('#ksheet')).toBeHidden(); await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await page.getByRole('button', { name: 'Help' }).click(); await page.getByRole('searchbox').fill('backup'); await press(page); await expect(page.locator('#ksheet')).toBeHidden(); await page.evaluate(() => Kit.ACTIONS.grown()); await page.locator('#kgq input').fill('4'); await press(page); await expect(page.locator('#ksheet')).toBeHidden(); await expect(page.locator('#leave')).toHaveCount(0);
});

test('Back does nothing while the app is saving or sending', async ({ page, site }) => {
  await site.open(page); await page.locator('h1').click(); await page.evaluate(() => Working.show('Saving…')); await press(page); await page.waitForTimeout(200); await expect(page.locator('dialog.working')).toBeVisible(); expect(here(page, site)).toBe(true); await page.evaluate(() => Working.off()); await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE);
});

test('an app with several screens goes back one at a time, and a game can pause', async ({ page, site }) => {
  site.edit('app.js', "Back.start({ back, depth: () => (at === 'home' || !state ? 1 : 2) });", "self.trail = ['home']; self.goTo = s => { trail.push(s); Back.need(trail.length); }; Back.start({ back: () => { if (trail.at(-1) === 'play') { trail.pop(); trail.push('paused'); return true; } if (trail.length < 2) return false; trail.pop(); return true; }, depth: () => trail.length });"); await site.open(page); const at = () => page.evaluate(() => self.trail.join());
  await page.locator('h1').click(); await page.evaluate(() => { self.goTo('list'); self.goTo('item'); self.goTo('play'); }); await press(page); await expect.poll(at).toBe('home,list,item,paused'); await press(page); await expect.poll(at).toBe('home,list,item'); await page.evaluate(() => Kit.open('Menu', '')); await press(page); await expect(page.locator('#ksheet')).toBeHidden(); expect(await at()).toBe('home,list,item');
  await press(page); await expect.poll(at).toBe('home,list'); await page.evaluate(() => self.goTo('other')); await press(page); await expect.poll(at).toBe('home,list'); await press(page); await expect.poll(at).toBe('home'); await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); expect(here(page, site)).toBe(true); await press(page); await expect.poll(() => page.url()).toContain('icon-192.png');
});

test('a reload in the middle keeps Back working', async ({ page, site }) => { await site.open(page); await page.locator('h1').click(); await page.reload(); await page.locator('h1').click(); await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); expect(here(page, site)).toBe(true); });

test('the app works without back.js and vote.js', async ({ page, site }) => { for (const name of ['back', 'vote']) site.edit('index.html', `<script src="${name}.js"></script>\n`, ''); await site.open(page); await menu(page, 'Privacy'); await expect(page.locator('#sheet-title')).toHaveText('Privacy'); });

test('opening a link to a place in the app is not a press of Back', async ({ page, site }) => {
  site.edit('app.js', "Back.start({ back, depth: () => (at === 'home' || !state ? 1 : 2) });", "self.presses = 0; Back.start({ back: () => { presses++; return false; }, depth: () => 1 });"); await site.open(page); await page.locator('h1').click(); const presses = () => page.evaluate(() => self.presses);
  await page.evaluate(() => { location.hash = 'room=DUCK42'; }); await page.waitForTimeout(200); expect(await presses()).toBe(0); await expect(page.locator('#backnote.on')).toHaveCount(0);
  await press(page); await expect(page.locator('#backnote')).toHaveText(NOTE); expect(await presses()).toBe(1); expect(here(page, site)).toBe(true); await press(page); await expect.poll(() => page.url()).toContain('icon-192.png');
});
