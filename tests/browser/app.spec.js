'use strict';
// What a person does with the starter app. Replace these with tests for your own app.
const { test, expect, saved, menu, addItem } = require('./site.js');

test('add, check off and delete, and it is all still there after closing', async ({ page, site }) => {
  await site.open(page); await addItem(page, 'Milk'); await addItem(page, '  Bread   and butter ');
  await expect(page.locator('#left')).toHaveText('2 things left to do'); await page.getByRole('checkbox', { name: 'Milk' }).check(); await expect(page.locator('#left')).toHaveText('1 thing left to do');
  await page.reload(); await expect(page.getByRole('checkbox', { name: 'Milk' })).toBeChecked(); await expect(page.getByRole('checkbox', { name: 'Bread and butter' })).not.toBeChecked();
  await page.getByRole('button', { name: 'Delete Milk' }).click(); await page.getByRole('button', { name: 'Cancel' }).click(); await expect(page.locator('#items li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete Milk' }).click(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); await expect(page.locator('#items li')).toHaveCount(1);
  expect((await saved(page, site.key)).items.map(i => i.text)).toEqual(['Bread and butter']);
});

test('typed code is shown as words and never runs', async ({ page, site }) => {
  await site.open(page); const nasty = '<img src=x onerror="document.title=1"><script>document.title=2</script>'; await addItem(page, nasty);
  await expect(page.locator('#items li span')).toHaveText(nasty); await expect(page.locator('#items img')).toHaveCount(0);
  await page.locator('#items .bin').click(); await expect(page.locator('#ksheet p')).toHaveText(nasty); await expect(page.locator('#ksheet img')).toHaveCount(0); await expect(page).toHaveTitle(site.app.name);
});

test('an empty item is not added', async ({ page, site }) => { await site.open(page); await addItem(page, '   '); await expect(page.locator('#items li')).toHaveCount(0); });

test('the walkthrough shows once, and again when asked', async ({ page, site }) => {
  await site.open(page, {}, { walk: true }); const title = page.locator('#sheet-title'); await expect(title).toHaveText('Welcome');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click(); await expect(title).toHaveText('Need a hand?'); await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('#ksheet')).toBeHidden(); await expect.poll(() => page.evaluate(id => localStorage.getItem(`${id}.walked`), site.app.id)).toBe('true');
  await page.reload(); await expect(page.getByRole('heading', { name: 'My list' })).toBeVisible(); await expect(page.locator('#ksheet')).toBeHidden();
  await page.getByRole('button', { name: 'Help' }).click(); await page.getByRole('button', { name: 'Show me around' }).click(); await expect(title).toHaveText('Welcome');
});

test('help shows the version first, and can be searched', async ({ page, site }) => {
  await site.open(page); await page.getByRole('button', { name: 'Help' }).click(); await expect(page.locator('#ksheet .ver')).toHaveText(`Version ${site.app.version}`);
  await page.getByRole('searchbox').fill('signal'); await expect(page.locator('#hl h3').first()).toBeVisible(); await expect(page.locator('#hl')).not.toContainText('Tester checklist');
  await page.getByRole('searchbox').fill('zebra'); await expect(page.getByText('Nothing found. Try a different word.')).toBeVisible(); await page.getByRole('searchbox').fill(''); await expect(page.locator('#hl details').first()).toBeVisible();
});

test('colors, light and dark, contrast and text size are remembered', async ({ page, site }) => {
  await site.open(page); await menu(page, 'Colors and text size');
  for (const name of ['Fantastic', 'Dark', 'Largest']) await page.getByRole('radio', { name, exact: true }).check(); await page.getByRole('checkbox', { name: 'High contrast' }).check(); await page.getByRole('button', { name: 'Done' }).click();
  await page.reload(); const html = page.locator('html');
  for (const [name, value] of Object.entries({ look: 'fantastic', mode: 'dark', text: 'xxl', contrast: 'high' })) await expect(html).toHaveAttribute(`data-${name}`, value);
  expect(await html.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)');
});

test('"Match my phone" follows the phone', async ({ page, site }) => {
  await site.open(page); const color = () => page.locator('html').evaluate(e => getComputedStyle(e).backgroundColor); await page.emulateMedia({ colorScheme: 'light' }); const light = await color(); await page.emulateMedia({ colorScheme: 'dark' }); expect(await color()).not.toBe(light);
});

test('feedback is off: nothing can be sent, and nothing is stored to send later', async ({ page, site }) => {
  test.skip(!!site.app.inbox, 'This app has feedback turned on.');
  await site.open(page); await menu(page, 'Feedback'); await expect(page.locator('#ksheet')).toContainText('Feedback isn’t set up'); await expect(page.locator('#ksheet form')).toHaveCount(0);
  expect(await page.evaluate(() => Kit.queue({ comment: 'x' }))).toBe(false); expect(await page.evaluate(() => Kit.sendBox())).toBe(0); expect(await page.evaluate(id => localStorage.getItem(`${id}.outbox`), site.app.id)).toBeNull();
});

test('About this app gives credit in the right order', async ({ page, site }) => { await site.open(page); await menu(page, 'About this app'); await expect(page.locator('#ksheet dt')).toHaveText(['Jim Perry', 'Claude']); });

test('everything works from the keyboard', async ({ page, site }) => {
  await site.open(page); await page.getByLabel('Add to the list').focus(); await page.keyboard.type('Eggs'); await page.keyboard.press('Enter'); await expect(page.locator('#items li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Menu', exact: true }).focus(); await page.keyboard.press('Enter'); await expect(page.locator('#sheet-title')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#ksheet')).toBeHidden(); await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeFocused();
});

test('it can be used by touch', async ({ page, site, hasTouch }) => {
  test.skip(!hasTouch, 'Only on phone sizes.');
  await site.open(page); await page.getByLabel('Add to the list').tap(); await page.getByLabel('Add to the list').fill('Eggs'); await page.getByRole('button', { name: 'Add', exact: true }).tap(); await page.locator('#items label').tap(); await expect(page.getByRole('checkbox', { name: 'Eggs' })).toBeChecked();
  await page.getByRole('button', { name: 'Menu', exact: true }).tap(); await expect(page.locator('#ksheet')).toBeVisible(); await page.touchscreen.tap(20, 20); await expect(page.locator('#ksheet')).toBeHidden();
});
