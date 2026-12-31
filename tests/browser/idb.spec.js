'use strict';
// The optional IndexedDB file: upgrades, failures and backups, with realistic records and photos.
const { test, expect } = require('./site.js');
const start = async (page, site) => { await page.goto(`${site.url}tests/browser/fixtures/blank.html`); await page.evaluate(() => {
  self.NAME = 'photo-app';
  self.STEPS = {
    1: { run: db => { db.createObjectStore('photos', { keyPath: 'id' }); } },
    2: { copies: ['photos'], run: (db, tx, each) => each('photos', old => ({ id: old.id, file: old.file, caption: { text: old.caption, by: 'unknown' } })) },
    3: { copies: ['photos'], run: async (db, tx, each) => { db.createObjectStore('albums', { keyPath: 'id' }).add({ id: 'all', name: 'All photos' }); await each('photos', old => ({ ...old, album: 'all' })); } }
  };
  self.upTo = n => Object.fromEntries(Object.entries(STEPS).filter(([k]) => k <= n)); // eslint-disable-line no-undef
  self.fill = async db => { for (let i = 0; i < 25; i++) await db.put('photos', { id: `p${i}`, caption: `Léa’s photo ${i} 📷`, file: new Uint8Array([i, 255 - i, 7]) }); };
  self.show = list => list.map(p => ({ ...p, file: [...p.file] })).sort((a, b) => a.id.localeCompare(b.id));
}); };

for (const from of [1, 2]) test(`records from version ${from} reach version 3 complete, and the ones before are kept`, async ({ page, site }) => {
  await start(page, site); const r = await page.evaluate(async v => {
    let db = await IdbStore.open(self.NAME, self.upTo(1)); await self.fill(db); db.close(); if (v === 2) { db = await IdbStore.open(self.NAME, self.upTo(2)); db.close(); }
    db = await IdbStore.open(self.NAME, self.STEPS); const out = { version: db.version, stores: db.stores(), photos: self.show(await db.all('photos')), albums: await db.all('albums'), before2: await db.before(2, 'photos'), before3: await db.before(3, 'photos') }; db.close(); return { ...out, before2: out.before2 && self.show(out.before2), before3: self.show(out.before3) };
  }, from);
  expect(r.version).toBe(3); expect(r.stores).toEqual(['albums', 'photos']); expect(r.photos).toHaveLength(25);
  for (const p of r.photos) { const i = Number(p.id.slice(1)); expect(p).toEqual({ id: `p${i}`, file: [i, 255 - i, 7], caption: { text: `Léa’s photo ${i} 📷`, by: 'unknown' }, album: 'all' }); }
  expect(r.before3).toHaveLength(25); expect(r.before3[0].album).toBeUndefined(); if (from === 1) expect(r.before2[0].caption).toBe('Léa’s photo 0 📷'); else expect(r.before2).toBeNull();
});

test('an upgrade that fails halfway is undone completely, and works once fixed', async ({ page, site }) => {
  await start(page, site); const r = await page.evaluate(async () => {
    let db = await IdbStore.open(self.NAME, self.upTo(1)); await self.fill(db); const before = self.show(await db.all('photos')); db.close(); const out = { errors: [] };
    const bad = [
      { ...self.upTo(1), 2: { copies: ['photos'], run: (d, tx, each) => { let n = 0; return each('photos', old => { if (++n === 13) throw new Error('A mistake'); return { ...old, caption: 'changed' }; }); } } },
      { ...self.upTo(1), 2: { copies: ['photos'], run: (d, tx, each) => each('photos', () => undefined) } },
      { ...self.upTo(1), 2: { run: async d => { d.deleteObjectStore('photos'); throw new Error('Too late'); } } },
      { ...self.upTo(1), 3: self.STEPS[3] }
    ];
    for (const steps of bad) await IdbStore.open(self.NAME, steps).then(() => out.errors.push('it opened'), e => out.errors.push(e.code));
    db = await IdbStore.open(self.NAME, self.upTo(1)); out.same = JSON.stringify(self.show(await db.all('photos'))) === JSON.stringify(before); out.stores = db.stores(); out.version = db.version; db.close();
    db = await IdbStore.open(self.NAME, self.STEPS); out.fixed = (await db.all('photos')).length; db.close(); return out;
  });
  expect(r).toEqual({ errors: ['failed', 'failed', 'failed', 'failed'], same: true, stores: ['photos'], version: 1, fixed: 25 });
});

test('a window that won’t let go is reported, nothing changes, and it works once that window closes', async ({ page, site }) => {
  await start(page, site); const r = await page.evaluate(async () => {
    const db = await IdbStore.open(self.NAME, self.upTo(1)); await self.fill(db); db.close();
    const stuck = await new Promise(done => { const q = indexedDB.open(self.NAME); q.onsuccess = () => done(q.result); }); // an old window with no onversionchange
    const code = await IdbStore.open(self.NAME, self.STEPS, { wait: 300 }).then(() => 'opened', e => e.code), still = stuck.version; stuck.close();
    const later = await IdbStore.open(self.NAME, self.STEPS), n = (await later.all('photos')).length; later.close(); return { code, still, n, version: later.version };
  });
  expect(r).toEqual({ code: 'blocked', still: 1, n: 25, version: 3 });
});

test('an older version of the app can’t open newer records', async ({ page, site }) => {
  await start(page, site); expect(await page.evaluate(async () => { let db = await IdbStore.open(self.NAME, self.STEPS); await self.fill(db); db.close(); const code = await IdbStore.open(self.NAME, self.upTo(1)).catch(e => e.code); db = await IdbStore.open(self.NAME, self.STEPS); const n = (await db.all('photos')).length; db.close(); return [code, n]; })).toEqual(['newer', 25]);
});

test('records survive the page being closed', async ({ page, site }) => {
  await start(page, site); await page.evaluate(async () => { const db = await IdbStore.open(self.NAME, self.upTo(1)); await self.fill(db); }); await start(page, site); expect(await page.evaluate(async () => (await (await IdbStore.open(self.NAME, self.STEPS)).all('photos')).length)).toBe(25);
});

test('a backup replaces everything together, or nothing at all', async ({ page, site }) => {
  await start(page, site); const r = await page.evaluate(async () => {
    const db = await IdbStore.open(self.NAME, self.upTo(1)); await self.fill(db); const all = await db.everything(), out = {}; await db.remove('photos', 'p3'); await db.put('photos', { id: 'new', caption: 'x', file: new Uint8Array(1) });
    out.incomplete = await db.replaceAll({}).catch(() => 'refused'); out.broken = await db.replaceAll({ photos: [all.photos[0], { caption: 'no id' }] }).catch(() => 'refused'); out.kept = (await db.all('photos')).length; out.hasNew = !!(await db.get('photos', 'new'));
    await db.replaceAll(all); out.back = JSON.stringify(self.show(await db.all('photos'))) === JSON.stringify(self.show(all.photos)); db.close(); return out;
  });
  expect(r).toEqual({ incomplete: 'refused', broken: 'refused', kept: 25, hasNew: true, back: true });
});
