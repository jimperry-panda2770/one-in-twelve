'use strict';
/* Optional: safe saving in IndexedDB, for photos and large amounts of information.
   Most apps don't need it. data.js with localStorage is simpler, and holds a few million characters.
   To use it, copy this file next to app.js, and add it to index.html and to FILES in sw.js.

   How it protects people's information:
   - An upgrade is one transaction. If any part fails, the browser undoes all of it, and the old version stays.
   - Before a step that changes existing records, those records are copied inside the same transaction.
   - An older copy of the app can't open information saved by a newer one, so it can't damage it.

   const photos = await IdbStore.open('my-app', {
     1: { run: db => db.createObjectStore('photos', { keyPath: 'id' }) },
     2: { copies: ['photos'], run: (db, tx, each) => each('photos', old => ({ ...old, note: old.note ?? '' })) }
   });                                                                                                          */
self.IdbStore = (() => {
  const asked = request => new Promise((done, fail) => { request.onsuccess = () => done(request.result); request.onerror = () => fail(request.error); });
  const finished = tx => new Promise((done, fail) => { tx.oncomplete = () => done(); tx.onabort = () => fail(tx.error || new Error('Nothing was changed.')); });
  const copyName = (version, store) => `before-${version}-${store}`;

  /* name: this app's own database name. Never change it after publishing.
     steps: { 1: { run }, 2: { copies, run } }. Never edit a published step. Add a new one.
     wait: how long to wait for the app's other windows to let go, in milliseconds.
     run(db, transaction, each) may be async, but may only wait for work in that same transaction. */
  function open(name, steps, { wait = 5000 } = {}) {
    const version = Math.max(...Object.keys(steps).map(Number));
    return new Promise((done, fail) => {
      let reason = null, gaveUp = false, timer = 0;
      const request = indexedDB.open(name, version);

      request.onupgradeneeded = event => {
        const db = request.result, tx = request.transaction, from = event.oldVersion;

        // Rewrites every record in a store. If one can't be changed, everything is undone.
        const each = (store, change) => new Promise((ok, no) => {
          const cursor = tx.objectStore(store).openCursor(); let seen = 0;
          cursor.onerror = () => no(cursor.error);
          cursor.onsuccess = () => {
            const at = cursor.result; if (!at) { ok(seen); return; }
            try { const next = change(at.value); if (next === undefined) throw new Error('A record would have been lost.'); at.update(next); seen++; at.continue(); } catch (error) { no(error); }
          };
        });

        async function copy(store, number) {
          const old = tx.objectStore(store), kept = db.createObjectStore(copyName(number, store), { autoIncrement: true });
          for (const value of await asked(old.getAll())) kept.add(value);
          if (await asked(kept.count()) !== await asked(old.count())) throw new Error('The copy is not complete.');
        }

        (async () => {
          for (let number = from + 1; number <= version; number++) {
            const step = steps[number]; if (!step) throw new Error(`There is no step ${number}.`);
            if (from > 0) {
              // Only the copies from the latest upgrade are kept.
              for (const old of [...db.objectStoreNames]) if (old.startsWith('before-') && Number(old.split('-')[1]) <= from) db.deleteObjectStore(old);
              for (const store of step.copies || []) await copy(store, number);
            }
            await step.run(db, tx, each);
          }
        })().catch(error => { reason = error; try { tx.abort(); } catch { /* already undone */ } });
      };

// Another window still has it open. It usually closes in a moment, because of onversionchange below, so wait before giving up.
      request.onblocked = () => { timer = setTimeout(() => { gaveUp = true; fail(Object.assign(new Error('Close the app’s other windows, then try again.'), { code: 'blocked' })); }, wait); };
      request.onerror = () => { clearTimeout(timer); const error = new Error(request.error?.name === 'VersionError' ? 'This was saved by a newer version of the app.' : 'The saved information couldn’t be opened. It has not been changed.', { cause: reason || request.error }); error.code = request.error?.name === 'VersionError' ? 'newer' : 'failed'; fail(error); };
      request.onsuccess = () => { clearTimeout(timer); const db = request.result; if (gaveUp) { db.close(); return; } db.onversionchange = () => db.close(); done(wrap(db)); };
    });
  }

  function wrap(db) {
    // Every change is one transaction: it all happens, or none of it does.
    async function change(stores, work) { const tx = db.transaction(stores, 'readwrite'), end = finished(tx); try { work(tx); } catch (error) { tx.abort(); end.catch(() => {}); throw error; } await end; }
    const own = () => [...db.objectStoreNames].filter(store => !store.startsWith('before-'));
    return {
      version: db.version, stores: own,
      all: store => asked(db.transaction(store).objectStore(store).getAll()),
      get: (store, key) => asked(db.transaction(store).objectStore(store).get(key)),
      put: (store, value) => change([store], tx => { tx.objectStore(store).put(value); }),
      remove: (store, key) => change([store], tx => { tx.objectStore(store).delete(key); }),
      // Every record in every store, read at one moment, for a backup file.
      async everything() { const names = own(), tx = db.transaction(names), lists = await Promise.all(names.map(store => asked(tx.objectStore(store).getAll()))); return Object.fromEntries(names.map((store, i) => [store, lists[i]])); },
      // Replaces everything with a backup that has already been checked. If one record fails, the old ones stay.
      replaceAll(records) {
        const names = own(); if (names.some(store => !Array.isArray(records?.[store]))) return Promise.reject(new Error('The backup is missing some of its information.'));
        return change(names, tx => { for (const store of names) { const s = tx.objectStore(store); s.clear(); for (const value of records[store]) s.put(value); } });
      },
      // The records as they were before upgrade step "number".
      before: (number, store) => (db.objectStoreNames.contains(copyName(number, store)) ? asked(db.transaction(copyName(number, store)).objectStore(copyName(number, store)).getAll()) : Promise.resolve(null)),
      close: () => db.close()
    };
  }

  return { open };
})();
