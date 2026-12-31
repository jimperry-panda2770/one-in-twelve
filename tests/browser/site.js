'use strict';
/* Gives every test its own copy of the app, on its own address, in a folder like GitHub Pages uses.
   The copy can be changed while the app is open, which is how a published update looks to a phone. */
const base = require('@playwright/test'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { serve } = require('../../scripts/serve.js'), { readApp } = require('../../scripts/project.js');
// Feedback is off in every test's copy, so nothing can reach the real address. inbox.js turns it on with a server on this computer.
const ROOT = path.join(__dirname, '..', '..'), APP = { ...readApp(ROOT), inbox: '', hosts: [] }, FOLDER = 'example-app';
const SKIP = /^(node_modules|\.git|test-results|playwright-report|docs)([\\/]|$)/;

const test = base.test.extend({
  // Every page is watched for errors and blocked content. A test that expects some can empty the list.
  errors: [async ({ context }, use) => {
    const errors = [];
    const watch = page => { page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
    context.on('page', watch);
    await use(errors);
    base.expect(errors, 'errors in the page').toEqual([]);
  }, { auto: true }],

  site: async ({ context, errors }, use) => {
    void errors;
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pwa-site-')), broken = new Set(), outside = [], allowed = new Set();
    fs.cpSync(ROOT, root, { recursive: true, filter: from => !SKIP.test(path.relative(ROOT, from)) });
    const blank = (name, from, to) => { const file = path.join(root, name); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(from, to)); };
    blank('version.js', /inbox: '[^']*'/, "inbox: ''"); blank('version.js', /hosts: \[[^\]]*\]/, 'hosts: []'); blank('index.html', /connect-src 'self'[^;]*/, "connect-src 'self'");
    const server = await serve({ getRoot: () => root, folder: FOLDER, answer: name => (broken.has(name) ? 500 : 0) });
    // Nothing in a test may reach the internet. Any attempt is written down.
    // The app's own security policy stops outside requests too, and a blocked one shows up as an error.
    allowed.add(new URL(server.url).origin);
    await context.route(url => !allowed.has(url.origin) && /^https?:/.test(url.href), route => { outside.push({ url: route.request().url(), body: route.request().postData() }); return route.abort(); });

    const site = {
      url: server.url, root, broken, outside, app: APP,
      allow: origin => allowed.add(origin), // another server on this computer
      edit(name, from, to) { const file = path.join(root, name), text = fs.readFileSync(file, 'utf8'), next = text.replace(from, to); if (next === text) throw new Error(`Nothing changed in ${name}`); fs.writeFileSync(file, next); },
      // Publishes a new version, the way a release would.
      publish(version, main = 'Something new.') {
        site.edit('version.js', /\n {2}version: '[^']+'/, `\n  version: '${version}'`);
        site.edit('version.js', 'notes: [', `notes: [\n    { version: '${version}', date: 'January 1, 2027', main: '${main}', items: ['${main}'] },`);
      },
      // Opens the app with the walkthrough already seen, and anything else that was saved before.
      async open(page, saved = {}, { walk = false } = {}) {
        const start = { ...(walk ? {} : { [`${APP.id}.walked`]: 'true' }), ...saved };
        await page.goto(`${server.url}icon-192.png`);
        await page.evaluate(all => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, start);
        await page.goto(server.url); await page.locator('#main').waitFor();
      },
      // Waits until the app is saved on the device and in charge of its own page.
      ready: page => page.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(done => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true })); }),
      key: `${APP.id}.data`
    };
    await use(site);
    base.expect(outside, 'requests to other websites').toEqual([]);
    await server.close(); fs.rmSync(root, { recursive: true, force: true });
  }
});

const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
const menu = async (page, name) => { await page.getByRole('button', { name: 'Menu', exact: true }).click(); await page.locator('#ksheet .menu').getByRole('button', { name }).click(); }; // a line in the menu, not the speech bubble above it

/* ---------- Playing the game ---------- */
const start = async (page, { mode, level } = {}) => { for (const name of [mode, level]) if (name) await page.getByRole('radio', { name, exact: true }).check(); await page.getByRole('button', { name: 'Play', exact: true }).click(); await page.locator('#board').waitFor(); };
const game = async page => (await saved(page, `${APP.id}.data`)).game;
// The five places of a line, counted from the top left. skip picks a line that isn't the hidden word's.
const places = async (page, skip = 0) => { const { line } = await game(page); return page.evaluate(n => Engine.LINES[n], (line + skip) % 12); };
const cell = (page, i) => page.locator('#board button').nth(i);
const tapLine = async (page, spots) => { await cell(page, spots[0]).click(); await cell(page, spots[4]).click(); };
const solve = async page => { await page.locator('#acts [data-do=letter]').waitFor(); await tapLine(page, await places(page)); await page.locator('#board .good').first().waitFor(); };
const next = page => page.locator('[data-do=next]').click();

module.exports = { test, expect: base.expect, APP, ROOT, FOLDER, saved, menu, start, game, places, cell, tapLine, solve, next };
