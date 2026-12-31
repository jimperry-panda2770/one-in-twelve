'use strict';
// Runs the app's own files without a browser, with a stand-in for the phone's storage.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..', '..');

// Acts like localStorage. failOn(key, value, count) can make any write fail, as a full phone would.
class FakeStorage {
  constructor(start = {}) { this.map = new Map(Object.entries(start)); this.writes = 0; this.failOn = null; this.dropWrites = false; }
  get length() { return this.map.size; }
  key(i) { return [...this.map.keys()][i] ?? null; }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null; }
  setItem(key, value) {
    this.writes++;
    if (this.failOn?.(key, value, this.writes)) throw Object.assign(new Error('The storage is full.'), { name: 'QuotaExceededError' });
    if (!this.dropWrites) this.map.set(key, String(value));
  }
  removeItem(key) { this.map.delete(key); }
  snapshot() { return Object.fromEntries(this.map); }
}

function load(...files) {
  const box = { console, structuredClone, atob, performance, crypto: globalThis.crypto }; box.self = box; vm.createContext(box);
  for (const name of files) vm.runInContext(fs.readFileSync(path.join(ROOT, name), 'utf8'), box, { filename: name });
  return box;
}

// Values made in the separate context compare cleanly after this.
const plain = value => JSON.parse(JSON.stringify(value));

module.exports = { ROOT, FakeStorage, load, plain };
