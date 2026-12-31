'use strict';
/* Keeps people's saved information safe in localStorage. Nothing in this file is about one app.

   The rules it enforces:
   1. The original is never changed until a copy of it has been saved and read back.
   2. If anything goes wrong, the original stays exactly as it was and saving is switched off,
      so an empty screen can never be written over somebody's real information.
   3. Information saved by a newer version of the app is never touched by an older one.

   The app describes its own information in model.js: its shape, how to check it, and how to upgrade it.
   See docs/security-and-data.md before changing a saved shape. */
self.Data = (() => {
  const KEEP = 3; // how many earlier copies stay on the device
  const FILE_LIMIT = 10 * 1024 * 1024; // the largest backup file that will be opened, in characters

  class DataError extends Error {
    constructor(code, message, cause) { super(message, { cause }); this.name = 'DataError'; this.code = code; }
  }

  // Finds accidental damage, such as a file that was cut short or edited. It is not a security signature.
  function checksum(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
  }

  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);

  /* model: { id, schema, fresh(), schemaOf(value), migrations: { 2: fn, 3: fn }, tidy(value) }
     storage: localStorage, or a stand-in when testing */
  function create(model, { storage = self.localStorage, now = () => Date.now(), appVersion = '' } = {}) {
    const KEY = model.id + '.data', COPY = KEY + '.copy.';
    let locked = null; // why saving is off, or null when it is on

    // Writes, then reads back, so a save that silently failed is noticed.
    function write(key, text) {
      storage.setItem(key, text);
      if (storage.getItem(key) !== text) throw new DataError('unsaved', 'The device did not keep what was saved.');
    }

    function schemaOf(value) {
      const n = model.schemaOf(value);
      if (!Number.isInteger(n) || n < 1) throw new DataError('damaged', 'The saved information has no version number.');
      return n;
    }

    // Upgrades one step at a time, on a separate copy in memory. The value passed in is never changed.
    function upgrade(value) {
      let from = schemaOf(value), work = structuredClone(value);
      if (from > model.schema) throw new DataError('newer', 'This was saved by a newer version of the app.');
      while (from < model.schema) {
        const step = model.migrations[from + 1];
        if (!step) throw new DataError('failed', `There is no upgrade from ${from} to ${from + 1}.`);
        try { work = step(work); } catch (e) { throw new DataError('failed', `The upgrade from ${from} to ${from + 1} did not finish.`, e); }
        if (schemaOf(work) !== from + 1) throw new DataError('failed', `The upgrade to ${from + 1} did not set its version number.`);
        from++;
      }
      try { return model.tidy(work); } catch (e) { throw new DataError('damaged', 'The saved information is not in the expected shape.', e); }
    }

    /* ---------- Earlier copies, kept on the device ---------- */
    function copies() {
      const list = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key.startsWith(COPY)) continue;
        const [at, why] = key.slice(COPY.length).split('.');
        list.push({ key, at: Number(at), why });
      }
      return list.sort((a, b) => b.at - a.at);
    }

    function keepCopy(text, why) {
      let at = now(); while (copies().some(c => c.at === at)) at++;
      write(`${COPY}${at}.${why}`, text);
    }

    // Only runs after a change has been saved safely.
    function dropOldCopies() { for (const c of copies().slice(KEEP)) storage.removeItem(c.key); }

    const lock = (status, error) => { locked = status; return { status, state: null, error }; };

    /* status: 'new', 'ok' or 'upgraded', with the information in "state".
       Or 'damaged', 'failed', 'newer' or 'unavailable': state is null, saving is off, and the original is untouched. */
    function load() {
      locked = null;
      let text;
      try { text = storage.getItem(KEY); } catch (e) { return lock('unavailable', e); }
      if (text === null) return { status: 'new', state: model.fresh() };

      let value, from, state;
      try { value = JSON.parse(text); } catch (e) { return lock('damaged', e); }
      try { from = schemaOf(value); state = upgrade(value); } catch (e) { return lock(e.code || 'failed', e); }
      if (from === model.schema) return { status: 'ok', state };

      try {
        keepCopy(text, 'upgrade');
        write(KEY, JSON.stringify(state)); // one write: it either all happens or none of it does
      } catch (e) {
        try { if (storage.getItem(KEY) !== text) storage.setItem(KEY, text); } catch { /* the copy is still there */ }
        return lock('failed', e);
      }
      dropOldCopies();
      return { status: 'upgraded', state, from };
    }

    // Returns true when it was saved. When it returns false, tell the person.
    function save(state) {
      if (locked) return false;
      try {
        // Another window may have been updated already. Never write an older shape over a newer one.
        const text = storage.getItem(KEY);
        if (text !== null && schemaOf(JSON.parse(text)) > model.schema) { locked = 'newer'; return false; }
        write(KEY, JSON.stringify(model.tidy(state)));
        return true;
      } catch { return false; }
    }

    /* ---------- Backup files ---------- */
    function backup(state) {
      const data = model.tidy(state);
      return JSON.stringify({ kind: 'pwa-backup', format: 1, app: model.id, appVersion, schema: model.schema, made: new Date(now()).toISOString(), checksum: checksum(JSON.stringify(data)), data }, null, 1);
    }

    // Checks a file completely. Nothing is saved here, so a bad file can never cause harm.
    function readBackup(text) {
      if (typeof text !== 'string' || !text.trim()) throw new DataError('empty', 'That file is empty.');
      if (text.length > FILE_LIMIT) throw new DataError('large', 'That file is too large to be a backup from this app.');
      let file;
      try { file = JSON.parse(text); } catch (e) { throw new DataError('incomplete', 'That file is damaged or incomplete. Try another copy of it.', e); }
      if (!isObject(file) || file.kind !== 'pwa-backup') throw new DataError('other', 'That isn’t a backup file from this app.');
      if (file.app !== model.id) throw new DataError('other', 'That backup is from a different app.');
      if (file.format !== 1) throw new DataError('newer', 'That backup was made by a newer version of the app. Update the app, then try again.');
      if (!Number.isInteger(file.schema) || !isObject(file.data) || typeof file.checksum !== 'string') throw new DataError('incomplete', 'That backup is missing some of its information. Try another copy of it.');
      if (file.schema > model.schema) throw new DataError('newer', 'That backup was made by a newer version of the app. Update the app, then try again.');
      if (checksum(JSON.stringify(file.data)) !== file.checksum) throw new DataError('incomplete', 'That backup has been changed or damaged. Try another copy of it.');
      let from;
      try { from = schemaOf(file.data); } catch (e) { throw new DataError('incomplete', 'That backup is missing some of its information. Try another copy of it.', e); }
      if (from !== file.schema) throw new DataError('incomplete', 'That backup doesn’t match its own label. Try another copy of it.');
      return { state: upgrade(file.data), made: file.made, from };
    }

    // Puts new information in place, after keeping a copy of what is there now, even if that is damaged.
    function replace(state, why = 'restore') {
      const next = JSON.stringify(model.tidy(state)), text = storage.getItem(KEY);
      if (text !== null) {
        let newer = false; try { newer = schemaOf(JSON.parse(text)) > model.schema; } catch { /* damaged: the copy keeps it */ }
        if (newer) throw new DataError('newer', 'This was saved by a newer version of the app. Update the app first.');
        try { keepCopy(text, why); } catch (e) { throw new DataError('full', 'There isn’t room to keep a copy of what’s here now, so nothing was changed.', e); }
      }
      try { write(KEY, next); } catch (e) {
        try { if (text !== null && storage.getItem(KEY) !== text) storage.setItem(KEY, text); } catch { /* the copy is still there */ }
        throw new DataError('full', 'There isn’t enough room on this device. Nothing was changed.', e);
      }
      locked = null; dropOldCopies();
      return model.tidy(state);
    }

    function readCopy(key) {
      if (!copies().some(c => c.key === key)) throw new DataError('missing', 'That copy is no longer on this device.');
      let value; try { value = JSON.parse(storage.getItem(key)); } catch (e) { throw new DataError('damaged', 'That copy is damaged.', e); }
      return upgrade(value);
    }

    // The person asked to erase everything. This is the only place that removes their information.
    function eraseEverything() { for (const c of copies()) storage.removeItem(c.key); storage.removeItem(KEY); locked = null; return model.fresh(); }

    return { KEY, load, save, backup, readBackup, replace, copies, readCopy, eraseEverything, raw: () => storage.getItem(KEY), get locked() { return locked; } };
  }

  return { create, checksum, DataError };
})();
